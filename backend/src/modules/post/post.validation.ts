import { z } from "zod";
import { EmojiEnum, LanguageEnum, PrivacyEnum } from "../../common/enum";
import { generalValidationFields } from "../../common/utils";


export const createPost = (lang: LanguageEnum) => {
    return z.object({
        body: z.strictObject({
            mentions: z.array(generalValidationFields.id(lang)).min(1).max(5).optional(),
            allowShare: z.stringbool({ truthy: ['true'], falsy: ['false'] }).default(true),
            content: z.string().min(5).max(50000).optional(),
            privacy: z.coerce.number().pipe(z.union([
                z.literal(PrivacyEnum.FRIENDS),
                z.literal(PrivacyEnum.PUBLIC),
                z.literal(PrivacyEnum.ONLY_ME)
            ])).default(PrivacyEnum.PUBLIC)

        }),
        files: z.array(generalValidationFields.file(lang).optional()).optional()

    }).superRefine((data, ctx) => {
        console.log({ data });

        if (!data.body?.content?.length && !data.files?.length) {
            ctx.addIssue({
                code: "custom",
                path: ['content'],
                message: "content is required"
            })
        }

        if (data.body.mentions?.length) {
            data.body.mentions = [...new Set(data.body.mentions)]
        }

    })
}


export const updatePost = (lang: LanguageEnum) => {
    return z.object({
        params: z.strictObject({
            postId: generalValidationFields.id(lang),
        }),
        body: z.strictObject({
            mentions: z.array(generalValidationFields.id(lang)).min(1).max(5).optional(),
            removedMentions: z.array(generalValidationFields.id(lang)).min(1).max(5).optional(),
            removedAttachments: z.array(z.string()).max(3).optional(),
            allowShare: z.stringbool({ truthy: ['true'], falsy: ['false'] }).optional(),
            content: z.string().min(5).max(50000).optional(),
            privacy: z.coerce.number().pipe(z.union([
                z.literal(PrivacyEnum.FRIENDS),
                z.literal(PrivacyEnum.PUBLIC),
                z.literal(PrivacyEnum.ONLY_ME)
            ])).optional()
        }),
        files: z.array(generalValidationFields.file(lang).optional()).max(3).optional()

    }).superRefine((data, ctx) => {

        if (!Object.values(data.body).length && !data.files?.length) {
            ctx.addIssue({
                code: "custom",
                path: ['body'],
                message: "all fields are empty"
            })
        }

        if (data.body.mentions?.length) {
            data.body.mentions = [...new Set(data.body.mentions)]
        }

        if (data.body.removedMentions?.length) {
            data.body.removedMentions = [...new Set(data.body.removedMentions)]
        }

        if (data.body.removedAttachments?.length) {
            data.body.removedAttachments = [...new Set(data.body.removedAttachments)]
        }
    })
}


export const list = (lang: LanguageEnum) => {
    return z.object({
        query: z.strictObject({
            page: z.coerce.number().int().min(1).default(1),
            limit: z.coerce.number().int().min(1).max(100).default(5),
            search: z.string().optional(),
            userId: generalValidationFields.id(lang).optional()
        })
    })
}


export const react = (lang: LanguageEnum) => {
    return z.object({
        params: z.strictObject({
            postId: generalValidationFields.id(lang),
        }),
        body: z.strictObject({
            emoji: z.coerce.number().pipe(z.enum(EmojiEnum))
        })
    })
}
