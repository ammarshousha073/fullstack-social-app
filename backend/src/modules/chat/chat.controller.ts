import { NextFunction, Request, Response, Router } from "express";
import { authentication, responseFormatter, uploadMiddleware, validation } from "../../middleware";
import { IChat, IResponse } from "../../common/interface";
import { chatService } from "./chat.service";
import * as validators from './chat.validation'
import { fileValidation, localFileUpload } from "../../common/utils";
import { IFile } from "../../common/types/multer.types";
import { HUser } from "../../DB/model/user.model";
import { GetChatDto, GetGroupChatDto } from "./dto/chat.dto";
const router = Router({ caseSensitive: true, strict: true })


router.get("/",
    authentication(),
    responseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IChat[]>> => {
            const data = await chatService.listChats(req.user as HUser)
            return { data }
        }
    ))

router.get("/:userId",
    authentication(),
    validation(validators.getChat),
    responseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IChat>> => {
            const data = await chatService.getChat(req.user as HUser, req.validate.params as GetChatDto['params'], req.validate.query as GetChatDto['query'])
            return { data }
        }
    ))

router.get("/group/:groupId",
    authentication(),
    validation(validators.getGroupChat),
    responseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IChat>> => {
            const data = await chatService.getGroupChat(req.user as HUser, req.validate.params as GetGroupChatDto['params'], req.validate.query as GetGroupChatDto['query'])
            return { data }
        }
    ))

router.post("/group",
    authentication(),
    uploadMiddleware({
        multerMiddleware: localFileUpload({}).single("attachment"),
        validation: fileValidation.image,
        isRequired: false
    }),
    validation(validators.createGroup),
    responseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IChat>> => {
            const data = await chatService.createGroup(req.user as HUser, req.validate.body, req.file as IFile)
            return { data, status: 201 }
        }
    ))

export default router
