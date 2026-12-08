import { NextFunction, Request, RequestHandler, Response } from "express"
import { IResponse } from "../common/interface"
import { stat } from "node:fs"


export const responseFormatter = (handler: Function) : RequestHandler => {
    return async (
        req: Request,
        res: Response,
        next: NextFunction
    ):Promise <Response | void >=> {

        const {
            status = 200,
            message = true,
            data = undefined,
            extra = undefined
        }: IResponse = await handler(req, res, next) || {}
        console.log(res.headersSent);
        
        return res.status(status).json({
            message,
            status,
            data,
            extra
        })
    }
}