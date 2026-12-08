import mongoose from "mongoose";
import { IUser } from "./user.interface";

export interface IMessage {
    content: string;
    createdBy: mongoose.Types.ObjectId | IUser;
    createdAt?: Date
    updatedAt?: Date
}

export interface IChat {
    //OVO
    participants: mongoose.Types.ObjectId[] | IUser[];
    messages: IMessage[];

    //OVM
    group?: string;
    group_image?: string;
    roomId?: string;

    createdBy: mongoose.Types.ObjectId | IUser;
    createdAt?: Date
    updatedAt?: Date
}
