import { DatabaseRepository } from "./base.repository";
import { PostModel } from "../../DB/model/post.model";
import { IPost } from "../interface";

export class PostRepository extends DatabaseRepository<IPost> {
    constructor() {
        super(PostModel);
    }
}
