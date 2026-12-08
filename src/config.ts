import { resolve } from "node:path";
import dotenv from "dotenv";
import { number } from "zod";

export const NODE_ENV : string= process.env.NODE_ENV ?? "development";

dotenv.config({
  path: resolve(`.env.${NODE_ENV}`)
});

export const PORT : number = parseInt(process.env.PORT ?? "9000");



export const FACEBOOK : string = process.env.FACEBOOK as string
export const INSTAGRAM : string= process.env.INSTAGRAM as string
export const TWITTER : string= process.env.TWITTER as string

export const DB_URI : string= process.env.DB_URI as string
if (!DB_URI) {
    throw new Error("DB_URI is not defined in environment variables");
}

export const APP_EMAIL : string= process.env.APP_EMAIL as string
export const APP_PASSWORD : string= process.env.APP_PASSWORD as string
export const APPLICATION_NAME : string= process.env.APPLICATION_NAME as string

export const SALT : number= parseInt(process.env.SALT ?? "12") as number
export const IV_LENTGH : number= parseInt(process.env.IV_LENTGH ?? "16") as number
export const ENC_KEY : string= process.env.ENC_KEY as string

export const ACCESS_USER_TOKEN_SIGNATURE : string= process.env.ACCESS_USER_TOKEN_SIGNATURE as string
export const ACCESS_ADMIN_TOKEN_SIGNATURE : string= process.env.ACCESS_ADMIN_TOKEN_SIGNATURE as string
export const REFRESH_USER_TOKEN_SIGNATURE : string= process.env.REFRESH_TOKEN_SIGNATURE as string
export const REFRESH_ADMIN_TOKEN_SIGNATURE : string= process.env.REFRESH_TOKEN_SIGNATURE as string
//
export const REDIS_URI : string= process.env.REDIS_URI as string
export const REDIS_USERNAME : string= process.env.REDIS_USERNAME as string
export const REDIS_PASSWORD : string= process.env.REDIS_PASSWORD as string
export const REDIS_HOST : string= process.env.REDIS_HOST as string
export const REDIS_PORT : number= parseInt(process.env.REDIS_PORT ?? "15905")  as number

export const REFRESH_TOKEN_EXPIRES_IN : number= parseInt(process.env.REFRESH_TOKEN_EXPIRES_IN ?? "31536000")  as number
export const ACCESS_TOKEN_EXPIRES_IN : number= parseInt(process.env.ACCESS_TOKEN_EXPIRES_IN ?? "1800") as number
export const WEB_CLIENT_IDS : string[] = process.env.WEB_CLIENT_IDS?.split(",") || []
export const ORIGINS : string[] = process.env.ORIGINS?.split(",") || []


// export const JWT_ISSUER : string= "SarahaAPP_FOR_AMMAR";

// export const RATE_LIMIT_CONFIG : string= {
//     LOGIN: {
//         windowSeconds: 60,
//         maxRequests: 5
//     },

//     SIGNUP: {
//         windowSeconds: 60 * 60,
//         maxRequests: 5
//     },

//     FORGOT_PASSWORD: {
//         windowSeconds: 15 * 60,
//         maxRequests: 3
//     },

//     RESEND_OTP: {
//         windowSeconds: 15 * 60,
//         maxRequests: 3
//     }
// };

export const AWS_REGION : string= process.env.AWS_REGION as string
export const AWS_BUCKET_NAME : string= process.env.AWS_BUCKET_NAME as string
export const AWS_ACCESS_KEY_ID : string= process.env.AWS_ACCESS_KEY_ID as string
export const AWS_ACCESS_SECRET_KEY : string= process.env.AWS_ACCESS_SECRET_KEY as string
export const AWS_S3_EXPIRES_IN : number= parseInt(process.env.AWS_S3_EXPIRES_IN ?? "120") as number
