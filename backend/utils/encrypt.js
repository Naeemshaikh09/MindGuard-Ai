/**
 * Encryption Utility — AES-256-GCM
 * 
 * Used for encrypting sensitive data:
 * - Doctor bank account numbers
 * - Doctor IFSC codes
 * - Any other PII that requires encryption at rest
 * 
 * DPDP Act 2023 Compliance:
 * - AES-256-GCM provides authenticated encryption
 * - IV (Initialization Vector) is randomly generated for each encryption
 * - Authentication tag prevents tampering
 */

const crypto = require('crypto');
const logger = require('./logger');

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16; // 128 bits
const TAG_LENGTH = 16; // 128 bits
const SALT_LENGTH = 64; // 512 bits

/**
 * Get encryption key from environment
 * Key must be 32 bytes (64 hex characters) for AES-256
 */
function getEncryptionKey() {
  const key = process.env.ENCRYPTION_KEY;
  
  if (!key) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('ENCRYPTION_KEY is required in production');
    }
    logger.warn('⚠️  ENCRYPTION_KEY not set, using default (INSECURE for production)');
    // Default key for development only
    return Buffer.from('0'.repeat(64), 'hex');
  }
  
  if (key.length !== 64) {
    throw new Error('ENCRYPTION_KEY must be 64 hex characters (32 bytes)');
  }
  
  return Buffer.from(key, 'hex');
}

/**
 * Encrypt a string value
 * @param {string} plaintext - Value to encrypt
 * @returns {string} Encrypted value in format: iv:tag:ciphertext (all hex-encoded)
 */
function encrypt(plaintext) {
  if (!plaintext) return null;
  
  try {
    const key = getEncryptionKey();
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
    
    let ciphertext = cipher.update(plaintext, 'utf8', 'hex');
    ciphertext += cipher.final('hex');
    
    const tag = cipher.getAuthTag();
    
    // Format: iv:tag:ciphertext (all hex-encoded)
    return `${iv.toString('hex')}:${tag.toString('hex')}:${ciphertext}`;
  } catch (error) {
    logger.error('Encryption error:', error.message);
    throw new Error('Encryption failed');
  }
}

/**
 * Decrypt an encrypted string
 * @param {string} encrypted - Encrypted value in format: iv:tag:ciphertext
 * @returns {string} Decrypted plaintext
 */
function decrypt(encrypted) {
  if (!encrypted) return null;
  
  try {
    const key = getEncryptionKey();
    const parts = encrypted.split(':');
    
    if (parts.length !== 3) {
      throw new Error('Invalid encrypted format');
    }
    
    const iv = Buffer.from(parts[0], 'hex');
    const tag = Buffer.from(parts[1], 'hex');
    const ciphertext = parts[2];
    
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(tag);
    
    let plaintext = decipher.update(ciphertext, 'hex', 'utf8');
    plaintext += decipher.final('utf8');
    
    return plaintext;
  } catch (error) {
    logger.error('Decryption error:', error.message);
    throw new Error('Decryption failed');
  }
}

/**
 * Hash a value (one-way, for comparison only)
 * Used for: password hashing, token hashing
 * @param {string} value - Value to hash
 * @returns {string} SHA-256 hash (hex-encoded)
 */
function hash(value) {
  if (!value) return null;
  return crypto.createHash('sha256').update(value).digest('hex');
}

/**
 * Generate a random encryption key (for initial setup)
 * @returns {string} 64-character hex string (32 bytes)
 */
function generateEncryptionKey() {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Mask sensitive data for logging/display
 * @param {string} value - Value to mask
 * @param {number} visibleChars - Number of characters to show at start/end
 * @returns {string} Masked value
 */
function mask(value, visibleChars = 4) {
  if (!value || value.length <= visibleChars * 2) return '****';
  const start = value.slice(0, visibleChars);
  const end = value.slice(-visibleChars);
  const masked = '*'.repeat(Math.max(4, value.length - visibleChars * 2));
  return `${start}${masked}${end}`;
}

/**
 * Validate encryption key format
 * @returns {boolean} True if valid
 */
function validateEncryptionKey() {
  try {
    const key = process.env.ENCRYPTION_KEY;
    if (!key) return false;
    if (key.length !== 64) return false;
    // Try to parse as hex
    Buffer.from(key, 'hex');
    return true;
  } catch {
    return false;
  }
}

module.exports = {
  encrypt,
  decrypt,
  hash,
  mask,
  generateEncryptionKey,
  validateEncryptionKey,
};
