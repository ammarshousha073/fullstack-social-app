import mongoose from "mongoose";
import { AccountStatusEnum, GENDER_ENUM, ProviderEnum, ROLE_ENUM } from "../enum";

export interface IUser {
    status: AccountStatusEnum;
    changeStatusAt: Date;
    firstName: string;
    lastName: string;
    email: string;
    username?: string;

    password: string;
    gender?: GENDER_ENUM;
    role: ROLE_ENUM;
    provider: ProviderEnum
    phone?: string;
    DOB?: Date;
    confirmEmail?: Date;
    image?: string;
    coverImage?: string[];
    friends?: mongoose.Types.ObjectId[];
    changeCredentialsTime: Date | null;
    createdAt?: Date;
    updatedAt?: Date;
}
