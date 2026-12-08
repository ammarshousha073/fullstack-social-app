import { GraphQLNonNull } from "graphql"
import * as gqlArgs from "./user.args.gql"
import * as gqlTypes from "./user.types.gql"
import { userResolver, UserResolver } from "./user.resolver"


class UserGQLSchema {
    private userResolver: UserResolver
    constructor() {
        this.userResolver = userResolver
    }

    registerQuery() {
        return {
            welcome: {
                type: gqlTypes.welcome,
                description: "first api call to test integration",
                args: gqlArgs.welcome,
                resolve: this.userResolver.welcome
            },
            profile: {
                type: new GraphQLNonNull(gqlTypes.oneUserType),
                resolve: this.userResolver.profile
            },
        }
    }

    registerMutation() {
        return {}
    }
}

export const userGQLSchema = new UserGQLSchema()
