/**
 * Redis Client Utility
 * 
 * Centralized Redis connection management for:
 * - OTP storage (auth, doctor auth)
 * - Refresh token hashes (auth, doctor auth)
 * - Doctor login lockout tracking
 * - Rate limiting (WAF, auth endpoints)
 * - Socket.io adapter (multi-instance support)
 * - Chat history cache
 * - Subscription check cache
 * - Notification cache
 * - Doctor listing cache
 * - BullMQ queues (future)
 * 
 * CRITICAL: Redis is REQUIRED in production for:
 * 1. Horizontal scaling (OTP, rate limiting, Socket.io)
 * 2. Session management (refresh tokens)
 * 3. Security (lockout tracking, token invalidation)
 */

const Redis = require('ioredis');
const logger = require('./logger');

let redisClient = null;
let isConnected = false;

/**
 * Initialize Redis connection
 * @returns {Redis} Redis client instance
 */
function initRedis() {
  if (redisClient) {
    return redisClient;
  }

  const redisUrl = process.env.REDIS_URL;
  const nodeEnv = process.env.NODE_ENV || 'development';

  // In production, Redis is REQUIRED
  if (nodeEnv === 'production' && !redisUrl) {
    logger.error('FATAL: REDIS_URL is not set in production. Redis is required for production deployment.');
    throw new Error('REDIS_URL is required in production');
  }

  // In development/test, Redis is optional but recommended
  if (!redisUrl) {
    logger.warn('⚠️  REDIS_URL not set. Running without Redis. OTP, rate limiting, and caching will use in-memory fallbacks.');
    logger.warn('⚠️  This is acceptable for local development but NOT for production.');
    return null;
  }

  try {
    redisClient = new Redis(redisUrl, {
      maxRetriesPerRequest: 3,
      retryStrategy(times) {
        const delay = Math.min(times * 50, 2000);
        logger.warn(`Redis connection attempt ${times}, retrying in ${delay}ms...`);
        return delay;
      },
      reconnectOnError(err) {
        const targetError = 'READONLY';
        if (err.message.includes(targetError)) {
          // Reconnect on READONLY errors (Redis failover)
          return true;
        }
        return false;
      },
    });

    // Connection event handlers
    redisClient.on('connect', () => {
      logger.info('✅ Redis client connecting...');
    });

    redisClient.on('ready', () => {
      isConnected = true;
      logger.info('✅ Redis client connected and ready');
    });

    redisClient.on('error', (err) => {
      logger.error('❌ Redis client error:', err.message);
      isConnected = false;
    });

    redisClient.on('close', () => {
      logger.warn('⚠️  Redis connection closed');
      isConnected = false;
    });

    redisClient.on('reconnecting', () => {
      logger.info('🔄 Redis client reconnecting...');
    });

    return redisClient;
  } catch (err) {
    logger.error('Failed to initialize Redis client:', err);
    throw err;
  }
}

/**
 * Get Redis client instance
 * @returns {Redis|null} Redis client or null if not initialized
 */
function getRedisClient() {
  return redisClient;
}

/**
 * Check if Redis is connected
 * @returns {boolean} Connection status
 */
function isRedisConnected() {
  return isConnected && redisClient && redisClient.status === 'ready';
}

/**
 * Gracefully close Redis connection
 */
async function closeRedis() {
  if (redisClient) {
    try {
      await redisClient.quit();
      logger.info('✅ Redis connection closed gracefully');
      redisClient = null;
      isConnected = false;
    } catch (err) {
      logger.error('Error closing Redis connection:', err);
      // Force disconnect if graceful quit fails
      redisClient.disconnect();
      redisClient = null;
      isConnected = false;
    }
  }
}

// ─── Redis Helper Functions ───────────────────────────────────────────────────

/**
 * Store OTP in Redis with TTL
 * @param {string} phone - Phone number
 * @param {string} otp - OTP code
 * @param {number} ttl - Time to live in seconds (default: 600 = 10 minutes)
 */
async function storeOTP(phone, otp, ttl = 600) {
  if (!isRedisConnected()) {
    logger.warn('Redis not connected, OTP storage skipped (using in-memory fallback)');
    return false;
  }
  try {
    await redisClient.setex(`otp:${phone}`, ttl, otp);
    logger.info(`OTP stored for ${phone} with ${ttl}s TTL`);
    return true;
  } catch (err) {
    logger.error('Error storing OTP in Redis:', err);
    return false;
  }
}

/**
 * Retrieve OTP from Redis
 * @param {string} phone - Phone number
 * @returns {string|null} OTP code or null if not found/expired
 */
async function getOTP(phone) {
  if (!isRedisConnected()) {
    return null;
  }
  try {
    const otp = await redisClient.get(`otp:${phone}`);
    return otp;
  } catch (err) {
    logger.error('Error retrieving OTP from Redis:', err);
    return null;
  }
}

/**
 * Delete OTP from Redis (after successful verification)
 * @param {string} phone - Phone number
 */
async function deleteOTP(phone) {
  if (!isRedisConnected()) {
    return false;
  }
  try {
    await redisClient.del(`otp:${phone}`);
    logger.info(`OTP deleted for ${phone}`);
    return true;
  } catch (err) {
    logger.error('Error deleting OTP from Redis:', err);
    return false;
  }
}

/**
 * Store refresh token hash in Redis
 * @param {string} userId - User ID
 * @param {string} tokenHash - SHA-256 hash of refresh token
 * @param {number} ttl - Time to live in seconds (default: 7 days)
 */
async function storeRefreshToken(userId, tokenHash, ttl = 7 * 24 * 60 * 60) {
  if (!isRedisConnected()) {
    logger.warn('Redis not connected, refresh token storage skipped');
    return false;
  }
  try {
    await redisClient.setex(`rt:${userId}`, ttl, tokenHash);
    logger.info(`Refresh token stored for user ${userId}`);
    return true;
  } catch (err) {
    logger.error('Error storing refresh token in Redis:', err);
    return false;
  }
}

/**
 * Verify refresh token hash
 * @param {string} userId - User ID
 * @param {string} tokenHash - SHA-256 hash of refresh token
 * @returns {boolean} True if token hash matches
 */
async function verifyRefreshToken(userId, tokenHash) {
  if (!isRedisConnected()) {
    logger.warn('Redis not connected, refresh token verification skipped');
    return true; // Fallback: allow in dev without Redis
  }
  try {
    const storedHash = await redisClient.get(`rt:${userId}`);
    return storedHash === tokenHash;
  } catch (err) {
    logger.error('Error verifying refresh token in Redis:', err);
    return false;
  }
}

/**
 * Delete refresh token (on logout)
 * @param {string} userId - User ID
 */
async function deleteRefreshToken(userId) {
  if (!isRedisConnected()) {
    return false;
  }
  try {
    await redisClient.del(`rt:${userId}`);
    logger.info(`Refresh token deleted for user ${userId}`);
    return true;
  } catch (err) {
    logger.error('Error deleting refresh token from Redis:', err);
    return false;
  }
}

/**
 * Track doctor login attempts (for lockout)
 * @param {string} doctorId - Doctor ID
 * @returns {number} Current attempt count
 */
async function incrementLoginAttempts(doctorId) {
  if (!isRedisConnected()) {
    return 0;
  }
  try {
    const key = `login:attempts:${doctorId}`;
    const attempts = await redisClient.incr(key);
    // Set TTL on first attempt (30 minutes)
    if (attempts === 1) {
      await redisClient.expire(key, 30 * 60);
    }
    return attempts;
  } catch (err) {
    logger.error('Error incrementing login attempts in Redis:', err);
    return 0;
  }
}

/**
 * Get doctor login attempt count
 * @param {string} doctorId - Doctor ID
 * @returns {number} Current attempt count
 */
async function getLoginAttempts(doctorId) {
  if (!isRedisConnected()) {
    return 0;
  }
  try {
    const attempts = await redisClient.get(`login:attempts:${doctorId}`);
    return parseInt(attempts) || 0;
  } catch (err) {
    logger.error('Error getting login attempts from Redis:', err);
    return 0;
  }
}

/**
 * Reset doctor login attempts (after successful login)
 * @param {string} doctorId - Doctor ID
 */
async function resetLoginAttempts(doctorId) {
  if (!isRedisConnected()) {
    return false;
  }
  try {
    await redisClient.del(`login:attempts:${doctorId}`);
    logger.info(`Login attempts reset for doctor ${doctorId}`);
    return true;
  } catch (err) {
    logger.error('Error resetting login attempts in Redis:', err);
    return false;
  }
}

/**
 * Set doctor lockout (after max attempts exceeded)
 * @param {string} doctorId - Doctor ID
 * @param {number} ttl - Lockout duration in seconds (default: 30 minutes)
 */
async function setDoctorLockout(doctorId, ttl = 30 * 60) {
  if (!isRedisConnected()) {
    return false;
  }
  try {
    await redisClient.setex(`login:lockout:${doctorId}`, ttl, '1');
    logger.warn(`Doctor ${doctorId} locked out for ${ttl}s`);
    return true;
  } catch (err) {
    logger.error('Error setting doctor lockout in Redis:', err);
    return false;
  }
}

/**
 * Check if doctor is locked out
 * @param {string} doctorId - Doctor ID
 * @returns {boolean} True if locked out
 */
async function isDoctorLockedOut(doctorId) {
  if (!isRedisConnected()) {
    return false;
  }
  try {
    const lockout = await redisClient.get(`login:lockout:${doctorId}`);
    return lockout === '1';
  } catch (err) {
    logger.error('Error checking doctor lockout in Redis:', err);
    return false;
  }
}

/**
 * Cache data with TTL
 * @param {string} key - Cache key
 * @param {any} value - Value to cache (will be JSON stringified)
 * @param {number} ttl - Time to live in seconds
 */
async function cacheSet(key, value, ttl = 300) {
  if (!isRedisConnected()) {
    return false;
  }
  try {
    const serialized = JSON.stringify(value);
    await redisClient.setex(key, ttl, serialized);
    return true;
  } catch (err) {
    logger.error('Error setting cache in Redis:', err);
    return false;
  }
}

/**
 * Get cached data
 * @param {string} key - Cache key
 * @returns {any|null} Cached value or null if not found
 */
async function cacheGet(key) {
  if (!isRedisConnected()) {
    return null;
  }
  try {
    const cached = await redisClient.get(key);
    if (!cached) return null;
    return JSON.parse(cached);
  } catch (err) {
    logger.error('Error getting cache from Redis:', err);
    return null;
  }
}

/**
 * Delete cached data
 * @param {string} key - Cache key
 */
async function cacheDel(key) {
  if (!isRedisConnected()) {
    return false;
  }
  try {
    await redisClient.del(key);
    return true;
  } catch (err) {
    logger.error('Error deleting cache from Redis:', err);
    return false;
  }
}

/**
 * Increment rate limit counter
 * @param {string} key - Rate limit key
 * @param {number} ttl - Time to live in seconds
 * @returns {number} Current count
 */
async function incrementRateLimit(key, ttl = 900) {
  if (!isRedisConnected()) {
    return 0; // Fallback: no rate limiting without Redis
  }
  try {
    const count = await redisClient.incr(key);
    // Set TTL on first increment
    if (count === 1) {
      await redisClient.expire(key, ttl);
    }
    return count;
  } catch (err) {
    logger.error('Error incrementing rate limit in Redis:', err);
    return 0;
  }
}

// ─── Exports ──────────────────────────────────────────────────────────────────

module.exports = {
  initRedis,
  getRedisClient,
  isRedisConnected,
  closeRedis,
  // OTP functions
  storeOTP,
  getOTP,
  deleteOTP,
  // Refresh token functions
  storeRefreshToken,
  verifyRefreshToken,
  deleteRefreshToken,
  // Doctor lockout functions
  incrementLoginAttempts,
  getLoginAttempts,
  resetLoginAttempts,
  setDoctorLockout,
  isDoctorLockedOut,
  // Generic cache functions
  cacheSet,
  cacheGet,
  cacheDel,
  // Rate limiting
  incrementRateLimit,
};
