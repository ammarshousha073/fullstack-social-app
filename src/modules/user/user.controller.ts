import { NextFunction, Request, Response, Router } from "express";
import { authentication, authorization, responseFormatter, uploadMiddleware, validation } from "../../middleware";
import userService from "./user.service";
import { IFriendRequest, IResponse, IUser } from "../../common/interface";
import { HUser } from "../../DB/model/user.model";
import { ROLE_ENUM, StorageApproachEnum, TokenTypeEnum } from "../../common/enum";
import { fileValidation, getIssuer, localFileUpload } from "../../common/utils";
import { JwtPayloadType } from "../../common/service";
import { IFile } from "../../common/types/multer.types";
import * as validators from "./user.validation";
import { AcceptFriendRequestDto, AccountActionDto, SearchUsersDto } from "./dto/user.dto";
const router = Router({ caseSensitive: true, strict: true });

router.get("/", authentication(), responseFormatter(
    async (req: Request, res: Response, next: NextFunction): Promise<IResponse<HUser>> => {
        const data = await userService.profile(req.user as HUser)
        return { data }
    }
))

router.post("/rotate-token", authentication(TokenTypeEnum.REFRESH), responseFormatter(
    async (req: Request, res: Response, next: NextFunction) => {
        const data = await userService.rotateToken(req.payload as JwtPayloadType, req.user as HUser, getIssuer(req))
        return { data, status: 201 }
    }
))

router.post("/logout", authentication(), validation(validators.logout), responseFormatter(
    async (req: Request, res: Response, next: NextFunction) => {
        await userService.logout(req.payload as JwtPayloadType, req.user as HUser, req.validate.body)
    }
))

router.patch("/profile-image", authentication(), uploadMiddleware({
    multerMiddleware: localFileUpload({ storageApproach: StorageApproachEnum.DISK }).single("attachment"),
    validation: fileValidation.image
}), responseFormatter(
    async (req: Request, res: Response, next: NextFunction) => {
        const data = await userService.profileImage(req.file as IFile, req.user as HUser)
        return { data }
    }
))


router.patch("/profile-cover-image", authentication(), uploadMiddleware({
    multerMiddleware: localFileUpload({}).array("attachments", 2),
    validation: fileValidation.image
}), responseFormatter(
    async (req: Request, res: Response, next: NextFunction) => {
        const data = await userService.profileCoverImages(req.files as IFile[], req.user as HUser)
        return { data }
    }
))

router.patch("/", authentication(), validation(validators.updateProfile), responseFormatter(
    async (req: Request, res: Response, next: NextFunction) => {
        const data = await userService.updateProfile(req.validate.body, req.user as HUser)
        return { data }
    }
))

router.delete("/", authentication(), responseFormatter(
    async (req: Request, res: Response, next: NextFunction) => {
        await userService.freezeAccount(req.user as HUser)
    }
))

router.patch("/:userId/restore", authentication(), authorization([ROLE_ENUM.ADMIN]), validation(validators.accountAction), responseFormatter(
    async (req: Request, res: Response, next: NextFunction) => {
        const data = await userService.restoreAccount(req.validate.params as AccountActionDto)
        return { data }
    }
))

router.delete("/:userId", authentication(), authorization([ROLE_ENUM.ADMIN]), validation(validators.accountAction), responseFormatter(
    async (req: Request, res: Response, next: NextFunction) => {
        await userService.hardDeleteAccount(req.validate.params as AccountActionDto)
    }
))


router.post("/send-friend-request",
    authentication(),
    validation(validators.sendFriendRequest),
    responseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IFriendRequest>> => {
            const request = await userService.sendFriendRequest(req.body, req.user as HUser)
            return { data: request }
        }
    ))

router.patch("/accept-friend-request/:friendRequestId",
    authentication(),
    validation(validators.acceptFriendRequest),
    responseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IFriendRequest>> => {
            const request = await userService.acceptFriendRequest(req.params as AcceptFriendRequestDto, req.user as HUser)
            return { data: request }
        }
    ))

router.patch("/cancel-friend-request/:friendRequestId",
    authentication(),
    validation(validators.acceptFriendRequest),
    responseFormatter(
        async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IFriendRequest>> => {
            const request = await userService.cancelFriendRequest(req.params as AcceptFriendRequestDto, req.user as HUser)
            return { data: request }
        }
    ))

router.get("/friend-requests", authentication(), responseFormatter(
    async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IFriendRequest[]>> => {
        const data = await userService.friendRequests(req.user as HUser)
        return { data }
    }
))

router.get("/friends", authentication(), responseFormatter(
    async (req: Request, res: Response, next: NextFunction): Promise<IResponse<IUser[]>> => {
        const data = await userService.friends(req.user as HUser)
        return { data }
    }
))

router.get("/search", authentication(), validation(validators.searchUsers), responseFormatter(
    async (req: Request, res: Response, next: NextFunction): Promise<IResponse<Record<string, unknown>[]>> => {
        const data = await userService.search(req.user as HUser, req.query as SearchUsersDto)
        return { data }
    }
))

router.get("/:userId/profile", authentication(), validation(validators.accountAction), responseFormatter(
    async (req: Request, res: Response, next: NextFunction): Promise<IResponse<Record<string, unknown>>> => {
        const data = await userService.userProfile(req.user as HUser, req.params as AccountActionDto)
        return { data }
    }
))
export default router
