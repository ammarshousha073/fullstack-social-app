import { GraphQLEnumType, GraphQLID, GraphQLList, GraphQLNonNull, GraphQLObjectType, GraphQLString } from "graphql";
import { GENDER_ENUM, ProviderEnum, ROLE_ENUM } from "../../../common/enum";
import { IUser } from "../../../common/interface";


export const welcome = new GraphQLObjectType({
    name: "Welcome",
    fields: {
        name: { type: GraphQLString }
    }
})

export const GenderGQLEnum = new GraphQLEnumType({
    name: "GenderEnum",
    values: {
        MALE: { value: GENDER_ENUM.MALE },
        FEMALE: { value: GENDER_ENUM.FEMALE }
    }
})

export const UserRoleGQLEnum = new GraphQLEnumType({
    name: "RoleEnum",
    values: {
        USER: { value: ROLE_ENUM.USER },
        ADMIN: { value: ROLE_ENUM.ADMIN }
    }
})

export const ProviderGQLEnum = new GraphQLEnumType({
    name: "ProviderEnum",
    values: {
        SYSTEM: { value: ProviderEnum.SYSTEM },
        GOOGLE: { value: ProviderEnum.GOOGLE }
    }
})

export const oneUserType: GraphQLObjectType = new GraphQLObjectType({
    name: "OneUserResponse",
    fields: () => {
        return {
            _id: { type: new GraphQLNonNull(GraphQLID) },

            username: {
                type: GraphQLString,
                resolve: (parent: IUser) => {
                    console.log({ parent });

                    return (parent.gender == GENDER_ENUM.MALE ? `MR` : "Mis") + `: ${parent.firstName} ${parent.lastName}`
                }
            },
            firstName: { type: new GraphQLNonNull(GraphQLString) },
            lastName: { type: new GraphQLNonNull(GraphQLString) },
            email: { type: new GraphQLNonNull(GraphQLString) },
            password: { type: GraphQLString },

            changeStatusAt: { type: GraphQLString },

            phone: { type: GraphQLString },
            DOB: { type: GraphQLString },
            createdAt: { type: GraphQLString },
            updatedAt: { type: GraphQLString },
            confirmEmail: { type: GraphQLString },
            image: { type: GraphQLString },
            coverImage: { type: new GraphQLList(GraphQLString) },
            changeCredentialsTime: { type: GraphQLString },


            role: { type: new GraphQLNonNull(UserRoleGQLEnum) },
            gender: { type: new GraphQLNonNull(GenderGQLEnum) },
            provider: { type: new GraphQLNonNull(ProviderGQLEnum) },
            friends: { type: new GraphQLList(oneUserType) },
        }
    }
})
