import { GraphQLNonNull } from "graphql"
import * as gqlArgs from "./post.args.gql"
import * as gqlTypes from "./post.types.gql"
import { postResolver, PostResolver } from "./post.resolver"


class PostGQLSchema {
    private postResolver: PostResolver
    constructor() {
        this.postResolver = postResolver
    }

    registerQuery() {
        return {
            allPosts: {
                type: new GraphQLNonNull(gqlTypes.allPosts),
                args: gqlArgs.allPosts,
                resolve: this.postResolver.allPosts
            },
        }
    }

    registerMutation() {
        return {
            reactPost: {
                type: new GraphQLNonNull(gqlTypes.onePostType),
                args: gqlArgs.reactPost,
                resolve: this.postResolver.reactPost
            },
        }
    }
}

export const postGQLSchema = new PostGQLSchema()
