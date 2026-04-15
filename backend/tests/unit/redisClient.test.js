/**
 * Unit tests for Redis client utility
 * 
 * These tests verify:
 * - Redis connection initialization
 * - OTP storage and retrieval
 * - Refresh token management
 * - Doctor lockout tracking
 * - Generic caching functions
 * 
 * NOTE: These tests require a running Redis instance.
 * Set REDIS_URL in your .env file or skip these tests in CI without Redis.
 */

const {
  initRedis,
  isRedisConnected,
  closeRedis,
  storeOTP,
  getOTP,
  deleteOTP,
  storeRefreshToken,
  verifyRefreshToken,
  deleteRefreshToken,
  incrementLoginAttempts,
  getLoginAttempts,
  resetLoginAttempts,
  setDoctorLockout,
  isDoctorLockedOut,
  cacheSet,
  cacheGet,
  cacheDel,
} = require('../../utils/redisClient');

describe('Redis Client', () => {
  beforeAll(async () => {
    // Initialize Redis connection
    initRedis();
    // Wait a moment for connection
    await new Promise(resolve => setTimeout(resolve, 1000));
  });

  afterAll(async () => {
    // Clean up and close connection
    await closeRedis();
  });

  describe('Connection', () => {
    test('should initialize Redis connection', () => {
      const connected = isRedisConnected();
      if (process.env.REDIS_URL) {
        expect(connected).toBe(true);
      } else {
        // If no REDIS_URL, connection should be null (graceful degradation)
        expect(connected).toBe(false);
      }
    });
  });

  // Only run these tests if Redis is connected
  if (process.env.REDIS_URL) {
    describe('OTP Functions', () => {
      const testPhone = '+919876543210';
      const testOTP = '123456';

      test('should store OTP with TTL', async () => {
        const result = await storeOTP(testPhone, testOTP, 60);
        expect(result).toBe(true);
      });

      test('should retrieve stored OTP', async () => {
        await storeOTP(testPhone, testOTP, 60);
        const retrieved = await getOTP(testPhone);
        expect(retrieved).toBe(testOTP);
      });

      test('should delete OTP', async () => {
        await storeOTP(testPhone, testOTP, 60);
        const deleted = await deleteOTP(testPhone);
        expect(deleted).toBe(true);
        const retrieved = await getOTP(testPhone);
        expect(retrieved).toBeNull();
      });

      test('should return null for non-existent OTP', async () => {
        const retrieved = await getOTP('+919999999999');
        expect(retrieved).toBeNull();
      });
    });

    describe('Refresh Token Functions', () => {
      const testUserId = 'user123';
      const testTokenHash = 'abc123def456';

      test('should store refresh token hash', async () => {
        const result = await storeRefreshToken(testUserId, testTokenHash, 3600);
        expect(result).toBe(true);
      });

      test('should verify correct refresh token hash', async () => {
        await storeRefreshToken(testUserId, testTokenHash, 3600);
        const verified = await verifyRefreshToken(testUserId, testTokenHash);
        expect(verified).toBe(true);
      });

      test('should reject incorrect refresh token hash', async () => {
        await storeRefreshToken(testUserId, testTokenHash, 3600);
        const verified = await verifyRefreshToken(testUserId, 'wrong_hash');
        expect(verified).toBe(false);
      });

      test('should delete refresh token', async () => {
        await storeRefreshToken(testUserId, testTokenHash, 3600);
        const deleted = await deleteRefreshToken(testUserId);
        expect(deleted).toBe(true);
        const verified = await verifyRefreshToken(testUserId, testTokenHash);
        expect(verified).toBe(false);
      });
    });

    describe('Doctor Lockout Functions', () => {
      const testDoctorId = 'doctor123';

      beforeEach(async () => {
        // Reset attempts before each test
        await resetLoginAttempts(testDoctorId);
      });

      test('should increment login attempts', async () => {
        const attempts1 = await incrementLoginAttempts(testDoctorId);
        expect(attempts1).toBe(1);
        const attempts2 = await incrementLoginAttempts(testDoctorId);
        expect(attempts2).toBe(2);
      });

      test('should get login attempt count', async () => {
        await incrementLoginAttempts(testDoctorId);
        await incrementLoginAttempts(testDoctorId);
        const attempts = await getLoginAttempts(testDoctorId);
        expect(attempts).toBe(2);
      });

      test('should reset login attempts', async () => {
        await incrementLoginAttempts(testDoctorId);
        await incrementLoginAttempts(testDoctorId);
        const reset = await resetLoginAttempts(testDoctorId);
        expect(reset).toBe(true);
        const attempts = await getLoginAttempts(testDoctorId);
        expect(attempts).toBe(0);
      });

      test('should set doctor lockout', async () => {
        const locked = await setDoctorLockout(testDoctorId, 60);
        expect(locked).toBe(true);
        const isLocked = await isDoctorLockedOut(testDoctorId);
        expect(isLocked).toBe(true);
      });

      test('should check if doctor is not locked out', async () => {
        const isLocked = await isDoctorLockedOut('doctor_not_locked');
        expect(isLocked).toBe(false);
      });
    });

    describe('Generic Cache Functions', () => {
      const testKey = 'test:cache:key';
      const testValue = { name: 'Test', count: 42, active: true };

      test('should cache data with TTL', async () => {
        const result = await cacheSet(testKey, testValue, 60);
        expect(result).toBe(true);
      });

      test('should retrieve cached data', async () => {
        await cacheSet(testKey, testValue, 60);
        const retrieved = await cacheGet(testKey);
        expect(retrieved).toEqual(testValue);
      });

      test('should return null for non-existent cache key', async () => {
        const retrieved = await cacheGet('non:existent:key');
        expect(retrieved).toBeNull();
      });

      test('should delete cached data', async () => {
        await cacheSet(testKey, testValue, 60);
        const deleted = await cacheDel(testKey);
        expect(deleted).toBe(true);
        const retrieved = await cacheGet(testKey);
        expect(retrieved).toBeNull();
      });

      test('should handle complex objects', async () => {
        const complexValue = {
          user: { id: 123, name: 'John' },
          settings: { theme: 'dark', notifications: true },
          tags: ['tag1', 'tag2', 'tag3'],
        };
        await cacheSet(testKey, complexValue, 60);
        const retrieved = await cacheGet(testKey);
        expect(retrieved).toEqual(complexValue);
      });
    });
  } else {
    test('Redis tests skipped - REDIS_URL not set', () => {
      expect(true).toBe(true);
    });
  }
});
