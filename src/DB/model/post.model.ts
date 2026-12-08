import mongoose, { HydratedDocument } from "mongoose";
import { EmojiEnum, PrivacyEnum } from "../../common/enum";
import { IPost, IReaction } from "../../common/interface";

export const reactionSchema = new mongoose.Schema<IReaction>(
    {
        createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        emoji: { type: Number, enum: EmojiEnum, default: EmojiEnum.LIKE },
    },
    {
        timestamps: true,
    }
);

const postSchema = new mongoose.Schema<IPost>(
    {
        assetsId: { type: String, required: true },
        content: {
            type: String, minLength: 5, maxLength: 50000, required: function (this) {
                return !this.attachments?.length
            }
        },
        attachments: [String],
        mentions: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
        allowShare: { type: Boolean, default: true },
        sharedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
        privacy: { type: Number, enum: PrivacyEnum, default: PrivacyEnum.PUBLIC },
        reactions: [reactionSchema],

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

export const PostModel =
    mongoose.models.Post ||
    mongoose.model<IPost>("Post", postSchema);

export type HPost = HydratedDocument<IPost>
