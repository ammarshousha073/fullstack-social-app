import multer from 'multer'
import { randomUUID } from 'node:crypto'
import { tmpdir } from 'node:os'
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileTypeFromBuffer } from 'file-type'
import { BadRequestException } from '../../exception'
import { Request } from 'express'
import { StorageApproachEnum } from '../../enum'
export const fileValidation = {
    image: ['image/jpeg', 'image/png', 'image/gif'],
    files: ['application/pdf', 'application/json'],
}

export const localFileUpload = ({ maxFileSize = 5, storageApproach = StorageApproachEnum.MEMORY }: { maxFileSize?: number, storageApproach?: StorageApproachEnum }) => {
    const storage = storageApproach == StorageApproachEnum.MEMORY ? multer.memoryStorage() : multer.diskStorage({
        destination(req, file, callback) {
            callback(null, tmpdir())
        },
        filename(req, file, callback) {
            callback(null, `${randomUUID()}${file.originalname}`)
        },
    })
    return multer({ storage, limits: { fileSize: maxFileSize * 1024 * 1024 } })
}

export const processFile = async ({ customPath = "general", file, validation }: { customPath?: string, file: Express.Multer.File, validation: string[] }) => {

    if (file.path) {
        file.buffer = await readFile(file.path)
    }

    const result = await fileTypeFromBuffer(file.buffer);
    if (!result || !validation.includes(result.mime)) {
        if (file.path) await unlink(file.path)
        throw new BadRequestException("invalid file format")
    }
    await mkdir(resolve(`./assets/${customPath}`), { recursive: true })
    const uniqueFileName = `assets/${customPath}/${randomUUID()}.${result.ext}`
    await writeFile(resolve(`./${uniqueFileName}`), file.buffer)
    if (file.path) await unlink(file.path)
    file.path = uniqueFileName


    return file

}

export const processFiles = async ({ customPath = "general", files, validation }: { customPath?: string, files: Express.Multer.File[], validation: string[] }) => {
    const assets = []
    for (const file of files) {
        assets.push(await processFile({ file, validation, customPath }))
    }
    return assets
}

export const processMulterUpload = async ({ req, customPath = "general", isRequired = true, validation = [] }: { req: Request, customPath?: string, isRequired?: boolean, validation: string[] }) => {

    if (req.file) {
        req.file = await processFile({ file: req.file, validation, customPath })
    } else if (Array.isArray(req.files) && req.files?.length) {
        req.files = await processFiles({ files: req.files, validation, customPath })
    } else if (Object.keys(req.files ?? {}).length) {
        const fields = req.files as Record<string, Express.Multer.File[]>
        for (const key of Object.keys(fields)) {
            fields[key] = await processFiles({ files: fields[key] as Express.Multer.File[], validation, customPath })
        }
    } else if (isRequired) {
        throw new BadRequestException("file is required")
    }
}
