import crypto from 'node:crypto'
import { ENC_KEY, IV_LENTGH } from '../../config'

// aes-256 needs a 32-byte key. A 32-character key is used as is; any other
// length (for example a generated secret) is hashed down to 32 bytes.
const KEY = Buffer.byteLength(ENC_KEY ?? '') === 32 ? ENC_KEY : crypto.createHash('sha256').update(ENC_KEY ?? '').digest()

export const encrypt = async (plaintext: string) => {
    const iv = crypto.randomBytes(IV_LENTGH)
    const cipherIv = crypto.createCipheriv("aes-256-cbc", KEY, iv)
    let cipherText = cipherIv.update(plaintext, "utf-8", "hex")
    cipherText += cipherIv.final("hex")
    return `${iv.toString("hex")}::${cipherText}`


}

export const decrypt = async (cipherText: string) => {
    let [iv, encryptedData] = cipherText.split("::") as [string | Buffer, string]
    iv = Buffer.from(iv as string, "hex")

    const deCipherIv = crypto.createDecipheriv("aes-256-cbc", KEY, iv)
    let plaintext = deCipherIv.update(encryptedData, "hex", "utf-8")
    plaintext += deCipherIv.final("utf-8")
    return plaintext


}
