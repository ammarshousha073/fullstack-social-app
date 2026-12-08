import mongoose, { HydratedDocument } from "mongoose";
import { FriendRequestStatusEnum } from "../../common/enum";
import { IFriendRequest } from "../../common/interface";

const friendRequestSchema = new mongoose.Schema<IFriendRequest>(
    {
        note: { type: String },
        senderId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        receiverId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        status: { type: Number, enum: FriendRequestStatusEnum, default: FriendRequestStatusEnum.PENDING },
    },
    {
        timestamps: true,
        toObject: { virtuals: true },
        toJSON: { virtuals: true },
        strict: true,
        strictQuery: true,
    }
);

export const FriendRequestModel =
    mongoose.models.FriendRequest ||
    mongoose.model<IFriendRequest>("FriendRequest", friendRequestSchema);

export type HFriendRequest = HydratedDocument<IFriendRequest>
