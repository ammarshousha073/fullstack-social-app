import { App, cert, initializeApp } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cacheService, CacheService } from "./cache.service";
import { UserIdType } from "./token.service";


export class NotificationService {
    private client?: App
    private cacheService: CacheService
    constructor() {
        this.cacheService = cacheService
        // The service account file is optional: without it push notifications are skipped.
        const path = process.env.FIREBASE_SERVICE_ACCOUNT_PATH ?? resolve("./src/config/firebase-adminsdk.json")
        if (!existsSync(path)) {
            console.log("Firebase service account not found, push notifications are disabled")
            return
        }
        const serviceAccount = JSON.parse(readFileSync(path, "utf8"))
        this.client = initializeApp({
            credential: cert(serviceAccount)
        })
    }


    key({ userId }: { userId: UserIdType }) {
        return `user:FCM:${userId.toString()}`;
    }
    async addFCM({ userId, FCM }: { userId: UserIdType, FCM: string }) {
        return await this.cacheService.sAdd({ key: this.key({ userId }), value: FCM });
    }

    async removeFCM({ userId, FCM }: { userId: UserIdType, FCM: string }) {
        return await this.cacheService.sRem({ key: this.key({ userId }), value: FCM });
    }

    async getFCMs({ userId }: { userId: UserIdType }) {
        return await this.cacheService.sMembers(this.key({ userId }));
    }

    async hasFCMs({ userId }: { userId: UserIdType }) {
        return await this.cacheService.sCard(this.key({ userId }));
    }

    async removeFCMUser({ userId }: { userId: UserIdType }) {
        return await this.cacheService.del({ key: this.key({ userId }) });
    }


    async sendNotification({
        token,
        notification
    }: {
        token: string,
        notification: { title: string, body: string, imageUrl?: string }
    }) {
        if (!this.client) return

        return await getMessaging(this.client).send({
            token,
            notification
        })
    }


    async sendNotifications({
        tokens,
        notification
    }: {
        tokens: string[],
        notification: { title: string, body: string, imageUrl?: string }
    }) {
        return await Promise.allSettled(tokens.map(token => this.sendNotification({ token, notification })))
    }


}

export const notificationService = new NotificationService()
