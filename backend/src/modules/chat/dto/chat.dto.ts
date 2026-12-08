import { z } from "zod";
import { createGroup, getChat, getGroupChat, joinRoom, sendGroupMessage, sendMessage } from "../chat.validation";
import { IAuthSocket } from "../../../common/interface";
import { Server } from "socket.io";


export type GetChatDto = z.infer<ReturnType<typeof getChat>>
export type GetGroupChatDto = z.infer<ReturnType<typeof getGroupChat>>
export type CreateGroupDto = z.infer<ReturnType<typeof createGroup>>

export interface ISocketDto {
    socket: IAuthSocket,
    io: Server
}
export type SendMessageDto = z.infer<ReturnType<typeof sendMessage>> & ISocketDto
export type SendGroupMessageDto = z.infer<ReturnType<typeof sendGroupMessage>> & ISocketDto
export type JoinRoomDto = z.infer<ReturnType<typeof joinRoom>> & ISocketDto
