import { NextFunction, Request, Response, Router } from "express";
import { authentication, responseFormatter, uploadMiddleware, validation } from "../../middleware";
import { IComment, IPaginate, IResponse } from "../../common/interface";
import { commentService } from "./comment.service";
import * as validators from './comment.validation'
import { fileValidation, localFileUpload } from "../../common/utils/multer";
import { IFile } from "../../common/types/multer.types";
import { HUser } from "../../DB/model/user.model";
import { HComment } from "../../DB/model/comment.model";
import { ListDto, ListRepliesDto, ReplyOnCommentDto } from "./dto/comment.dto";
const router = Router({ mergeParams: true })
router.get("/",
    authentication(),
    validation(validators.list),
    responseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IPaginate<HComment>>> => {

            const data = await commentService.list(req.user as HUser, req.validate.params as ListDto['params'], req.validate.query as ListDto['query'])
            return { status: 200, data }
        }
    ))

router.post("/",
    authentication(),
    uploadMiddleware({
        multerMiddleware: localFileUpload({}).array("attachments", 3),
        validation: fileValidation.image,
        isRequired: false
    }),
    validation(validators.createComment),
    responseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IComment>> => {
            const data = await commentService.create(req.user as HUser, req.validate.params, req.validate.body, req.files as IFile[])
            return { status: 201, data }
        }
    ))

router.post("/:commentId/reply",
    authentication(),
    uploadMiddleware({
        multerMiddleware: localFileUpload({}).array("attachments", 3),
        validation: fileValidation.image,
        isRequired: false
    }),
    validation(validators.replyOnComment),
    responseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IComment>> => {
            const data = await commentService.reply(req.user as HUser, req.validate.params as ReplyOnCommentDto['params'], req.validate.body, req.files as IFile[])
            return { status: 201, data }
        }
    ))

router.get("/:commentId/reply",
    authentication(),
    validation(validators.listReplies),
    responseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IPaginate<HComment>>> => {
            const data = await commentService.listReplies(req.user as HUser, req.validate.params as ListRepliesDto['params'], req.validate.query as ListRepliesDto['query'])
            return { status: 200, data }
        }
    ))

export default router
