import { NextFunction, Request, Response } from "express";
import { TokenTypeEnum } from "../common/enum";
import { tokenService } from "../common/service";
import { BadRequestException, UnauthorizedException } from "../common/exception";

const bearerAuth = async ({ req, tokenType }: { req: Request, tokenType: TokenTypeEnum }) => {
    const [key, credential] = req.headers.authorization?.split(" ") || [];
    const { user, payload } = await tokenService.decodeToken({ authorization: credential as string, tokenType })
    req.user = user;
    req.payload = payload;
}



export const authentication = (tokenType = TokenTypeEnum.ACCESS) => {
    return async (req: Request, res: Response, next: NextFunction) => {

        const { authorization } = req.headers;

        if (!authorization) {
            throw new UnauthorizedException("Unauthorized Account")
        }
        const [key, credential] = authorization.split(" ") || [];

        switch (key) {
            case "Bearer":
                await bearerAuth({ req, tokenType })
                break;
            case "Basic":
                const [email, password] = Buffer.from(credential as string, 'base64').toString()?.split(":");
                req.user = await tokenService.basicAuth({ email: email as string, password: password as string })

                break

            default:
                throw new BadRequestException("Invalid authentication approach")
                break;
        }

        next()
    }
}
