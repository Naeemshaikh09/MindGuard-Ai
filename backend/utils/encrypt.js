// AES-256-GCM encryption for sensitive fields (bank details, PAN, etc.)
// Key is derived from ENCRYPTION_KEY env var (32 bytes / 64 hex chars)
const crypto = require('crypto');

const ALGORITHM = 'aes-256-gcm';

function getKey() {
  const raw = process.env.ENCRYPTION_KEY || '';
  if (raw.length === 64) return Buffer.from(raw, 'hex');
  // Derive a 32-byte key from whatever string is provided
  return crypto.createHash('sha256').update(raw || 'mindguard_default_key_change_in_prod').digest();
}

function encrypt(plaintext) {
  if (!plaintext) return '';
  const key = getKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(String(plaintext), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  // Format: iv(hex):tag(hex):ciphertext(hex)
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

function decrypt(ciphertext) {
  if (!ciphertext || !ciphertext.includes(':')) return ciphertext; // not encrypted
  try {
    const key = getKey();
    const [ivHex, tagHex, dataHex] = ciphertext.split(':');
    const iv = Buffer.from(ivHex, 'hex');
    const tag = Buffer.from(tagHex, 'hex');
    const data = Buffer.from(dataHex, 'hex');
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(tag);
    return decipher.update(data) + decipher.final('utf8');
  } catch (err) {
    // Log decryption failures — helps diagnose key rotation or data corruption issues
    const logger = require('./logger');
    logger.error('decrypt() failed: ' + err.message);
    return ''; // return empty rather than crash — caller must handle empty string
  }
}

module.exports = { encrypt, decrypt };
