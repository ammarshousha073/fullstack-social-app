import { z } from "zod";
import { LanguageEnum } from "../../common/enum";
import { generalValidationFields } from "../../common/utils";


export const list = (lang: LanguageEnum) => {
    return z.object({
        params: z.strictObject({
            postId: generalValidationFields.id(lang),
        }),
        query: z.strictObject({
            page: z.coerce.number().int().min(1).default(1),
            limit: z.coerce.number().int().min(1).max(100).default(5),
            search: z.string().optional()
        }),


    });

}
export const createComment = (lang: LanguageEnum) => {
    return z.object({
        params: z.strictObject({
            postId: generalValidationFields.id(lang),
        }),
        body: z.strictObject({
            content: z.string().min(5).max(500000).optional(),
            mentions: z.array(generalValidationFields.id(lang)).min(1).max(5).optional(),
        }),
        files: z.array(generalValidationFields.file(lang)).max(3).optional()


    }).superRefine((data, ctx) => {
        if (!data?.body?.content && !data.files?.length) {
            ctx.addIssue({
                code: "custom",
                path: ['body', "content"],
                message: `Content is required`
            });


        }

        if (data.body.mentions?.length) {
            data.body.mentions = [...new Set(data.body.mentions)]
        }
    })
}

export const replyOnComment = (lang: LanguageEnum) => {
    return createComment(lang).safeExtend({
        params: z.strictObject({
            postId: generalValidationFields.id(lang),
            commentId: generalValidationFields.id(lang),
        }),
    })
}

export const listReplies = (lang: LanguageEnum) => {
    return list(lang).safeExtend({
        params: z.strictObject({
            postId: generalValidationFields.id(lang),
            commentId: generalValidationFields.id(lang),
        }),
    })
}
