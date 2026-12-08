import { Types } from "mongoose";
import { IComment, IPaginate } from "../../common/interface";
import { NotfoundException } from "../../common/exception";
import { cacheService, CacheService, cloudService, CloudService } from "../../common/service";
import { CommentRepository, PostRepository, UserRepository } from "../../common/repository";
import { PrivacyEnum } from "../../common/enum";
import { IFile } from "../../common/types/multer.types";
import { HUser } from "../../DB/model/user.model";
import { HComment } from "../../DB/model/comment.model";
import { HPost } from "../../DB/model/post.model";
import { CreateCommentDto, ListDto, ListRepliesDto, ReplyOnCommentDto } from "./dto/comment.dto";


export class CommentService {

    private readonly CommentRepository: CommentRepository
    private readonly userRepository: UserRepository
    private readonly postRepository: PostRepository
    private cloudService: CloudService;
    private cacheService: CacheService;
    constructor() {
        this.CommentRepository = new CommentRepository();
        this.userRepository = new UserRepository();
        this.postRepository = new PostRepository();
        this.cacheService = cacheService
        this.cloudService = cloudService
    }

    private getPrivacy(user: HUser) {
        return {
            $or: [
                { privacy: PrivacyEnum.PUBLIC },
                { privacy: PrivacyEnum.ONLY_ME, createdBy: user._id },
                { privacy: PrivacyEnum.FRIENDS, createdBy: { $in: [user._id, ...(user.friends || [])] } },
            ]
        }
    }

    private async checkMentions(mentions: string[] = []) {
        if (mentions.length) {
            const users = await this.userRepository.find({
                filter: { _id: { $in: mentions } }
            })
            if (users.length != mentions.length) {
                throw new NotfoundException("Fail to find some mentioned accounts")
            }
        }
    }

    async list(user: HUser, { postId }: ListDto['params'], { limit, page, search }: ListDto['query']): Promise<IPaginate<HComment>> {

        const post = await this.postRepository.findOne({
            filter: {
                _id: postId,
                ...this.getPrivacy(user)
            }
        })
        if (!post) {
            throw new NotfoundException("Fail to find this post")
        }

        return await this.CommentRepository.paginate({
            filter: {
                postId,
                commentId: { $exists: false },
                ...(search ? { content: { $regex: search, $options: "i" } } : {})
            },
            options: {
                populate: [{ path: "createdBy", select: "firstName lastName email image" }],
                sort: { createdAt: -1 }
            },
            page,
            limit
        })
    }

    async listReplies(user: HUser, { postId, commentId }: ListRepliesDto['params'], { limit, page }: ListRepliesDto['query']): Promise<IPaginate<HComment>> {

        const post = await this.postRepository.findOne({
            filter: {
                _id: postId,
                ...this.getPrivacy(user)
            }
        })
        if (!post) {
            throw new NotfoundException("Fail to find this post")
        }

        return await this.CommentRepository.paginate({
            filter: { postId, commentId },
            options: {
                populate: [{ path: "createdBy", select: "firstName lastName email image" }],
                sort: { createdAt: 1 }
            },
            page,
            limit
        })
    }


    async create(user: HUser, { postId }: CreateCommentDto['params'], { content, mentions }: CreateCommentDto['body'], files: IFile[] = [], commentId?: string): Promise<IComment> {

        const post = await this.postRepository.findOne({
            filter: {
                _id: postId,
                ...this.getPrivacy(user)
            }
        }) as HPost | null
        if (!post) {
            throw new NotfoundException("Fail to find this post")
        }

        if (commentId) {
            const comment = await this.CommentRepository.findOne({
                filter: { _id: commentId, postId }
            })
            if (!comment) {
                throw new NotfoundException("Fail to find this comment")
            }
        }

        await this.checkMentions(mentions)

        let attachments: string[] = []
        if (files.length) {
            attachments = await this.cloudService.uploadAssets({
                files,
                path: `Post/${post.assetsId}/Comment`
            })
        }

        try {
            const comment = await this.CommentRepository.createOne({
                data: {
                    postId: post._id,
                    attachments,
                    createdBy: user._id,
                    ...(commentId ? { commentId: Types.ObjectId.createFromHexString(commentId) } : {}),
                    ...(content ? { content } : {}),
                    ...(mentions?.length ? { mentions: mentions.map(id => Types.ObjectId.createFromHexString(id)) } : {}),
                }
            })
            return comment.toJSON()
        } catch (error) {
            if (attachments.length) {
                await this.cloudService.deleteAssets({ Keys: attachments })
            }
            throw error
        }
    }


    async reply(user: HUser, { postId, commentId }: ReplyOnCommentDto['params'], body: ReplyOnCommentDto['body'], files: IFile[] = []): Promise<IComment> {
        return await this.create(user, { postId }, body, files, commentId)
    }
}

export const commentService = new CommentService()
export default commentService
