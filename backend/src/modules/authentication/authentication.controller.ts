import { NextFunction, Request, Response, Router } from "express";
import authService from "./authentication.service";
import { responseFormatter, validation } from "../../middleware";
import { IResponse, IUser } from "../../common/interface";
import *as validators from "./authentication.validation"
import { getIssuer } from "../../common/utils";
import { ILoginResponse } from "./entities/authication.entities";

const router = Router({
    strict: true,
    caseSensitive: true
});

router.post("/signup-with-gmail",
    validation(validators.signupWithGmail),
    responseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<IResponse<ILoginResponse>> => {
            const { data, status } = await authService.signupWithGmail(req.validate.body, getIssuer(req))
            return { data, status }
        }
    ))

router.post("/signup",
    validation(validators.signup),
    responseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IUser>> => {
            const data = await authService.signup(req.validate.body)
            return { status: 201, data }
        }
    )
);

router.patch("/confirm-email", validation(validators.confirmEmail),
    responseFormatter(
        async (req: Request, res: Response, next: NextFunction) => {
            await authService.confirmEmail(req.validate.body)
        }
    ))
router.patch("/resend-confirm-email", validation(validators.ResendConfirmEmail),
    responseFormatter(
        async (req: Request, res: Response, next: NextFunction) => {
            await authService.resendConfirmEmail(req.validate.body)
        }
    ))


router.post("/login",
    validation(validators.Login),
    responseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<IResponse<ILoginResponse>> => {
            const data = await authService.login(req.validate.body, getIssuer(req))
            return { data, status: 201 }
        }
    ))

export default router;