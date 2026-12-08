import { randomUUID } from "node:crypto";
import { Types } from "mongoose";
import { IChat } from "../../common/interface";
import { BadRequestException, NotfoundException } from "../../common/exception";
import { cloudService, CloudService } from "../../common/service";
import { ChatRepository, UserRepository } from "../../common/repository";
import { IFile } from "../../common/types/multer.types";
import { HUser } from "../../DB/model/user.model";
import { realtimeGateway } from "../realtime";
import { CreateGroupDto, GetChatDto, GetGroupChatDto, JoinRoomDto, SendGroupMessageDto, SendMessageDto } from "./dto/chat.dto";


export class ChatService {

    private readonly chatRepository: ChatRepository
    private readonly userRepository: UserRepository
    private readonly cloudService: CloudService
    constructor() {
        this.chatRepository = new ChatRepository()
        this.userRepository = new UserRepository()
        this.cloudService = cloudService
    }

    // REST

    async listChats(user: HUser): Promise<IChat[]> {
        const chats = await this.chatRepository.find({
            filter: {
                participants: { $in: [user._id] }
            },
            projection: { messages: { $slice: -1 } },
            options: {
                populate: [{ path: "participants", select: "firstName lastName email gender image" }],
                sort: { updatedAt: -1 }
            }
        })
        return chats as unknown as IChat[]
    }

    async getChat(user: HUser, { userId }: GetChatDto['params'], { page, size }: GetChatDto['query']): Promise<IChat> {
        const chat = await this.chatRepository.findChat({
            filter: {
                participants: {
                    $all: [user._id, Types.ObjectId.createFromHexString(userId)]
                },
                group: { $exists: false }
            },
            options: {
                populate: [{ path: "participants", select: "firstName lastName email gender image" }]
            },
            page: page as number,
            limit: size as number
        })
        if (!chat) {
            throw new NotfoundException("Fail to find matching chat instance")
        }
        return chat.toJSON()
    }

    async getGroupChat(user: HUser, { groupId }: GetGroupChatDto['params'], { page, size }: GetGroupChatDto['query']): Promise<IChat> {
        const chat = await this.chatRepository.findChat({
            filter: {
                _id: Types.ObjectId.createFromHexString(groupId),
                participants: { $in: [user._id] },
                group: { $exists: true }
            },
            options: {
                populate: [{ path: "messages.createdBy", select: "firstName lastName email gender image" }]
            },
            page: page as number,
            limit: size as number
        })
        if (!chat) {
            throw new NotfoundException("Fail to find matching chat instance")
        }
        return chat.toJSON()
    }

    async createGroup(user: HUser, { group, participants }: CreateGroupDto['body'], file?: IFile): Promise<IChat> {
        const participantsIds = participants.map(id => Types.ObjectId.createFromHexString(id))
        const users = await this.userRepository.find({
            filter: {
                _id: { $in: participantsIds },
                friends: { $in: [user._id] }
            }
        })
        if (users.length != participantsIds.length) {
            throw new NotfoundException("Some or all recipients are invalid")
        }

        const roomId = group.replaceAll(/\s+/g, "_") + "_" + randomUUID()
        let group_image: string | undefined = undefined
        if (file) {
            group_image = await this.cloudService.uploadAsset({
                file,
                path: `Chat/${roomId}`
            })
        }

        participantsIds.push(user._id)
        const chat = await this.chatRepository.createOne({
            data: {
                createdBy: user._id,
                group,
                roomId,
                participants: participantsIds,
                messages: [],
                ...(group_image ? { group_image } : {})
            }
        })
        if (!chat) {
            if (group_image) {
                await this.cloudService.deleteAsset({ Key: group_image })
            }
            throw new BadRequestException("Fail to generate this group")
        }
        return chat.toJSON()
    }

    // IO

    sendMessage = async ({ content, sendTo, socket, io }: SendMessageDto) => {
        const createdBy = socket.credentials?.user._id as Types.ObjectId
        const user = await this.userRepository.findOne({
            filter: {
                _id: Types.ObjectId.createFromHexString(sendTo),
                friends: { $in: [createdBy] }
            }
        })
        if (!user) {
            throw new NotfoundException("Invalid recipient friend")
        }

        const chat = await this.chatRepository.findOneAndUpdate({
            filter: {
                participants: {
                    $all: [createdBy, user._id]
                },
                group: { $exists: false }
            },
            update: {
                $addToSet: { messages: { content, createdBy } }
            }
        })
        if (!chat) {
            const newChat = await this.chatRepository.createOne({
                data: {
                    createdBy,
                    messages: [{ content, createdBy }],
                    participants: [createdBy, user._id]
                }
            })
            if (!newChat) {
                throw new BadRequestException("Fail to create this chat instance")
            }
        }

        socket.emit("successMessage", { content })
        await realtimeGateway.emitToUser({ userId: user._id, event: "newMessage", data: { content, from: socket.credentials?.user } })
    }

    sendGroupMessage = async ({ content, groupId, socket, io }: SendGroupMessageDto) => {
        const createdBy = socket.credentials?.user._id as Types.ObjectId
        const chat = await this.chatRepository.findOneAndUpdate({
            filter: {
                _id: Types.ObjectId.createFromHexString(groupId),
                participants: { $in: [createdBy] },
                group: { $exists: true }
            },
            update: {
                $addToSet: { messages: { content, createdBy } }
            }
        })
        if (!chat) {
            throw new BadRequestException("Fail to find matching room")
        }

        socket.emit("successMessage", { content })
        socket.to(chat.roomId as string).emit("newMessage", { content, from: socket.credentials?.user, groupId })
    }

    joinRoom = async ({ roomId, socket, io }: JoinRoomDto) => {
        const chat = await this.chatRepository.findOne({
            filter: {
                roomId,
                group: { $exists: true },
                participants: { $in: [socket.credentials?.user._id as Types.ObjectId] }
            }
        })
        if (!chat) {
            throw new NotfoundException("Fail to find matching room")
        }
        console.log({ join: roomId });

        socket.join(chat.roomId as string)
    }
}

export const chatService = new ChatService()
export default chatService
