
import { ConfirmEmailDto, LoginDto, ResendConfirmEmailDto, SignupDto, SignupWithGmailDto } from "./dto/authentication.dto";
import { OAuth2Client, TokenPayload } from "google-auth-library";
import { WEB_CLIENT_IDS } from "../../config";
import { ILoginResponse } from "./entities/authication.entities";
import { IUser } from "../../common/interface";
import { BadRequestException, ConflictException, NotfoundException } from "../../common/exception";
import { UserRepository } from "../../common/repository";
import { cacheService, CacheService, notificationService, NotificationService, tokenService, TokenService } from "../../common/service";
import { compare, encrypt, hash } from "../../common/security";
import { EmailSubjectEnum, ProviderEnum } from "../../common/enum";
import { createOtp, emailEvent, UserEmailKey, UserEmailTrailsKey } from "../../common/utils";

export class AuthenticationService {
    private userReporistory: UserRepository;
    private cacheService: CacheService;
    private tokenService: TokenService;
    private notificationService: NotificationService;

    constructor() {
        this.notificationService = notificationService
        this.cacheService = cacheService
        this.tokenService = tokenService
        this.userReporistory = new UserRepository()
    }


    async senEmailOtp({ email, subject, expiresIn = 120, maxTrails = 3, blockInSeconds = 300 }: { email: string, subject: EmailSubjectEnum, expiresIn?: number, maxTrails?: number, blockInSeconds?: number }) {

        const blockKey = `${UserEmailTrailsKey({ email, subject })}::Block`
        const remainingBlockTime = await this.cacheService.ttl({ key: blockKey })
        if (remainingBlockTime > 0) {
            throw new BadRequestException(`you have reached max trails please try again after ${remainingBlockTime} seconds`)
        }

        const remainingOtpTime = await this.cacheService.ttl({ key: UserEmailKey({ email, subject }) })
        if (remainingOtpTime > 0) {
            throw new BadRequestException(`you can not request new otp while current otp still valid please try again after ${remainingOtpTime} seconds`)
        }

        const trails = Number(await this.cacheService.get({ key: UserEmailTrailsKey({ email, subject }) }) || 0)
        if (trails >= maxTrails) {
            await this.cacheService.set({ key: blockKey, value: 1, ttl: blockInSeconds })
            throw new BadRequestException(`you have reached max trails please try again after ${blockInSeconds} seconds`)
        }

        const code = createOtp()
        await this.cacheService.set({
            key: UserEmailKey({ email, subject }),
            value: await hash(`${code}`),
            ttl: expiresIn
        })
        await this.cacheService.incrBy({ key: UserEmailTrailsKey({ email, subject }) })
        if (trails == 0) {
            await this.cacheService.expire({ key: UserEmailTrailsKey({ email, subject }), ttl: blockInSeconds })
        }

        emailEvent.emit("sendEmail", {
            recipient: { to: [email] },
            subject,
            data: { code, template: subject, expiresInMinutes: expiresIn / 60 }
        })
    }

    async signup(
        { email, password, phone, username }: SignupDto["body"]
    ): Promise<IUser> {

        const duplicatedAccount = await this.userReporistory.findOne({ filter: { email } })
        if (duplicatedAccount) throw new ConflictException("Email Exist")


        const account = await this.userReporistory.createOne({
            data: {
                username, email,
                phone: await encrypt(phone),
                password: await hash(password)
            }
        })
        await this.senEmailOtp({ email, subject: EmailSubjectEnum.CONFIRM_EMAIL })

        return account
    }

    async confirmEmail({ otp, email }: ConfirmEmailDto) {
        const account = await this.userReporistory.findOne({
            filter: {
                email,
                provider: ProviderEnum.SYSTEM,
                confirmEmail: { $exists: false }
            }
        })
        if (!account) throw new NotfoundException("Email  not Exist")

        const hashOtp = await this.cacheService.get({
            key: UserEmailKey({ email, subject: EmailSubjectEnum.CONFIRM_EMAIL }),
        })
        if (!hashOtp || !await compare(otp, hashOtp)) {
            throw new ConflictException("Invalid otp")
        }
        account.confirmEmail = new Date();
        await account.save()
        await this.cacheService.del({ key: await this.cacheService.keys({ prefix: UserEmailKey({ email, subject: EmailSubjectEnum.CONFIRM_EMAIL }) }) })
        return;
    }

    async resendConfirmEmail({ email }: ResendConfirmEmailDto) {
        const account = await this.userReporistory.findOne({
            filter: {
                email,
                provider: ProviderEnum.SYSTEM,
                confirmEmail: { $exists: false }
            }
        })
        if (!account) throw new NotfoundException("Email  not Exist")
        await this.senEmailOtp({ email, subject: EmailSubjectEnum.CONFIRM_EMAIL })
        return;
    }

    async verifyGoogleAccount(idToken: string): Promise<TokenPayload> {
        const client = new OAuth2Client();
        const ticket = await client.verifyIdToken({
            idToken,
            audience: WEB_CLIENT_IDS,
        });
        const payload = ticket.getPayload();
        if (!payload?.email_verified) {
            throw new BadRequestException("Fail to verify this account with google")
        }
        return payload
    }

    async loginWithGmail({ idToken }: SignupWithGmailDto, issuer: string): Promise<ILoginResponse> {
        const payload = await this.verifyGoogleAccount(idToken)
        const user = await this.userReporistory.findOne({
            filter: { email: payload.email as string, provider: ProviderEnum.GOOGLE }
        })
        if (!user) {
            throw new NotfoundException("Not register account or registered with another provider")
        }
        return await this.tokenService.createLoginCredentials({ user, issuer })
    }

    async signupWithGmail({ idToken }: SignupWithGmailDto, issuer: string): Promise<{ data: ILoginResponse, status: number }> {
        const payload = await this.verifyGoogleAccount(idToken)
        const checkUserExist = await this.userReporistory.findOne({
            filter: { email: payload.email as string }
        })
        if (checkUserExist) {
            if (checkUserExist.provider != ProviderEnum.GOOGLE) {
                throw new ConflictException("Account already exist with another provider")
            }
            return { data: await this.loginWithGmail({ idToken }, issuer), status: 200 }
        }

        const user = await this.userReporistory.createOne({
            data: {
                email: payload.email as string,
                username: payload.name as string,
                image: payload.picture as string,
                provider: ProviderEnum.GOOGLE,
                confirmEmail: new Date()
            }
        })
        return { data: await this.tokenService.createLoginCredentials({ user, issuer }), status: 201 }
    }

    async login({ email, password, FCM }: LoginDto, issuer: string): Promise<ILoginResponse> {
        const account = await this.userReporistory.findOne({
            filter: {
                email,
                provider: ProviderEnum.SYSTEM,
                confirmEmail: { $exists: true }
            }
        })
        if (!account) throw new NotfoundException("Invalid login data")


        const match = await compare(password, account.password)

        if (!match) throw new NotfoundException("Invalid login data")

        await this.notificationService.sendNotifications({
            tokens: await this.notificationService.getFCMs({ userId: account._id }),
            notification: {
                title: "login session",
                body: "new  login "
            }
        })
        if (FCM) {
            await this.notificationService.addFCM({
                userId: account._id,
                FCM
            })
        }

        return this.tokenService.createLoginCredentials({ user: account, issuer })

    }
}

export default new AuthenticationService();
