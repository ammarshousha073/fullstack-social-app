import { z } from "zod";
import { createComment, list, listReplies, replyOnComment } from "../comment.validation";



export type ListDto = z.infer<ReturnType<typeof list>>
export type CreateCommentDto = z.infer<ReturnType<typeof createComment>>
export type ReplyOnCommentDto = z.infer<ReturnType<typeof replyOnComment>>
export type ListRepliesDto = z.infer<ReturnType<typeof listReplies>>
