import {
    createCipheriv,
    createDecipheriv,
    randomBytes,
    scryptSync,
} from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const KEY_LENGTH = 32;
const SALT = 'intelligent-testplan-agent-v1';

function getDerivedKey(): Buffer {
    const secret =
        process.env.ENCRYPTION_KEY ?? 'default-dev-secret-change-this-in-production';
    return scryptSync(secret, SALT, KEY_LENGTH);
}

/**
 * Encrypts a plaintext string using AES-256-GCM.
 * Returns a colon-separated string: iv:authTag:ciphertext (all hex-encoded)
 */
export function encrypt(plaintext: string): string {
    const key = getDerivedKey();
    const iv = randomBytes(16);
    const cipher = createCipheriv(ALGORITHM, key, iv);
    const encrypted = Buffer.concat([
        cipher.update(plaintext, 'utf8'),
        cipher.final(),
    ]);
    const authTag = cipher.getAuthTag();
    return [
        iv.toString('hex'),
        authTag.toString('hex'),
        encrypted.toString('hex'),
    ].join(':');
}

/**
 * Decrypts a previously encrypted string (format: iv:authTag:ciphertext).
 * Returns the original plaintext string.
 */
export function decrypt(stored: string): string {
    const parts = stored.split(':');
    if (parts.length !== 3) {
        throw new Error('DECRYPTION_INVALID_FORMAT');
    }
    const [ivHex, authTagHex, encryptedHex] = parts;
    const key = getDerivedKey();
    const decipher = createDecipheriv(
        ALGORITHM,
        key,
        Buffer.from(ivHex, 'hex')
    );
    decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));
    const decrypted = Buffer.concat([
        decipher.update(Buffer.from(encryptedHex, 'hex')),
        decipher.final(),
    ]);
    return decrypted.toString('utf8');
}

/** Returns a masked version for display (never expose raw key to frontend) */
export function maskSecret(value: string): string {
    if (!value || value.length < 8) return '••••••••';
    return value.slice(0, 4) + '••••••••••••' + value.slice(-4);
}
