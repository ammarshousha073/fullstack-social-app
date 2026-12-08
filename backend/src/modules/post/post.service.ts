import { randomUUID } from "node:crypto";
import { Types } from "mongoose";
import { IPaginate, IPost } from "../../common/interface";
import { BadRequestException, NotfoundException } from "../../common/exception";
import { cloudService, CloudService } from "../../common/service";
import { PostRepository, UserRepository } from "../../common/repository";
import { PrivacyEnum } from "../../common/enum";
import { IFile } from "../../common/types/multer.types";
import { HUser } from "../../DB/model/user.model";
import { HPost } from "../../DB/model/post.model";
import { realtimeGateway } from "../realtime";
import { CreatePostDto, ListDto, ReactDto, UpdatePostDto } from "./dto/post.dto";


export class PostService {

    private readonly postRepository: PostRepository
    private readonly userRepository: UserRepository
    private readonly cloudService: CloudService
    constructor() {
        this.postRepository = new PostRepository()
        this.userRepository = new UserRepository()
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

    async create(user: HUser, { allowShare, privacy, content, mentions }: CreatePostDto['body'], files: IFile[] = []): Promise<IPost> {

        await this.checkMentions(mentions)

        const assetsId = randomUUID()
        let attachments: string[] = []
        if (files.length) {
            attachments = await this.cloudService.uploadAssets({
                files,
                path: `Post/${assetsId}`
            })
        }

        try {
            const post = await this.postRepository.createOne({
                data: {
                    assetsId,
                    allowShare,
                    privacy,
                    attachments,
                    createdBy: user._id,
                    ...(content ? { content } : {}),
                    ...(mentions?.length ? { mentions: mentions.map(id => Types.ObjectId.createFromHexString(id)) } : {}),
                }
            })
            return post.toJSON()
        } catch (error) {
            if (attachments.length) {
                await this.cloudService.deleteAssets({ Keys: attachments })
            }
            throw error
        }
    }


    async update(user: HUser, { postId }: UpdatePostDto['params'], {
        allowShare, privacy, content, mentions, removedMentions, removedAttachments
    }: UpdatePostDto['body'], files: IFile[] = []): Promise<IPost> {

        const post = await this.postRepository.findOne({
            filter: {
                _id: postId,
                createdBy: user._id
            }
        }) as HPost | null
        if (!post) {
            throw new NotfoundException("Fail to find matching post")
        }

        await this.checkMentions(mentions)

        const attachmentsCount = (post.attachments?.length || 0) - (removedAttachments?.filter(ele => post.attachments.includes(ele)).length || 0) + files.length
        if (attachmentsCount > 3) {
            throw new BadRequestException("Post attachments limit is 3")
        }

        if (!content && !post.content && attachmentsCount == 0) {
            throw new BadRequestException("Post must have content or attachments")
        }

        let attachments: string[] = []
        if (files.length) {
            attachments = await this.cloudService.uploadAssets({
                files,
                path: `Post/${post.assetsId}`
            })
        }

        if (removedAttachments?.length) {
            post.attachments = post.attachments.filter(ele => !removedAttachments.includes(ele))
        }
        post.attachments = [...post.attachments, ...attachments]

        if (removedMentions?.length) {
            post.mentions = (post.mentions as Types.ObjectId[]).filter(ele => !removedMentions.includes(ele.toString()))
        }
        if (mentions?.length) {
            const oldMentions = (post.mentions as Types.ObjectId[]).map(ele => ele.toString())
            post.mentions = [...new Set([...oldMentions, ...mentions])].map(id => Types.ObjectId.createFromHexString(id))
        }

        if (content) post.content = content
        if (allowShare != undefined) post.allowShare = allowShare
        if (privacy != undefined) post.privacy = privacy

        await post.save()

        if (removedAttachments?.length) {
            await this.cloudService.deleteAssets({ Keys: removedAttachments })
        }

        return post.toJSON()
    }


    async list(user: HUser, { page, limit, search, userId }: ListDto['query']): Promise<IPaginate<HPost>> {
        return await this.postRepository.paginate({
            filter: {
                ...this.getPrivacy(user),
                ...(search ? { content: { $regex: search, $options: "i" } } : {}),
                ...(userId ? { createdBy: userId } : {})
            },
            options: {
                populate: [{ path: "createdBy", select: "firstName lastName email image" }],
                sort: { createdAt: -1 }
            },
            page,
            limit
        })
    }


    async react(user: HUser, { postId }: ReactDto['params'], { emoji }: ReactDto['body']): Promise<IPost> {
        const post = await this.postRepository.findOneAndUpdate({
            filter: {
                _id: postId,
                ...this.getPrivacy(user)
            },
            update: [
                {
                    $set: {
                        reactions: {
                            $let: {
                                vars: {
                                    userReactions: {
                                        $filter: {
                                            input: "$reactions",
                                            as: "item",
                                            cond: {
                                                $eq: ["$$item.createdBy", user._id]
                                            }
                                        }
                                    }
                                },

                                in: {
                                    //check if already exist
                                    $cond: [
                                        { $gt: [{ $size: "$$userReactions" }, 0] },
                                        //if exist 
                                        {
                                            $cond: [
                                                {
                                                    $eq: [
                                                        { $first: "$$userReactions.emoji" },
                                                        emoji
                                                    ]
                                                },

                                                //if same reaction remove 
                                                {
                                                    $filter: {
                                                        input: "$reactions",
                                                        as: "item",
                                                        cond: { $ne: ["$$item.createdBy", user._id] }
                                                    }
                                                },

                                                //else change reaction
                                                {
                                                    $map: {
                                                        input: "$reactions",
                                                        as: "item",
                                                        in: {
                                                            $cond: [
                                                                {
                                                                    $eq: ["$$item.createdBy", user._id],
                                                                },
                                                                {
                                                                    $mergeObjects: [

                                                                        "$$item",
                                                                        {
                                                                            emoji,
                                                                            updatedAt: "$$NOW"
                                                                        }

                                                                    ],
                                                                },
                                                                "$$item"

                                                            ]
                                                        }
                                                    }

                                                }
                                            ]

                                        },
                                        //else not
                                        {
                                            $concatArrays: [
                                                "$reactions",
                                                [{
                                                    createdBy: user._id,
                                                    emoji,
                                                    createdAt: "$$NOW",
                                                    updatedAt: "$$NOW"
                                                }]
                                            ]
                                        }
                                    ],


                                }
                            }
                        }
                    }
                }
            ] as any,
            options: { updatePipeline: true }
        })
        if (!post) {
            throw new NotfoundException("Fail to find this post")
        }
        await realtimeGateway.emitToUser({ userId: post.createdBy as Types.ObjectId, event: "likePost", data: { postId, emoji, user: user._id } })
        return post.toJSON()
    }
}

export const postService = new PostService()
export default postService
