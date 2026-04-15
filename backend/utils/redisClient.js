/**
 * Redis Client Utility - Enhanced Version
 * Centralized Redis connection management for MindGuard AI
 * 
 * Used for:
 * - OTP storage (10-minute TTL)
 * - Refresh token hashes (30-day TTL)
 * - Rate limiting counters
 * - Session caching
 * - Doctor login lockout
 * - Socket.io adapter (future)
 * - BullMQ queues (future)
 */

const Redis = require('ioredis');
const logger = require('./logger');

let redisClient = null;

/**
 * Initialize Redis connection
 * Supports both REDIS_URL (full connection string) and individual params
 */
const connectRedis = () => {
  if (redisClient) {
    return redisClient;
  }

  try {
    const redisUrl = process.env.REDIS_URL;
    
    // In test environment, skip Redis connection if not available
    if (process.env.NODE_ENV === 'test' && !redisUrl) {
      logger.info('Redis skipped in test environment - using in-memory fallback');
      return null;
    }
    
    if (redisUrl) {
      // Use connection string (Railway, Render, Upstash format)
      redisClient = new Redis(redisUrl, {
        maxRetriesPerRequest: 3,
        enableReadyCheck: true,
        lazyConnect: true, // Don't connect immediately
        retryStrategy: (times) => {
          const delay = Math.min(times * 50, 2000);
          return delay;
        },
        reconnectOnError: (err) => {
          const targetError = 'READONLY';
          if (err.message.includes(targetError)) {
            // Reconnect on READONLY errors
            return true;
          }
          return false;
        },
      });
    } else {
      // Fallback to individual params (local development)
      redisClient = new Redis({
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379', 10),
        password: process.env.REDIS_PASSWORD || undefined,
        db: parseInt(process.env.REDIS_DB || '0', 10),
        maxRetriesPerRequest: 3,
        enableReadyCheck: true,
        lazyConnect: true, // Don't connect immediately
        retryStrategy: (times) => {
          const delay = Math.min(times * 50, 2000);
          return delay;
        },
      });
    }

    // Event handlers
    redisClient.on('connect', () => {
      logger.info('Redis client connected');
    });

    redisClient.on('ready', () => {
      logger.info('Redis client ready');
    });

    redisClient.on('error', (err) => {
      logger.error('Redis client error:', err.message);
      // In development, don't spam logs with connection errors
      if (process.env.NODE_ENV === 'development') {
        redisClient = null; // Reset to prevent retry spam
      }
    });

    redisClient.on('close', () => {
      logger.warn('Redis client connection closed');
    });

    redisClient.on('reconnecting', () => {
      logger.info('Redis client reconnecting...');
    });

    return redisClient;
  } catch (error) {
    logger.error('Failed to initialize Redis client:', error.message);
    // Don't throw - allow app to start without Redis in development
    return null;
  }
};

/**
 * Get Redis client instance
 * Returns null if Redis is not available (graceful degradation)
 */
const getRedisClient = () => {
  if (!redisClient) {
    return connectRedis();
  }
  return redisClient;
};

/**
 * Check if Redis is available and connected
 */
const isRedisAvailable = () => {
  return redisClient && redisClient.status === 'ready';
};

/**
 * Store OTP in Redis with TTL
 * @param {string} identifier - Phone number or email
 * @param {string} otp - OTP code
 * @param {number} ttl - Time to live in seconds (default: 600 = 10 minutes)
 */
const storeOTP = async (identifier, otp, ttl = 600) => {
  const client = getRedisClient();
  if (!client) {
    throw new Error('Redis not available for OTP storage');
  }

  const key = `otp:${identifier}`;
  await client.setex(key, ttl, otp);
  logger.info(`OTP stored for ${identifier} with ${ttl}s TTL`);
};

/**
 * Retrieve OTP from Redis
 * @param {string} identifier - Phone number or email
 * @returns {string|null} OTP code or null if not found/expired
 */
const getOTP = async (identifier) => {
  const client = getRedisClient();
  if (!client) {
    throw new Error('Redis not available for OTP retrieval');
  }

  const key = `otp:${identifier}`;
  const otp = await client.get(key);
  return otp;
};

/**
 * Delete OTP from Redis (after successful verification)
 * @param {string} identifier - Phone number or email
 */
const deleteOTP = async (identifier) => {
  const client = getRedisClient();
  if (!client) {
    return; // Graceful degradation
  }

  const key = `otp:${identifier}`;
  await client.del(key);
  logger.info(`OTP deleted for ${identifier}`);
};

/**
 * Store refresh token hash in Redis
 * @param {string} userId - User ID
 * @param {string} tokenHash - SHA-256 hash of refresh token
 * @param {number} ttl - Time to live in seconds (default: 30 days)
 */
const storeRefreshToken = async (userId, tokenHash, ttl = 30 * 24 * 60 * 60) => {
  const client = getRedisClient();
  if (!client) {
    logger.warn('Redis not available - refresh token not stored');
    return; // Graceful degradation
  }

  const key = `rt:${userId}`;
  await client.setex(key, ttl, tokenHash);
  logger.info(`Refresh token stored for user ${userId}`);
};

/**
 * Verify refresh token hash
 * @param {string} userId - User ID
 * @param {string} tokenHash - SHA-256 hash of refresh token
 * @returns {boolean} True if token hash matches
 */
const verifyRefreshToken = async (userId, tokenHash) => {
  const client = getRedisClient();
  if (!client) {
    logger.warn('Redis not available - refresh token verification skipped');
    return true; // Graceful degradation - allow in development
  }

  const key = `rt:${userId}`;
  const storedHash = await client.get(key);
  return storedHash === tokenHash;
};

/**
 * Delete refresh token (on logout)
 * @param {string} userId - User ID
 */
const deleteRefreshToken = async (userId) => {
  const client = getRedisClient();
  if (!client) {
    return; // Graceful degradation
  }

  const key = `rt:${userId}`;
  await client.del(key);
  logger.info(`Refresh token deleted for user ${userId}`);
};

/**
 * Doctor login lockout functionality
 * @param {string} email - Doctor email
 * @param {number} ttl - Lockout duration in seconds (default: 30 minutes)
 */
const incrementLoginAttempts = async (email, ttl = 30 * 60) => {
  const client = getRedisClient();
  if (!client) {
    return 0; // Graceful degradation - no lockout without Redis
  }

  const key = `lockout:${email}`;
  const count = await client.incr(key);
  if (count === 1) {
    // First attempt - set TTL
    await client.expire(key, ttl);
  }
  return count;
};

/**
 * Get current login attempt count
 * @param {string} email - Doctor email
 * @returns {number} Current attempt count
 */
const getLoginAttempts = async (email) => {
  const client = getRedisClient();
  if (!client) {
    return 0; // Graceful degradation
  }

  const key = `lockout:${email}`;
  const count = await client.get(key);
  return parseInt(count || '0', 10);
};

/**
 * Clear login attempts (on successful login)
 * @param {string} email - Doctor email
 */
const clearLoginAttempts = async (email) => {
  const client = getRedisClient();
  if (!client) {
    return; // Graceful degradation
  }

  const key = `lockout:${email}`;
  await client.del(key);
  logger.info(`Login attempts cleared for ${email}`);
};

/**
 * Increment rate limit counter
 * @param {string} key - Rate limit key (e.g., 'rl:ip:192.168.1.1')
 * @param {number} ttl - Time to live in seconds
 * @returns {number} Current count
 */
const incrementRateLimit = async (key, ttl = 60) => {
  const client = getRedisClient();
  if (!client) {
    return 0; // Graceful degradation - no rate limiting without Redis
  }

  const count = await client.incr(key);
  if (count === 1) {
    // First increment - set TTL
    await client.expire(key, ttl);
  }
  return count;
};

/**
 * Get rate limit count
 * @param {string} key - Rate limit key
 * @returns {number} Current count
 */
const getRateLimitCount = async (key) => {
  const client = getRedisClient();
  if (!client) {
    return 0; // Graceful degradation
  }

  const count = await client.get(key);
  return parseInt(count || '0', 10);
};

/**
 * Store session data with TTL
 * @param {string} sessionId - Session identifier
 * @param {object} data - Session data
 * @param {number} ttl - Time to live in seconds
 */
const storeSession = async (sessionId, data, ttl = 24 * 60 * 60) => {
  const client = getRedisClient();
  if (!client) {
    return; // Graceful degradation
  }

  const key = `session:${sessionId}`;
  await client.setex(key, ttl, JSON.stringify(data));
};

/**
 * Retrieve session data
 * @param {string} sessionId - Session identifier
 * @returns {object|null} Session data or null if not found
 */
const getSession = async (sessionId) => {
  const client = getRedisClient();
  if (!client) {
    return null; // Graceful degradation
  }

  const key = `session:${sessionId}`;
  const data = await client.get(key);
  return data ? JSON.parse(data) : null;
};

/**
 * Delete session data
 * @param {string} sessionId - Session identifier
 */
const deleteSession = async (sessionId) => {
  const client = getRedisClient();
  if (!client) {
    return; // Graceful degradation
  }

  const key = `session:${sessionId}`;
  await client.del(key);
};

/**
 * Close Redis connection (for graceful shutdown)
 */
const disconnectRedis = async () => {
  if (redisClient) {
    await redisClient.quit();
    redisClient = null;
    logger.info('Redis client disconnected');
  }
};

module.exports = {
  connectRedis,
  getRedisClient,
  isRedisAvailable,
  storeOTP,
  getOTP,
  deleteOTP,
  storeRefreshToken,
  verifyRefreshToken,
  deleteRefreshToken,
  incrementLoginAttempts,
  getLoginAttempts,
  clearLoginAttempts,
  incrementRateLimit,
  getRateLimitCount,
  storeSession,
  getSession,
  deleteSession,
  disconnectRedis,
};