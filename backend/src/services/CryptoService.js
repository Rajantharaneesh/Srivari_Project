const crypto = require('crypto');
const bcrypt = require('bcrypt');

const ALGORITHM = 'aes-256-gcm';

class CryptoService {

    /**
     * Validates DB2 password strength
     * Rules: Min 12 chars, Uppercase, Lowercase, Digit, Special Char
     * @param {string} password 
     * @returns {boolean}
     */
    static validatePasswordStrength(password) {
        const minLength = 12;
        const hasUpperCase = /[A-Z]/.test(password);
        const hasLowerCase = /[a-z]/.test(password);
        const hasNumbers = /\d/.test(password);
        const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);

        return password.length >= minLength && hasUpperCase && hasLowerCase && hasNumbers && hasSpecialChar;
    }

    /**
     * Hashes a password using bcrypt
     * @param {string} password 
     * @returns {Promise<string>} hash
     */
    static async hashPassword(password) {
        const saltRounds = 12;
        return await bcrypt.hash(password, saltRounds);
    }

    /**
     * Verifies a password against a hash
     * @param {string} password 
     * @param {string} hash 
     * @returns {Promise<boolean>}
     */
    static async verifyPassword(password, hash) {
        return await bcrypt.compare(password, hash);
    }

    static #memoryKeys = new Map();

    /**
     * Initializes a master key in memory (Simulating Hardware Security Module or Secure Boot)
     * @param {number} version 
     * @param {Buffer} keyBuffer 
     */
    static initializeKey(version, keyBuffer) {
        if (keyBuffer.length !== 32) {
            throw new Error('Key must be 32 bytes');
        }
        this.#memoryKeys.set(version, keyBuffer);
        console.log(`🔐 Master Key v${version} loaded into secure memory.`);
    }

    static #getKey(version) {
        // Priority 1: In-Memory Key (Production/Secure Mode)
        if (this.#memoryKeys.has(version)) {
            return this.#memoryKeys.get(version);
        }

        // Priority 2: Environment Variable (Dev/Legacy Mode) -> Should be disabled in strict production
        // We keep it for now to not break existing tests until we switch startup method
        const envKey = process.env[`KEY_V${version}`] || (version === 1 ? process.env.KEY_V1 : null);
        if (envKey) {
            return Buffer.from(envKey, 'hex');
        }

        throw new Error(`CRITICAL: Key version ${version} not found in memory or environment.`);
    }

    /**
     * Encrypts a secret using AES-256-GCM
     * Non-deterministic: Generates a new IV every time.
     * @param {string} text 
     * @returns {object} { encryptedValue, iv, authTag, keyVersion }
     */
    static encrypt(text) {
        const keyVersion = parseInt(process.env.CURRENT_KEY_VERSION || '1');
        const masterKey = this.#getKey(keyVersion);

        const iv = crypto.randomBytes(16);
        const cipher = crypto.createCipheriv(ALGORITHM, masterKey, iv);

        let encrypted = cipher.update(text, 'utf8', 'hex');
        encrypted += cipher.final('hex');
        const authTag = cipher.getAuthTag().toString('hex');

        return {
            encryptedValue: encrypted,
            iv: iv.toString('hex'),
            authTag: authTag,
            keyVersion: keyVersion
        };
    }

    /**
     * Decrypts a secret
     * @param {string} encryptedValue (hex)
     * @param {string} ivHex (hex)
     * @param {string} authTagHex (hex)
     * @param {number} keyVersion
     * @returns {string} plaintext
     */
    static decrypt(encryptedValue, ivHex, authTagHex, keyVersion) {
        const version = keyVersion || 1;
        const masterKey = this.#getKey(version);

        const iv = Buffer.from(ivHex, 'hex');
        const authTag = Buffer.from(authTagHex, 'hex');

        const decipher = crypto.createDecipheriv(ALGORITHM, masterKey, iv);
        decipher.setAuthTag(authTag);

        let decrypted = decipher.update(encryptedValue, 'hex', 'utf8');
        decrypted += decipher.final('utf8');

        return decrypted;
    }
}

module.exports = CryptoService;
