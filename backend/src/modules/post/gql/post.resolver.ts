import { z } from "zod"
import { postService, PostService } from "../post.service"
import { graphAuthorization, graphValidation } from "../../../middleware"
import { EmojiEnum, LanguageEnum, ROLE_ENUM } from "../../../common/enum"
import { generalValidationFields } from "../../../common/utils"
import { HUser } from "../../../DB/model/user.model"
import { ListDto, ReactDto } from "../dto/post.dto"
import * as validators from "../post.validation"
// GQL Controller
export class PostResolver {
    private postService: PostService
    constructor() {
        this.postService = postService
    }

    allPosts = async (parent: unknown, args: ListDto['query'], ctx: any) => {
        await graphAuthorization([ROLE_ENUM.USER, ROLE_ENUM.ADMIN], ctx.req.raw.user.role)
        const { query } = await graphValidation(validators.list(LanguageEnum.EN), { query: args })
        return await this.postService.list(ctx.req.raw.user as HUser, query)
    }

    reactPost = async (parent: unknown, args: ReactDto['params'] & ReactDto['body'], ctx: any) => {
        await graphAuthorization([ROLE_ENUM.USER, ROLE_ENUM.ADMIN], ctx.req.raw.user.role)
        const { postId, emoji } = await graphValidation(z.object({
            postId: generalValidationFields.id(LanguageEnum.EN),
            emoji: z.enum(EmojiEnum)
        }), args)
        return await this.postService.react(ctx.req.raw.user as HUser, { postId }, { emoji })
    }

}

export const postResolver = new PostResolver()
