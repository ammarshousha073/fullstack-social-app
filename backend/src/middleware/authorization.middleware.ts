import { NextFunction, Request, Response } from "express";
import { ForbiddenException } from "../common/exception";
import { ROLE_ENUM } from "../common/enum";
import { GQLException } from "../common/exception";


export const graphAuthorization = async (accessRoles: ROLE_ENUM[] = [], role: ROLE_ENUM) => {
    if (!accessRoles.includes(role)) {
        throw new GQLException("Not authorized account", 403)
    }
    return true
}


export const authorization = (accessRoles: ROLE_ENUM[] = []) => {
    return (req: Request, res: Response, next: NextFunction) => {
        if (!accessRoles.includes(req.user?.role as ROLE_ENUM)) {
            throw new ForbiddenException("Not authorized account")
        }
        next()
    }
}
