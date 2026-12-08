import { z } from "zod";
import { LanguageEnum } from "../../common/enum";
import { generalValidationFields } from "../../common/utils";


export const getChat = (lang: LanguageEnum) => {
    return z.object({
        params: z.strictObject({
            userId: generalValidationFields.id(lang),
        }),
        query: z.strictObject({
            page: z.coerce.number().int().min(1).optional(),
            size: z.coerce.number().int().min(1).optional(),
        }),
    })
}

export const getGroupChat = (lang: LanguageEnum) => {
    return z.object({
        params: z.strictObject({
            groupId: generalValidationFields.id(lang),
        }),
        query: z.strictObject({
            page: z.coerce.number().int().min(1).optional(),
            size: z.coerce.number().int().min(1).optional(),
        }),
    })
}

export const createGroup = (lang: LanguageEnum) => {
    return z.object({
        body: z.strictObject({
            group: z.string().min(2).max(5000),
            participants: z.array(generalValidationFields.id(lang)).min(1),
        }).superRefine((data, ctx) => {
            if (data.participants?.length && data.participants.length !== [...new Set(data.participants)].length) {
                ctx.addIssue({
                    code: "custom",
                    path: ["participants"],
                    message: "Duplicated participants"
                })
            }
        }),
        file: generalValidationFields.file(lang).optional()
    })
}

export const sendMessage = (lang: LanguageEnum) => {
    return z.strictObject({
        content: z.string().min(1).max(500000),
        sendTo: generalValidationFields.id(lang),
    })
}

export const sendGroupMessage = (lang: LanguageEnum) => {
    return z.strictObject({
        content: z.string().min(1).max(500000),
        groupId: generalValidationFields.id(lang),
    })
}

export const joinRoom = (lang: LanguageEnum) => {
    return z.strictObject({
        roomId: z.string(),
    })
}
