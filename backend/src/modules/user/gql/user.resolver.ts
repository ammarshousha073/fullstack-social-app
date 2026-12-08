import { userService, UserService } from "../user.service"
import { graphAuthorization } from "../../../middleware"
import { ROLE_ENUM } from "../../../common/enum"
import { HUser } from "../../../DB/model/user.model"
// GQL Controller
export class UserResolver {
    private userService: UserService
    constructor() {
        this.userService = userService
    }
    welcome = (parent: unknown, args: { name: string }, ctx: any) => {
        //  authentication & authorization
        //validation
        return { name: args.name }
    }

    profile = async (parent: unknown, args: unknown, ctx: any) => {
        await graphAuthorization([ROLE_ENUM.USER, ROLE_ENUM.ADMIN], ctx.req.raw.user.role)
        const user = ctx.req.raw.user as HUser
        await user.populate([{ path: "friends" }])
        return await this.userService.profile(user)
    }

}

export const userResolver = new UserResolver()
