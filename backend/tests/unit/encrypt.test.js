/**
 * Unit Tests — Encryption Utility
 * 
 * Tests AES-256-GCM encryption/decryption for sensitive data.
 * Critical for DPDP Act 2023 compliance.
 */

const { encrypt, decrypt, hash, mask, generateEncryptionKey, validateEncryptionKey } = require('../../utils/encrypt');

describe('AES-256-GCM Encryption', () => {
  beforeAll(() => {
    // Set test encryption key
    process.env.ENCRYPTION_KEY = generateEncryptionKey();
  });

  describe('Encryption', () => {
    test('should encrypt plaintext successfully', () => {
      const plaintext = '1234567890123456';
      const encrypted = encrypt(plaintext);
      
      expect(encrypted).toBeTruthy();
      expect(encrypted).not.toBe(plaintext);
      expect(encrypted.split(':').length).toBe(3); // iv:tag:ciphertext
    });

    test('should produce different ciphertext for same plaintext (random IV)', () => {
      const plaintext = '1234567890123456';
      const encrypted1 = encrypt(plaintext);
      const encrypted2 = encrypt(plaintext);
      
      expect(encrypted1).not.toBe(encrypted2); // Different IVs
    });

    test('should handle empty string', () => {
      const encrypted = encrypt('');
      expect(encrypted).toBeTruthy();
    });

    test('should handle null input', () => {
      const encrypted = encrypt(null);
      expect(encrypted).toBeNull();
    });

    test('should handle special characters', () => {
      const plaintext = '!@#$%^&*()_+-=[]{}|;:,.<>?';
      const encrypted = encrypt(plaintext);
      const decrypted = decrypt(encrypted);
      expect(decrypted).toBe(plaintext);
    });

    test('should handle Unicode characters', () => {
      const plaintext = '你好世界 🌍 مرحبا';
      const encrypted = encrypt(plaintext);
      const decrypted = decrypt(encrypted);
      expect(decrypted).toBe(plaintext);
    });
  });

  describe('Decryption', () => {
    test('should decrypt ciphertext successfully', () => {
      const plaintext = '1234567890123456';
      const encrypted = encrypt(plaintext);
      const decrypted = decrypt(encrypted);
      
      expect(decrypted).toBe(plaintext);
    });

    test('should handle null input', () => {
      const decrypted = decrypt(null);
      expect(decrypted).toBeNull();
    });

    test('should throw error for invalid format', () => {
      expect(() => decrypt('invalid')).toThrow();
    });

    test('should throw error for tampered ciphertext', () => {
      const plaintext = '1234567890123456';
      const encrypted = encrypt(plaintext);
      const tampered = encrypted.replace(/.$/, 'X'); // Change last character
      
      expect(() => decrypt(tampered)).toThrow();
    });

    test('should throw error for wrong key', () => {
      const plaintext = '1234567890123456';
      const encrypted = encrypt(plaintext);
      
      // Change encryption key
      process.env.ENCRYPTION_KEY = generateEncryptionKey();
      
      expect(() => decrypt(encrypted)).toThrow();
    });
  });

  describe('Round-trip Encryption', () => {
    test('should encrypt and decrypt bank account number', () => {
      const accountNumber = '1234567890123456';
      const encrypted = encrypt(accountNumber);
      const decrypted = decrypt(encrypted);
      
      expect(decrypted).toBe(accountNumber);
    });

    test('should encrypt and decrypt IFSC code', () => {
      const ifscCode = 'SBIN0001234';
      const encrypted = encrypt(ifscCode);
      const decrypted = decrypt(encrypted);
      
      expect(decrypted).toBe(ifscCode);
    });

    test('should encrypt and decrypt PAN number', () => {
      const panNumber = 'ABCDE1234F';
      const encrypted = encrypt(panNumber);
      const decrypted = decrypt(encrypted);
      
      expect(decrypted).toBe(panNumber);
    });

    test('should handle very long strings', () => {
      const longString = 'A'.repeat(10000);
      const encrypted = encrypt(longString);
      const decrypted = decrypt(encrypted);
      
      expect(decrypted).toBe(longString);
    });
  });
});

describe('SHA-256 Hashing', () => {
  test('should hash value successfully', () => {
    const value = 'test123';
    const hashed = hash(value);
    
    expect(hashed).toBeTruthy();
    expect(hashed.length).toBe(64); // SHA-256 produces 64 hex characters
  });

  test('should produce same hash for same input', () => {
    const value = 'test123';
    const hash1 = hash(value);
    const hash2 = hash(value);
    
    expect(hash1).toBe(hash2);
  });

  test('should produce different hash for different input', () => {
    const hash1 = hash('test123');
    const hash2 = hash('test124');
    
    expect(hash1).not.toBe(hash2);
  });

  test('should handle null input', () => {
    const hashed = hash(null);
    expect(hashed).toBeNull();
  });

  test('should be one-way (cannot reverse)', () => {
    const value = 'test123';
    const hashed = hash(value);
    
    // There should be no decrypt function for hashes
    expect(hashed).not.toBe(value);
    expect(hashed.length).toBeGreaterThan(value.length);
  });
});

describe('PII Masking', () => {
  test('should mask value showing first and last characters', () => {
    const value = '1234567890';
    const masked = mask(value, 2);
    
    expect(masked).toBe('12******90');
  });

  test('should mask bank account number', () => {
    const accountNumber = '1234567890123456';
    const masked = mask(accountNumber, 4);
    
    expect(masked).toBe('1234********3456');
  });

  test('should handle short values', () => {
    const value = '123';
    const masked = mask(value, 4);
    
    expect(masked).toBe('****'); // Too short to show characters
  });

  test('should handle null input', () => {
    const masked = mask(null);
    expect(masked).toBe('****');
  });

  test('should handle empty string', () => {
    const masked = mask('');
    expect(masked).toBe('****');
  });
});

describe('Key Generation', () => {
  test('should generate valid encryption key', () => {
    const key = generateEncryptionKey();
    
    expect(key).toBeTruthy();
    expect(key.length).toBe(64); // 32 bytes = 64 hex characters
    expect(/^[0-9a-f]{64}$/.test(key)).toBe(true); // Valid hex
  });

  test('should generate different keys each time', () => {
    const key1 = generateEncryptionKey();
    const key2 = generateEncryptionKey();
    
    expect(key1).not.toBe(key2);
  });
});

describe('Key Validation', () => {
  test('should validate correct key format', () => {
    process.env.ENCRYPTION_KEY = generateEncryptionKey();
    expect(validateEncryptionKey()).toBe(true);
  });

  test('should reject missing key', () => {
    delete process.env.ENCRYPTION_KEY;
    expect(validateEncryptionKey()).toBe(false);
  });

  test('should reject short key', () => {
    process.env.ENCRYPTION_KEY = '1234567890';
    expect(validateEncryptionKey()).toBe(false);
  });

  test('should reject long key', () => {
    process.env.ENCRYPTION_KEY = '1'.repeat(128);
    expect(validateEncryptionKey()).toBe(false);
  });

  test('should reject non-hex key', () => {
    process.env.ENCRYPTION_KEY = 'G'.repeat(64);
    expect(validateEncryptionKey()).toBe(false);
  });
});

describe('Performance', () => {
  test('should encrypt 1000 values in reasonable time', () => {
    const start = Date.now();
    for (let i = 0; i < 1000; i++) {
      encrypt(`test${i}`);
    }
    const duration = Date.now() - start;
    expect(duration).toBeLessThan(1000); // <1s for 1000 encryptions
  });

  test('should decrypt 1000 values in reasonable time', () => {
    const encrypted = Array.from({ length: 1000 }, (_, i) => encrypt(`test${i}`));
    
    const start = Date.now();
    encrypted.forEach(decrypt);
    const duration = Date.now() - start;
    expect(duration).toBeLessThan(1000); // <1s for 1000 decryptions
  });
});
