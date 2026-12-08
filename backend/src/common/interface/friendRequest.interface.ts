import mongoose from "mongoose";
import { FriendRequestStatusEnum } from "../enum";
import { IUser } from "./user.interface";

export interface IFriendRequest {
    note?: string;
    senderId: mongoose.Types.ObjectId | IUser;
    receiverId: mongoose.Types.ObjectId | IUser;
    status: FriendRequestStatusEnum;
    createdAt?: Date;
    updatedAt?: Date;
}
