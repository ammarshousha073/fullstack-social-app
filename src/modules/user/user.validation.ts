import { z } from "zod";
import { LanguageEnum, LogoutEnum } from "../../common/enum";
import { generalValidationFields } from "../../common/utils";

export const logout = z.object({
    body: z.strictObject({
        action: z.enum(LogoutEnum).default(LogoutEnum.DEVICE),
    }),
});


export const sendFriendRequest = (lang: LanguageEnum) => {
    return z.object({
        body: z.strictObject({
            receiverId: generalValidationFields.id(lang),
            note: z.string().optional(),
        })
    })
}


export const acceptFriendRequest = (lang: LanguageEnum) => {
    return z.object({
        params: z.strictObject({
            friendRequestId: generalValidationFields.id(lang),
        })
    })
}


export const updateProfile = (lang: LanguageEnum) => {
    return z.object({
        body: z.strictObject({
            username: generalValidationFields.username(lang).optional(),
            phone: generalValidationFields.phone.optional(),
            gender: generalValidationFields.gender.optional(),
            DOB: z.coerce.date().optional(),
        }).refine((data) => Object.values(data).length, { message: "all fields are empty" })
    })
}

export const accountAction = (lang: LanguageEnum) => {
    return z.object({
        params: z.strictObject({
            userId: generalValidationFields.id(lang),
        })
    })
}

export const searchUsers = (lang: LanguageEnum) => {
    return z.object({
        query: z.strictObject({
            search: z.string().optional()
        })
    })
}
