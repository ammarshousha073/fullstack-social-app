import { z } from "zod";
import { acceptFriendRequest, accountAction, searchUsers, sendFriendRequest, updateProfile } from "../user.validation";



export type SendFriendRequestDto = z.infer<ReturnType<typeof sendFriendRequest>>['body']
export type AcceptFriendRequestDto = z.infer<ReturnType<typeof acceptFriendRequest>>['params']
export type UpdateProfileDto = z.infer<ReturnType<typeof updateProfile>>['body']
export type AccountActionDto = z.infer<ReturnType<typeof accountAction>>['params']
export type SearchUsersDto = z.infer<ReturnType<typeof searchUsers>>['query']
