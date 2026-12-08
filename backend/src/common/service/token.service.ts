import jwt, { JwtPayload, Secret, SignOptions } from 'jsonwebtoken'
import { randomUUID } from 'node:crypto'
import { Types } from 'mongoose'
import {
    ACCESS_ADMIN_TOKEN_SIGNATURE,
    ACCESS_TOKEN_EXPIRES_IN,
    ACCESS_USER_TOKEN_SIGNATURE,
    REFRESH_ADMIN_TOKEN_SIGNATURE,
    REFRESH_TOKEN_EXPIRES_IN,
    REFRESH_USER_TOKEN_SIGNATURE
} from '../../config'
import { ROLE_ENUM, TokenTypeEnum } from '../enum'
import { BadRequestException, NotfoundException, UnauthorizedException } from '../exception'
import { UserRepository } from '../repository'
import { HUser } from '../../DB/model/user.model'
import { cacheService, CacheService } from './cache.service'
import { compare } from '../security'

export type UserIdType = Types.ObjectId | string
export type JwtPayloadType = JwtPayload & { sub: string, jti: string, iat: number }

export class TokenService {
    private userRepository: UserRepository
    private cacheService: CacheService
    constructor() {
        this.userRepository = new UserRepository()
        this.cacheService = cacheService
    }

    userBaseKey({ userId }: { userId: UserIdType }): string {
        return `User::${userId}`
    }

    userBaseRevokeTokenKey({ userId }: { userId: UserIdType }): string {
        return `${this.userBaseKey({ userId })}::RevokeToken`
    }

    userRevokeTokenKey({ userId, jti }: { userId: UserIdType, jti: string }): string {
        return `${this.userBaseRevokeTokenKey({ userId })}::${jti}`
    }


    async createToken({
        payload = {},
        options = {},
        secret = ACCESS_USER_TOKEN_SIGNATURE
    }: {
        payload?: string | Buffer | object,
        secret?: Secret,
        options?: SignOptions,
    }): Promise<string> {

        return jwt.sign(payload, secret, options)
    }

    async verifyToken({
        token,
        secret = ACCESS_USER_TOKEN_SIGNATURE
    }: {
        token: string,
        secret?: Secret,
    }): Promise<JwtPayloadType> {

        return jwt.verify(token, secret) as JwtPayloadType
    }
    getTokenSignatures({
        role = ROLE_ENUM.USER
    }: {
        role?: ROLE_ENUM
    }) {
        let signatures: { accessSignature: string, refreshSignature: string };
        switch (role) {
            case ROLE_ENUM.ADMIN:
                signatures = { accessSignature: ACCESS_ADMIN_TOKEN_SIGNATURE, refreshSignature: REFRESH_ADMIN_TOKEN_SIGNATURE }
                break;

            default:
                signatures = { accessSignature: ACCESS_USER_TOKEN_SIGNATURE, refreshSignature: REFRESH_USER_TOKEN_SIGNATURE }

                break;
        }

        return signatures
    }

    async getSignature({
        tokenType = TokenTypeEnum.ACCESS,
        role = ROLE_ENUM.USER
    }: {
        tokenType?: TokenTypeEnum,
        role?: ROLE_ENUM
    }): Promise<string> {
        const { accessSignature, refreshSignature } = this.getTokenSignatures({ role })
        let signature: string;
        switch (tokenType) {
            case TokenTypeEnum.REFRESH:
                signature = refreshSignature
                break;

            default:
                signature = accessSignature
                break;
        }
        return signature
    }

    async decodeToken({
        authorization,
        tokenType = TokenTypeEnum.ACCESS
    }: {
        authorization: string,
        tokenType?: TokenTypeEnum
    }): Promise<{ user: HUser, payload: JwtPayloadType }> {
        const decoded = jwt.decode(authorization) as JwtPayload

        if (!decoded?.aud?.length) {
            throw new BadRequestException("Fail to decode this token aud is required")
        }

        const payload = await this.verifyToken({
            token: authorization,
            secret: await this.getSignature({ tokenType, role: Number((decoded.aud as string[])[0]) as ROLE_ENUM })
        })
        if (!payload?.sub) {
            throw new BadRequestException("Missing token payload")
        }

        if (await this.cacheService.exist({ key: this.userRevokeTokenKey({ userId: payload.sub, jti: payload.jti }) })) {
            throw new UnauthorizedException("Expired login credentials")

        }
        const user = await this.userRepository.findById({
            id: new Types.ObjectId(payload.sub),
        })
        if (!user) {
            throw new NotfoundException("Not register account")
        }

        if (user.changeCredentialsTime && user.changeCredentialsTime?.getTime() >= payload.iat * 1000) {
            throw new UnauthorizedException("Expired login credentials")
        }

        return { user, payload }
    }


    async createLoginCredentials({ user, issuer }: { user: HUser, issuer: string }): Promise<{ access_token: string, refresh_token: string }> {
        const { accessSignature, refreshSignature } = this.getTokenSignatures({ role: user.role })
        const jwtid = randomUUID()
        const access_token = await this.createToken({
            payload: {},
            secret: accessSignature,
            options: {
                subject: user.id,
                issuer,
                audience: [`${user.role}`],
                expiresIn: ACCESS_TOKEN_EXPIRES_IN,
                jwtid
            }
        })
        const refresh_token = await this.createToken({
            payload: {},
            secret: refreshSignature,
            options: {
                subject: user.id,
                issuer,
                audience: [`${user.role}`],
                expiresIn: REFRESH_TOKEN_EXPIRES_IN,
                jwtid
            }
        })
        return { access_token, refresh_token }

    }

    async createRevokeToken({ payload }: { payload: JwtPayloadType }) {
        const consumedTime = (Math.ceil(Date.now() / 1000) - payload.iat)
        const refreshExpiresIn = payload.iat + REFRESH_TOKEN_EXPIRES_IN
        const ttl = refreshExpiresIn - consumedTime
        await this.cacheService.set({ key: this.userRevokeTokenKey({ userId: payload.sub, jti: payload.jti }), value: payload.jti, ttl })
        return;
    }

    async basicAuth({ email, password }: { email: string, password: string }) {
        const account = await this.userRepository.findOne({ filter: { email } })
        if (!account) throw new NotfoundException("Invalid login credentials")


        const match = await compare(password, account.password)


        if (!match) throw new NotfoundException("Invalid login credentials")

        return account
    }

}

export const tokenService = new TokenService()
