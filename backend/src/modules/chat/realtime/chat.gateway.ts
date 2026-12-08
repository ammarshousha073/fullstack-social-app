import { Server } from "socket.io";
import { IAuthSocket } from "../../../common/interface";
import { chatEvent, ChatEvent } from "./chat.events";

export class ChatGateway {
    private chatEvent: ChatEvent
    constructor() {
        this.chatEvent = chatEvent
    }

    registerEvents = (socket: IAuthSocket, io: Server) => {
        socket.on("sendMessage", async (data) => { await this.chatEvent.sendMessage(data, socket, io) })
        socket.on("sendGroupMessage", async (data) => { await this.chatEvent.sendGroupMessage(data, socket, io) })
        socket.on("join_room", async (data) => { await this.chatEvent.joinRoom(data, socket, io) })
    }
}

export const chatGateway = new ChatGateway()
