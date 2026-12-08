import { GraphQLID, GraphQLInt, GraphQLNonNull, GraphQLString } from "graphql";
import { EmojiGQLEnum } from "./post.types.gql";


export const allPosts = {
    page: { type: GraphQLInt },
    limit: { type: GraphQLInt },
    search: { type: GraphQLString },
}

export const reactPost = {
    postId: { type: new GraphQLNonNull(GraphQLID) },
    emoji: { type: new GraphQLNonNull(EmojiGQLEnum) },
}
