import z from "zod";
import { confirmEmail, Login, ResendConfirmEmail, signup, signupWithGmail } from "../authentication.validation";


export type SignupDto = z.infer<ReturnType<typeof signup>>
export type ConfirmEmailDto = z.infer<ReturnType<typeof confirmEmail>>['body']
export type ResendConfirmEmailDto = z.infer<ReturnType<typeof ResendConfirmEmail>>['body']
export type LoginDto = z.infer<typeof Login>['body']
export type SignupWithGmailDto = z.infer<typeof signupWithGmail>['body']
