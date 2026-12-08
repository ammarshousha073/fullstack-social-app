
import { z } from "zod";
import { LanguageEnum } from "../../common/enum";
import { generalValidationFields } from "../../common/utils";


export const loginSchema = z.strictObject({
    email:generalValidationFields.email,

    password : generalValidationFields.password,

    issuer:generalValidationFields.issuer
});


export const Login = z.object({
    body: loginSchema.safeExtend({
        FCM: z.string().optional()
    }),
});


export const signup = (lang:LanguageEnum)=>{
    return  z.object({
body : loginSchema.safeExtend({
username: generalValidationFields.username(lang),

phone: generalValidationFields.phone,
confirmPassword: generalValidationFields.confirmPassword,
gender: generalValidationFields.gender

}).superRefine((data, ctx) => {

    console.log(data , ctx);

    generalValidationFields.matchFields({ original: "password", copy: "confirmPassword", data, ctx , lang });

    if (!data.username.includes(" ")) {
        ctx.addIssue({
            code: "custom",
            path: ["username"],
            message: "Username must contain at least one space",
        });
    }

})});
}



export const confirmEmail = (lang = LanguageEnum.AR) => {
    return z.object({
        body: z.strictObject({
            email: generalValidationFields.email,
            otp: generalValidationFields.otp(lang),
        }),
    });
};




export const ResendConfirmEmail = () => {
    return z.object({
        body: z.strictObject({
            email: generalValidationFields.email,
        }),
    });
};


export const resetforgotpassword = (lang:LanguageEnum) =>
    z.object({
        body: z.object({
            email: generalValidationFields.email,
            otp: generalValidationFields.otp(lang),
            password: generalValidationFields.password,
            confirmPassword: generalValidationFields.confirmPassword,
        }).superRefine((data, ctx) => {
            if (data.password !== data.confirmPassword) {
                ctx.addIssue({
                    code: "custom",
                    path: ["confirmPassword"],
                    message: "Password and confirm password do not match",
                });
            }
        }),
    });


//     phone: z.e164(),

//     confirmPassword: z
//         .string()
//         .min(8)
//         .max(20),
// }).superRefine((data, ctx) => {

//     // Check password confirmation
 

//     // Check username contains at least one space
//     if (!data.username.includes(" ")) {
//         ctx.addIssue({
//             code: "custom",
//             path: ["username"],
//             message: "Username must contain at least one space",
//         });
//     }
// });

// ==================== Signup Schema ====================

// export const signup = z.object({
//     body: signupSchema,

//     query: z.strictObject({
//         lang: z.string().length(2).optional(),
//     }),
// });


export const signupWithGmail = z.object({
    body: z.strictObject({
        idToken: z.string(),
    }),
});
