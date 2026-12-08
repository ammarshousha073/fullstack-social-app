import { IFile } from "../../common/types/multer.types";
import { IFriendRequest, IUser } from "../../common/interface";
import { BadRequestException, ConflictException, NotfoundException } from "../../common/exception";
import { cacheService, CacheService, cloudService, CloudService, JwtPayloadType, tokenService, TokenService } from "../../common/service";
import { ACCESS_TOKEN_EXPIRES_IN } from "../../config";
import { HUser } from "../../DB/model/user.model";
import { AccountStatusEnum, FriendRequestStatusEnum, LogoutEnum } from "../../common/enum";
import { FriendRequestRepository, UserRepository } from "../../common/repository";
import { AcceptFriendRequestDto, AccountActionDto, SendFriendRequestDto, UpdateProfileDto } from "./dto/user.dto";


export class UserService {

    private readonly tokenService: TokenService
    private readonly cacheService: CacheService
    private readonly cloudService: CloudService
    private readonly userRepository: UserRepository
    private readonly friendRequestRepository: FriendRequestRepository
    constructor() {
        this.userRepository = new UserRepository()
        this.friendRequestRepository = new FriendRequestRepository()
        this.cloudService = cloudService
        this.tokenService = tokenService
        this.cacheService = cacheService
    }

    async profileImage(file: IFile, user: HUser): Promise<IUser> {
        const { Key } = await this.cloudService.uploadLargeAsset({ file, path: `User/${user._id.toString()}/profile` })
        user.image = Key as string
        await user.save();
        return user.toJSON()
    }


    async profileCoverImages(files: IFile[], user: HUser): Promise<IUser> {
        const oldCoverImages = user.coverImage || []
        user.coverImage = await this.cloudService.uploadAssets({ files, path: `User/${user._id.toString()}/profile/cover` })
        await user.save();
        if (oldCoverImages.length) {
            await this.cloudService.deleteAssets({ Keys: oldCoverImages })
        }
        return user.toJSON()
    }

    async updateProfile(body: UpdateProfileDto, user: HUser): Promise<IUser> {
        const account = await this.userRepository.findOneAndUpdate({
            filter: { _id: user._id },
            update: body
        })
        if (!account) {
            throw new NotfoundException("Fail to find matching account")
        }
        return account.toJSON()
    }

    async freezeAccount(user: HUser) {
        const account = await this.userRepository.updateOne({
            filter: { _id: user._id },
            update: { status: AccountStatusEnum.ARCHIVE, changeCredentialsTime: new Date() }
        })
        if (!account.matchedCount) {
            throw new NotfoundException("Fail to find matching account")
        }
        return
    }

    async restoreAccount({ userId }: AccountActionDto): Promise<IUser> {
        const account = await this.userRepository.findOneAndUpdate({
            filter: { _id: userId, paranoid: false },
            update: { status: AccountStatusEnum.ACTIVE }
        })
        if (!account) {
            throw new NotfoundException("Fail to find matching archived account")
        }
        return account.toJSON()
    }

    async hardDeleteAccount({ userId }: AccountActionDto) {
        const account = await this.userRepository.deleteOne({
            filter: { _id: userId }
        })
        if (!account.deletedCount) {
            throw new BadRequestException("Account must be archived first")
        }
        const { KeyCount } = await this.cloudService.listFolderDir({ prefix: `User/${userId}` })
        if (KeyCount) {
            await this.cloudService.deleteFolderByPrefix({ prefix: `User/${userId}` })
        }
        return
    }


    async sendFriendRequest({ receiverId, note }: SendFriendRequestDto, user: HUser): Promise<IFriendRequest> {
        const receiver = await this.userRepository.findOne({
            filter: { _id: receiverId }
        })
        if (!receiver) {
            throw new NotfoundException("Invalid receiver account")
        }

        const checkRequestDuplicate = await this.friendRequestRepository.findOne({
            filter: {
                senderId: { $in: [user._id, receiverId] },
                receiverId: { $in: [user._id, receiverId] }
            }
        })
        if (checkRequestDuplicate) {
            throw new ConflictException("Request already exist")
        }

        const request = await this.friendRequestRepository.createOne({
            data: {
                senderId: user._id,
                receiverId,
                ...(note ? { note } : {})
            }
        })

        return request.toJSON()
    }

    async acceptFriendRequest({ friendRequestId }: AcceptFriendRequestDto, user: HUser): Promise<IFriendRequest> {
        const request = await this.friendRequestRepository.findOneAndUpdate({
            filter: {
                _id: friendRequestId,
                receiverId: user._id,
                status: FriendRequestStatusEnum.PENDING
            },
            update: {
                status: FriendRequestStatusEnum.ACCEPTED
            }
        })
        if (!request) {
            throw new NotfoundException("Invalid friend request")
        }

        await Promise.all([
            this.userRepository.updateOne({
                filter: { _id: request.senderId },
                update: { $addToSet: { friends: request.receiverId } }
            }),
            this.userRepository.updateOne({
                filter: { _id: request.receiverId },
                update: { $addToSet: { friends: request.senderId } }
            })
        ])

        return request.toJSON()
    }

    async cancelFriendRequest({ friendRequestId }: AcceptFriendRequestDto, user: HUser): Promise<IFriendRequest> {
        const request = await this.friendRequestRepository.findOneAndDelete({
            filter: {
                _id: friendRequestId,
                $or: [{ senderId: user._id }, { receiverId: user._id }],
                status: FriendRequestStatusEnum.PENDING
            }
        })
        if (!request) {
            throw new NotfoundException("Invalid friend request")
        }
        return request.toJSON()
    }


    async profile(user: HUser): Promise<HUser> {
        return user
    }

    async rotateToken(payload: JwtPayloadType, user: HUser, issuer: string) {
        const expireAccessAt = (payload.iat + ACCESS_TOKEN_EXPIRES_IN) * 1000;
        const currentTime = Date.now() + (5 * 60000)
        if (currentTime < expireAccessAt) {
            throw new ConflictException("Sorry we cannot create new login credentials while current credentials still valid")
        }
        const data = await this.tokenService.createLoginCredentials({ user, issuer })
        await this.tokenService.createRevokeToken({ payload });
        return data
    }


    async logout(payload: JwtPayloadType, user: HUser, { action = LogoutEnum.DEVICE }: { action: LogoutEnum }) {

        switch (action) {
            case LogoutEnum.ALL:
                user.changeCredentialsTime = new Date();
                await user.save()
                await this.cacheService.del({
                    key:
                        await this.cacheService.keys({
                            prefix: this.tokenService.userBaseRevokeTokenKey({ userId: payload.sub })
                        })
                })
                break;
            default:
                await this.tokenService.createRevokeToken({ payload })
                break;
        }
        return
    }
}

export const userService = new UserService()
export default userService
