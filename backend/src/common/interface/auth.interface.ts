import { Socket } from "socket.io";
import { HUser } from "../../DB/model/user.model";
import { JwtPayloadType } from "../service";

export interface IAuthSocket extends Socket {
    credentials?: {
        user: Partial<HUser>,
        payload: JwtPayloadType
    }
}
