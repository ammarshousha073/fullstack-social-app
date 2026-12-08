import { GraphQLError } from "graphql";


export class GQLException extends GraphQLError {
    constructor(message: string, statusCode: number = 400, cause?: unknown) {
        super(message, { extensions: { statusCode, cause } })
    }
}
