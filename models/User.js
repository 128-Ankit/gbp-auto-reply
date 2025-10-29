const mongoose = require('mongoose')
const crypto = require('crypto')

const ALGO = 'aes-256-gcm'
const ENC_KEY = process.env.ENCRYPTION_KEY // base64 32 bytes
if (!ENC_KEY) {
    console.warn('ENCRYPTION_KEY not set — refresh tokens will not be stored securely')
}

function encrypt(text) {
    if (!ENC_KEY) return null
    const iv = crypto.randomBytes(12)
    const key = Buffer.from(ENC_KEY, 'base64')
    const cipher = crypto.createCipheriv(ALGO, key, iv)
    const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()])
    const tag = cipher.getAuthTag()
    return Buffer.concat([iv, tag, encrypted]).toString('base64')
}

function decrypt(enc) {
    if (!ENC_KEY || !enc) return null
    const b = Buffer.from(enc, 'base64')
    const iv = b.slice(0, 12)
    const tag = b.slice(12, 28)
    const encrypted = b.slice(28)
    const key = Buffer.from(ENC_KEY, 'base64')
    const decipher = crypto.createDecipheriv(ALGO, key, iv)
    decipher.setAuthTag(tag)
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()])
    return decrypted.toString('utf8')
}

const UserSchema = new mongoose.Schema({
    googleId: { type: String, required: true, unique: true },
    email: { type: String },
    name: { type: String },
    picture: { type: String },
    refreshTokenEncrypted: { type: String },
    createdAt: { type: Date, default: Date.now }
})

UserSchema.methods.setRefreshToken = function (token) {
    this.refreshTokenEncrypted = encrypt(token)
}

UserSchema.methods.getRefreshToken = function () {
    return decrypt(this.refreshTokenEncrypted)
}

module.exports = mongoose.model('User', UserSchema)
