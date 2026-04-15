/**
 * Redis Client Wrapper
 * 
 * Centralized Redis connection for:
 * - OTP storage (authController)
 * - Refresh token hashes (authController, doctorAuthController)
 * - Doctor login lockout (doctorAuthController)
 * - Rate limiting (waf.js, authController)
 * - Socket.io adapter (socketHandler.js)
 * - Chat history cache (chatController)
 * - Subscription check cache (chatController)
 * - Notification cache (notificationController)
 * - Doctor listing cache (doctorController)
 * 
 * Graceful degradation: If Redis is unavailable, logs warning and returns null.
 * Critical features (OTP, refresh tokens) should fail-safe in production.
 */

const Redis = require('ioredis');
const logger = require('./logger');

let redisClient = null;
let isConnected = false;

/**
 * Initialize Redis connection
 * Uses REDIS_URL from environment or falls back to localhost
 */
function initRedis() {
  if (redisClient) return redisClient;

  const REDIS_URL = process.env.REDIS_URL;

  // In development without Redis, allow graceful degradation
  if (!REDIS_URL && process.env.NODE_ENV !== 'production') {
    logger.warn('⚠️  Redis not configured. Using in-memory fallback (not suitable for production).');
    return null;
  }

  // In production, Redis is mandatory
  if (!REDIS_URL && process.env.NODE_ENV === 'production') {
    logger.error('❌ REDIS_URL not configured in production. Redis is mandatory for production deployment.');
    throw new Error('REDIS_URL is required in production');
  }

  try {
    redisClient = new Redis(REDIS_URL, {
      maxRetriesPerRequest: 3,
      retryStrategy(times) {
        const delay = Math.min(times * 50, 2000);
        return delay;
      },
      reconnectOnError(err) {
        const targetError = 'READONLY';
        if (err.message.includes(targetError)) {
          // Reconnect on READONLY errors
          return true;
        }
        return false;
      },
    });

    redisClient.on('connect', () => {
      isConnected = true;
      logger.info('✅ Redis connected');
    });

    redisClient.on('ready', () => {
      logger.info('✅ Redis ready');
    });

    redisClient.on('error', (err) => {
      isConnected = false;
      logger.error('❌ Redis error:', err.message);
    });

    redisClient.on('close', () => {
      isConnected = false;
      logger.warn('⚠️  Redis connection closed');
    });

    redisClient.on('reconnecting', () => {
      logger.info('🔄 Redis reconnecting...');
    });

    return redisClient;
  } catch (error) {
    logger.error('❌ Failed to initialize Redis:', error.message);
    if (process.env.NODE_ENV === 'production') {
      throw error;
    }
    return null;
  }
}

/**
 * Get Redis client instance
 * @returns {Redis|null} Redis client or null if unavailable
 */
function getRedisClient() {
  if (!redisClient) {
    return initRedis();
  }
  return redisClient;
}

/**
 * Check if Redis is connected
 * @returns {boolean}
 */
function isRedisConnected() {
  return isConnected && redisClient && redisClient.status === 'ready';
}

/**
 * Gracefully disconnect Redis
 */
async function disconnectRedis() {
  if (redisClient) {
    try {
      await redisClient.quit();
      logger.info('✅ Redis disconnected gracefully');
    } catch (error) {
      logger.error('❌ Error disconnecting Redis:', error.message);
    }
  }
}

/**
 * OTP Operations
 */
const OTP = {
  /**
   * Store OTP with 10-minute expiry
   * @param {string} phone - Phone number
   * @param {string} otp - OTP code
   * @param {number} ttl - Time to live in seconds (default: 600)
   */
  async set(phone, otp, ttl = 600) {
    const client = getRedisClient();
    if (!client) {
      logger.warn('⚠️  Redis unavailable, OTP not stored');
      return false;
    }
    try {
      await client.setex(`otp:${phone}`, ttl, otp);
      return true;
    } catch (error) {
      logger.error('❌ Failed to store OTP:', error.message);
      return false;
    }
  },

  /**
   * Get OTP for phone number
   * @param {string} phone - Phone number
   * @returns {string|null} OTP code or null
   */
  async get(phone) {
    const client = getRedisClient();
    if (!client) return null;
    try {
      return await client.get(`otp:${phone}`);
    } catch (error) {
      logger.error('❌ Failed to get OTP:', error.message);
      return null;
    }
  },

  /**
   * Delete OTP after verification
   * @param {string} phone - Phone number
   */
  async delete(phone) {
    const client = getRedisClient();
    if (!client) return false;
    try {
      await client.del(`otp:${phone}`);
      return true;
    } catch (error) {
      logger.error('❌ Failed to delete OTP:', error.message);
      return false;
    }
  },
};

/**
 * Refresh Token Operations
 */
const RefreshToken = {
  /**
   * Store refresh token hash with 30-day expiry
   * @param {string} userId - User ID
   * @param {string} tokenHash - SHA-256 hash of refresh token
   * @param {number} ttl - Time to live in seconds (default: 30 days)
   */
  async set(userId, tokenHash, ttl = 30 * 24 * 60 * 60) {
    const client = getRedisClient();
    if (!client) {
      logger.warn('⚠️  Redis unavailable, refresh token not stored');
      return false;
    }
    try {
      await client.setex(`rt:${userId}`, ttl, tokenHash);
      return true;
    } catch (error) {
      logger.error('❌ Failed to store refresh token:', error.message);
      return false;
    }
  },

  /**
   * Get refresh token hash for user
   * @param {string} userId - User ID
   * @returns {string|null} Token hash or null
   */
  async get(userId) {
    const client = getRedisClient();
    if (!client) return null;
    try {
      return await client.get(`rt:${userId}`);
    } catch (error) {
      logger.error('❌ Failed to get refresh token:', error.message);
      return null;
    }
  },

  /**
   * Verify refresh token hash matches stored hash
   * @param {string} userId - User ID
   * @param {string} tokenHash - SHA-256 hash of incoming refresh token
   * @returns {boolean} True if valid
   */
  async verify(userId, tokenHash) {
    const storedHash = await this.get(userId);
    if (!storedHash) return false;
    return storedHash === tokenHash;
  },

  /**
   * Delete refresh token on logout
   * @param {string} userId - User ID
   */
  async delete(userId) {
    const client = getRedisClient();
    if (!client) return false;
    try {
      await client.del(`rt:${userId}`);
      return true;
    } catch (error) {
      logger.error('❌ Failed to delete refresh token:', error.message);
      return false;
    }
  },
};

/**
 * Login Lockout Operations
 */
const Lockout = {
  /**
   * Increment failed login attempts
   * @param {string} identifier - Email or phone
   * @returns {number} Current attempt count
   */
  async increment(identifier) {
    const client = getRedisClient();
    if (!client) return 0;
    try {
      const key = `lockout:${identifier}`;
      const count = await client.incr(key);
      // Set 30-minute expiry on first attempt
      if (count === 1) {
        await client.expire(key, 30 * 60);
      }
      return count;
    } catch (error) {
      logger.error('❌ Failed to increment lockout:', error.message);
      return 0;
    }
  },

  /**
   * Get current failed attempt count
   * @param {string} identifier - Email or phone
   * @returns {number} Attempt count
   */
  async get(identifier) {
    const client = getRedisClient();
    if (!client) return 0;
    try {
      const count = await client.get(`lockout:${identifier}`);
      return parseInt(count || '0', 10);
    } catch (error) {
      logger.error('❌ Failed to get lockout count:', error.message);
      return 0;
    }
  },

  /**
   * Reset failed attempts on successful login
   * @param {string} identifier - Email or phone
   */
  async reset(identifier) {
    const client = getRedisClient();
    if (!client) return false;
    try {
      await client.del(`lockout:${identifier}`);
      return true;
    } catch (error) {
      logger.error('❌ Failed to reset lockout:', error.message);
      return false;
    }
  },

  /**
   * Check if identifier is locked out
   * @param {string} identifier - Email or phone
   * @param {number} maxAttempts - Maximum allowed attempts (default: 5)
   * @returns {boolean} True if locked out
   */
  async isLockedOut(identifier, maxAttempts = 5) {
    const count = await this.get(identifier);
    return count >= maxAttempts;
  },
};

/**
 * Cache Operations (Generic)
 */
const Cache = {
  /**
   * Set cache value with optional TTL
   * @param {string} key - Cache key
   * @param {any} value - Value to cache (will be JSON stringified)
   * @param {number} ttl - Time to live in seconds (optional)
   */
  async set(key, value, ttl = null) {
    const client = getRedisClient();
    if (!client) return false;
    try {
      const serialized = JSON.stringify(value);
      if (ttl) {
        await client.setex(key, ttl, serialized);
      } else {
        await client.set(key, serialized);
      }
      return true;
    } catch (error) {
      logger.error('❌ Failed to set cache:', error.message);
      return false;
    }
  },

  /**
   * Get cache value
   * @param {string} key - Cache key
   * @returns {any|null} Parsed value or null
   */
  async get(key) {
    const client = getRedisClient();
    if (!client) return null;
    try {
      const value = await client.get(key);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      logger.error('❌ Failed to get cache:', error.message);
      return null;
    }
  },

  /**
   * Delete cache key
   * @param {string} key - Cache key
   */
  async delete(key) {
    const client = getRedisClient();
    if (!client) return false;
    try {
      await client.del(key);
      return true;
    } catch (error) {
      logger.error('❌ Failed to delete cache:', error.message);
      return false;
    }
  },

  /**
   * Increment counter
   * @param {string} key - Counter key
   * @returns {number} New value
   */
  async increment(key) {
    const client = getRedisClient();
    if (!client) return 0;
    try {
      return await client.incr(key);
    } catch (error) {
      logger.error('❌ Failed to increment counter:', error.message);
      return 0;
    }
  },
};

// Initialize Redis on module load
initRedis();

module.exports = {
  getRedisClient,
  isRedisConnected,
  disconnectRedis,
  OTP,
  RefreshToken,
  Lockout,
  Cache,
};
