import mongoose from "mongoose";
import { EmojiEnum, PrivacyEnum } from "../enum";
import { IUser } from "./user.interface";

export interface IReaction {

    createdBy: mongoose.Types.ObjectId | IUser;
    emoji: EmojiEnum;
    createdAt?: Date
    updatedAt?: Date
}
export interface IPost {
    assetsId: string;
    content: string;
    attachments: string[];
    mentions?: mongoose.Types.ObjectId[] | IUser[];
    allowShare: boolean;
    sharedBy?: mongoose.Types.ObjectId[] | IUser[];
    privacy: PrivacyEnum
    reactions?: IReaction[]

    createdBy: mongoose.Types.ObjectId | IUser;
    createdAt?: Date
    updatedAt?: Date
}
