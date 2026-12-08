
import { DatabaseRepository } from "./base.repository";
import { UserModel } from "../../DB/model/user.model";
import { IUser } from "../interface";

export class UserRepository extends DatabaseRepository<IUser> {
    constructor() {
        super(UserModel);
    }
}