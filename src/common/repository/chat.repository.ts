import { HydratedDocument, PopulateOptions, ProjectionType, QueryFilter, QueryOptions } from "mongoose";
import { DatabaseRepository } from "./base.repository";
import { ChatModel } from "../../DB/model/chat.model";
import { IChat } from "../interface";

export class ChatRepository extends DatabaseRepository<IChat> {
    constructor() {
        super(ChatModel);
    }

    async findChat({
        filter,
        options = {},
        page = 1,
        limit = 5,
    }: {
        filter?: QueryFilter<IChat>;
        select?: ProjectionType<IChat> | null;
        options?: QueryOptions<IChat>;
        page?: number;
        limit?: number;
    }): Promise<HydratedDocument<IChat> | null> {
        page = Math.floor(page < 1 ? 1 : page);
        limit = Math.floor(limit < 1 ? 5 : limit);
        const skip = -page * limit;
        console.log({ skip, limit });

        const doc = await this.model
            .findOne(filter, {
                messages: { $slice: [skip, limit] },
            } as ProjectionType<IChat>)
            .populate((options?.populate as PopulateOptions[]) || []);
        console.log(doc);

        return doc;
    }
}
