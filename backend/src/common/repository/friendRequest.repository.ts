import { DatabaseRepository } from "./base.repository";
import { FriendRequestModel } from "../../DB/model/friendRequest.model";
import { IFriendRequest } from "../interface";

export class FriendRequestRepository extends DatabaseRepository<IFriendRequest> {
    constructor() {
        super(FriendRequestModel);
    }
}
