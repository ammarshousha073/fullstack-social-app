import mongoose, { HydratedDocument } from "mongoose";
import { IComment } from "../../common/interface";
import { reactionSchema } from "./post.model";

const commentSchema = new mongoose.Schema<IComment>(
    {
        content: {
            type: String, minLength: 5, maxLength: 500000, required: function (this) {
                return !this.attachments?.length
            }
        },
        attachments: [String],
        mentions: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
        reactions: [reactionSchema],

        postId: { type: mongoose.Schema.Types.ObjectId, ref: "Post", required: true },
        commentId: { type: mongoose.Schema.Types.ObjectId, ref: "Comment" },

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

export const CommentModel =
    mongoose.models.Comment ||
    mongoose.model<IComment>("Comment", commentSchema);

export type HComment = HydratedDocument<IComment>
