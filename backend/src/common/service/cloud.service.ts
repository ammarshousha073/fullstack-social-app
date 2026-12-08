import { CompleteMultipartUploadCommandOutput, DeleteObjectCommand, DeleteObjectCommandOutput, DeleteObjectsCommand, DeleteObjectsCommandOutput, GetObjectCommand, GetObjectCommandOutput, ListObjectsV2Command, ListObjectsV2CommandOutput, ObjectCannedACL, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { APPLICATION_NAME, AWS_ACCESS_KEY_ID, AWS_ACCESS_SECRET_KEY, AWS_BUCKET_NAME, AWS_REGION, AWS_S3_EXPIRES_IN } from "../../config";
import { randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import { Upload } from "@aws-sdk/lib-storage";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { BadRequestException } from "../exception";
import { StorageApproachEnum, UploadApproachEnum } from "../enum";
import { IFile } from "../types/multer.types";


export class CloudService {

    private client: S3Client
    constructor() {
        this.client = new S3Client({
            region: AWS_REGION,
            credentials: {
                accessKeyId: AWS_ACCESS_KEY_ID,
                secretAccessKey: AWS_ACCESS_SECRET_KEY
            }
        })
    }

    async uploadAsset({
        storageApproach = StorageApproachEnum.MEMORY,
        Bucket = AWS_BUCKET_NAME,
        ACL = ObjectCannedACL.private,
        path = "general",
        file,
        ContentType
    }: {
        storageApproach?: StorageApproachEnum,
        Bucket?: string,
        ACL?: ObjectCannedACL,
        path?: string,
        file: IFile,
        ContentType?: string | undefined
    }): Promise<string> {

        const command = new PutObjectCommand({
            Bucket,
            ACL,
            Key: `${APPLICATION_NAME}/${path}/${randomUUID()}__${file.originalname}`,
            Body: storageApproach === StorageApproachEnum.MEMORY ? file.buffer : createReadStream(file.path),
            ContentType: file.mimetype || ContentType
        })

        if (!command.input.Key) {
            throw new BadRequestException("Fail to upload this asset")
        }
        await this.client.send(command)
        return command.input.Key
    }

    async uploadLargeAsset({
        storageApproach = StorageApproachEnum.DISK,
        Bucket = AWS_BUCKET_NAME,
        ACL = ObjectCannedACL.private,
        path = "general",
        file,
        ContentType,
        partSize = 5
    }: {
        storageApproach?: StorageApproachEnum,
        Bucket?: string,
        ACL?: ObjectCannedACL,
        path?: string,
        file: IFile,
        ContentType?: string | undefined,
        partSize?: number | undefined
    }): Promise<CompleteMultipartUploadCommandOutput> {

        const uploadFile = new Upload({
            client: this.client,
            params: {
                Bucket,
                ACL,
                Key: `${APPLICATION_NAME}/${path}/${randomUUID()}__${file.originalname}`,
                Body: storageApproach === StorageApproachEnum.MEMORY ? file.buffer : createReadStream(file.path),
                ContentType: file.mimetype || ContentType
            },
            partSize: partSize * 1024 * 1024
        })

        uploadFile.on("httpUploadProgress", (progress) => {
            console.log(`Upload file is ${((progress.loaded as number) / (progress.total as number)) * 100} % `);
        })
        return await uploadFile.done()
    }

    async uploadAssets({
        storageApproach = StorageApproachEnum.MEMORY,
        uploadApproach = UploadApproachEnum.SMALL,
        Bucket = AWS_BUCKET_NAME,
        ACL = ObjectCannedACL.private,
        path = "general",
        files,
        ContentType,
        partSize
    }: {
        storageApproach?: StorageApproachEnum,
        uploadApproach?: UploadApproachEnum,
        Bucket?: string,
        ACL?: ObjectCannedACL,
        path?: string,
        files: IFile[],
        ContentType?: string | undefined,
        partSize?: number
    }): Promise<string[]> {
        let urls: string[] = []
        if (uploadApproach === UploadApproachEnum.SMALL) {
            urls = await Promise.all(
                files.map((file) => {
                    return this.uploadAsset({ Bucket, path, ACL, ContentType, storageApproach, file })
                })
            )
        } else {
            const data = await Promise.all(
                files.map((file) => {
                    return this.uploadLargeAsset({ Bucket, path, ACL, ContentType, storageApproach, file, partSize })
                })
            )
            urls = data.map(ele => ele.Key as string)
        }
        return urls
    }

    async createPreSignedUploadAssetLink({
        Bucket = AWS_BUCKET_NAME,
        path = "general",
        Originalname,
        ContentType,
        expiresIn = AWS_S3_EXPIRES_IN
    }: {
        Bucket?: string,
        path?: string,
        Originalname: string,
        ContentType: string,
        expiresIn?: number
    }): Promise<{ Key: string, url: string }> {

        const command = new PutObjectCommand({
            Bucket,
            Key: `${APPLICATION_NAME}/${path}/${randomUUID()}__${Originalname}`,
            ContentType
        })

        if (!command.input.Key) {
            throw new BadRequestException("Fail to upload this asset")
        }
        const url = await getSignedUrl(this.client, command, { expiresIn })
        return { url, Key: command.input.Key }
    }

    async createPreSignedFetchAssetLink({
        Bucket = AWS_BUCKET_NAME,
        Key,
        expiresIn = AWS_S3_EXPIRES_IN,
        download = 'false',
        filename
    }: {
        Bucket?: string,
        Key: string,
        expiresIn?: number,
        download?: 'true' | 'false',
        filename?: string
    }): Promise<string> {
        const command = new GetObjectCommand({
            Bucket,
            Key,
            ResponseContentDisposition: download === 'true' ? `attachment; filename="${filename || Key.split("/").pop()}"` : undefined,
        })

        return await getSignedUrl(this.client, command, { expiresIn })
    }

    async getAsset({
        Bucket = AWS_BUCKET_NAME,
        Key
    }: {
        Bucket?: string,
        Key: string
    }): Promise<GetObjectCommandOutput> {
        const command = new GetObjectCommand({
            Bucket,
            Key
        })
        return await this.client.send(command)
    }

    async deleteAsset({
        Bucket = AWS_BUCKET_NAME,
        Key
    }: {
        Bucket?: string,
        Key: string
    }): Promise<DeleteObjectCommandOutput> {
        const command = new DeleteObjectCommand({
            Bucket,
            Key
        })
        return await this.client.send(command)
    }

    async deleteAssets({
        Bucket = AWS_BUCKET_NAME,
        Keys,
        Quiet = false
    }: {
        Bucket?: string,
        Keys: string[],
        Quiet?: boolean
    }): Promise<DeleteObjectsCommandOutput> {
        const command = new DeleteObjectsCommand({
            Bucket,
            Delete: {
                Objects: Keys.map(Key => { return { Key } }),
                Quiet
            }
        })
        return await this.client.send(command)
    }

    async listFolderDir({
        Bucket = AWS_BUCKET_NAME,
        prefix
    }: {
        Bucket?: string,
        prefix: string
    }): Promise<ListObjectsV2CommandOutput> {
        const command = new ListObjectsV2Command({
            Bucket,
            Prefix: `${APPLICATION_NAME}/${prefix}`
        })
        return await this.client.send(command)
    }

    async deleteFolderByPrefix({
        Bucket = AWS_BUCKET_NAME,
        prefix
    }: {
        Bucket?: string,
        prefix: string
    }): Promise<DeleteObjectsCommandOutput> {
        const result = await this.listFolderDir({ Bucket, prefix });
        const Keys = result.Contents?.map(ele => ele.Key as string) as string[]
        return await this.deleteAssets({ Bucket, Keys })
    }
}

export const cloudService = new CloudService()
