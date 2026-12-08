import { GraphQLBoolean, GraphQLEnumType, GraphQLID, GraphQLInt, GraphQLList, GraphQLNonNull, GraphQLObjectType, GraphQLString } from "graphql";
import { EmojiEnum, PrivacyEnum } from "../../../common/enum";
import { oneUserType } from "../../user/gql/user.types.gql";


export const PrivacyGQLEnum = new GraphQLEnumType({
    name: "PrivacyEnum",
    values: {
        PUBLIC: { value: PrivacyEnum.PUBLIC },
        FRIENDS: { value: PrivacyEnum.FRIENDS },
        ONLY_ME: { value: PrivacyEnum.ONLY_ME },
    }
})

export const EmojiGQLEnum = new GraphQLEnumType({
    name: "EmojiEnum",
    values: {
        LIKE: { value: EmojiEnum.LIKE },
        LOVE: { value: EmojiEnum.LOVE },
        HAHA: { value: EmojiEnum.HAHA },
        SAD: { value: EmojiEnum.SAD },
        ANGRY: { value: EmojiEnum.ANGRY },
    }
})

export const reactionType = new GraphQLObjectType({
    name: "OneReactionResponse",
    fields: {
        createdBy: { type: GraphQLID },
        emoji: { type: EmojiGQLEnum },
        createdAt: { type: GraphQLString },
        updatedAt: { type: GraphQLString },
    }
})

export const onePostType = new GraphQLObjectType({
    name: "OnePostResponse",
    fields: {
        _id: { type: new GraphQLNonNull(GraphQLID) },
        assetsId: { type: new GraphQLNonNull(GraphQLString) },
        content: { type: GraphQLString },
        attachments: { type: new GraphQLList(GraphQLString) },
        mentions: { type: new GraphQLList(GraphQLID) },
        allowShare: { type: GraphQLBoolean },
        sharedBy: { type: new GraphQLList(GraphQLID) },
        privacy: { type: PrivacyGQLEnum },
        reactions: { type: new GraphQLList(reactionType) },

        createdBy: { type: oneUserType },
        createdAt: { type: GraphQLString },
        updatedAt: { type: GraphQLString },
    }
})

export const allPosts = new GraphQLObjectType({
    name: "AllPostsResponse",
    fields: {
        count: { type: GraphQLInt },
        limit: { type: GraphQLInt },
        pages: { type: GraphQLInt },
        currentPage: { type: GraphQLInt },
        docs: { type: new GraphQLList(onePostType) },
    }
})
