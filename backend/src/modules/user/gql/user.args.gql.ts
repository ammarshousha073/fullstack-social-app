import { GraphQLNonNull, GraphQLString } from "graphql";


export const welcome = {
    name: { type: new GraphQLNonNull(GraphQLString), description: "userName" },
}
