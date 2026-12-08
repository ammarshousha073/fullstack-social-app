import type { Server as HttpServer } from "http";
import { Server } from "socket.io";
import { IAuthSocket } from "../../common/interface";
import { cacheService, CacheService, tokenService, TokenService, UserIdType } from "../../common/service";
import { TokenTypeEnum } from "../../common/enum";
import { chatGateway, ChatGateway } from "../chat/realtime";

export class RealtimeGateway {
    private io!: Server
    private tokenService: TokenService
    private cacheService: CacheService
    private chatGateway: ChatGateway
    constructor() {
        this.tokenService = tokenService
        this.cacheService = cacheService
        this.chatGateway = chatGateway
    }

    key(userId: UserIdType) {
        return `user:sockets:${userId.toString()}`;
    }
    async addSocket(userId: UserIdType, socketId: string) {
        return await this.cacheService.sAdd({ key: this.key(userId), value: socketId });
    }

    async removeSocket(userId: UserIdType, socketId: string) {
        return await this.cacheService.sRem({ key: this.key(userId), value: socketId });
    }

    async getSockets(userId: UserIdType) {
        return await this.cacheService.sMembers(this.key(userId));
    }

    async hasSockets(userId: UserIdType) {
        return await this.cacheService.sCard(this.key(userId));
    }

    async removeUser(userId: UserIdType) {
        return await this.cacheService.del({ key: this.key(userId) });
    }


    initIo = (httpServer: HttpServer) => {
        this.io = new Server(httpServer, {
            cors: {
                origin: "*",
            },
        });

        this.io.use(async (socket: IAuthSocket, next) => {
            try {
                socket.credentials = await this.tokenService.decodeToken({
                    authorization: socket?.handshake?.auth?.authorization as string,
                    tokenType: TokenTypeEnum.ACCESS,
                });
                await this.addSocket(socket.credentials.user._id as UserIdType, socket.id)

                next();
            } catch (error: any) {
                next(error);
            }
        });

        this.io.on("connection", async (socket: IAuthSocket) => {
            this.chatGateway.registerEvents(socket, this.getIo());

            socket.on("disconnect", async () => {
                const userId = socket.credentials?.user?._id as UserIdType
                await this.removeSocket(userId, socket.id)
                if (!await this.hasSockets(userId)) {
                    this.getIo().emit("offline_user", userId)
                }
                console.log("after disconnect :: ", await this.getSockets(userId));
            });
        });
    };

    getIo = (): Server => {
        if (!this.io) {
            throw new Error("Socket.io not initialized! Call initIo first.");
        }
        return this.io;
    };

    async emitToUser({ userId, event, data }: { userId: UserIdType, event: string, data: unknown }) {
        const sockets = await this.getSockets(userId)
        if (sockets.length) {
            this.getIo().to(sockets).emit(event, data)
        }
    }
}

export const realtimeGateway = new RealtimeGateway()
