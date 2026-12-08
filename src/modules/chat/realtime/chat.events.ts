import { Server } from "socket.io";
import { IAuthSocket } from "../../../common/interface";
import { LanguageEnum } from "../../../common/enum";
import { graphValidation } from "../../../middleware";
import { chatService, ChatService } from "../chat.service";
import * as validators from "../chat.validation";

export class ChatEvent {
    private chatService: ChatService
    constructor() {
        this.chatService = chatService
    }

    sendMessage = async (data: { content: string; sendTo: string }, socket: IAuthSocket, io: Server) => {
        try {
            const { content, sendTo } = await graphValidation(validators.sendMessage(LanguageEnum.EN), data)
            await this.chatService.sendMessage({ content, sendTo, socket, io });
        } catch (error) {
            socket.emit("custom_connect_error", error);
        }
    };

    sendGroupMessage = async (data: { content: string; groupId: string }, socket: IAuthSocket, io: Server) => {
        try {
            const { content, groupId } = await graphValidation(validators.sendGroupMessage(LanguageEnum.EN), data)
            await this.chatService.sendGroupMessage({ content, groupId, socket, io });
        } catch (error) {
            socket.emit("custom_connect_error", error);
        }
    };

    joinRoom = async (data: { roomId: string }, socket: IAuthSocket, io: Server) => {
        try {
            const { roomId } = await graphValidation(validators.joinRoom(LanguageEnum.EN), data)
            await this.chatService.joinRoom({ roomId, socket, io });
        } catch (error) {
            socket.emit("custom_connect_error", error);
        }
    };
}

export const chatEvent = new ChatEvent()
