import { NextFunction, Request, Response, Router } from "express";
import { authentication, responseFormatter, uploadMiddleware, validation } from "../../middleware";
import { IPaginate, IPost, IResponse } from "../../common/interface";
import { postService } from "./post.service";
import * as validators from './post.validation'
import { fileValidation, localFileUpload } from "../../common/utils";
import { IFile } from "../../common/types/multer.types";
import { HUser } from "../../DB/model/user.model";
import { HPost } from "../../DB/model/post.model";
import { ListDto, ReactDto, UpdatePostDto } from "./dto/post.dto";
const router = Router({ caseSensitive: true, strict: true })


router.get("/",
    authentication(),
    validation(validators.list),
    responseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IPaginate<HPost>>> => {
            const data = await postService.list(req.user as HUser, req.validate.query as ListDto['query'])
            return { data }
        }
    ))

router.post("/",
    authentication(),
    uploadMiddleware({
        multerMiddleware: localFileUpload({}).array("attachments", 3),
        validation: fileValidation.image,
        isRequired: false
    }),
    validation(validators.createPost),
    responseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IPost>> => {
            const post = await postService.create(req.user as HUser, req.validate.body, req.files as IFile[])
            return { data: post, status: 201 }
        }
    ))

router.patch("/:postId",
    authentication(),
    uploadMiddleware({
        multerMiddleware: localFileUpload({}).array("attachments", 3),
        validation: fileValidation.image,
        isRequired: false
    }),
    validation(validators.updatePost),
    responseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IPost>> => {
            const post = await postService.update(req.user as HUser, req.validate.params as UpdatePostDto['params'], req.validate.body, req.files as IFile[])
            return { data: post }
        }
    ))

router.patch("/:postId/react",
    authentication(),
    validation(validators.react),
    responseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IPost>> => {
            const post = await postService.react(req.user as HUser, req.validate.params as ReactDto['params'], req.validate.body)
            return { data: post }
        }
    ))

export default router
