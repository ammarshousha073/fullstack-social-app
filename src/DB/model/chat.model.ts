import mongoose, { HydratedDocument } from "mongoose";
import { IChat, IMessage } from "../../common/interface";

const messageSchema = new mongoose.Schema<IMessage>(
    {
        content: { type: String, minLength: 1, maxLength: 500000, required: true },
        createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    },
    {
        timestamps: true,
    }
);

const chatSchema = new mongoose.Schema<IChat>(
    {
        //OVO
        participants: [{ type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }],
        messages: [messageSchema],

        //OVM
        group: { type: String },
        group_image: { type: String },
        roomId: {
            type: String, required: function (this) {
                return this.group
            }
        },

        createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    },
    {
        timestamps: true,
        toObject: { virtuals: true },
        toJSON: { virtuals: true },
        strict: true,
        strictQuery: true,
    }
);

export const ChatModel =
    mongoose.models.Chat ||
    mongoose.model<IChat>("Chat", chatSchema);

export type HChat = HydratedDocument<IChat>
