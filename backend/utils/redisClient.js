/**
 * redisClient.js — ioredis wrapper with graceful in-memory fallback.
 *
 * When REDIS_URL is set, uses real Redis.
 * When not set (local dev without Redis), falls back to an in-process Map
 * so the server still starts and all features work — just without
 * cross-instance consistency (acceptable for single-instance dev).
 */

const logger = require('./logger');

// ─── In-memory fallback (dev only) ───────────────────────────────────────────
class MemoryStore {
  constructor() {
    this._store = new Map();
    this._ttls = new Map();
  }

  async get(key) {
    const ttl = this._ttls.get(key);
    if (ttl && Date.now() > ttl) {
      this._store.delete(key);
      this._ttls.delete(key);
      return null;
    }
    return this._store.get(key) ?? null;
  }

  async set(key, value, ...args) {
    this._store.set(key, value);
    // Support: set(key, value, 'EX', seconds)
    const exIdx = args.indexOf('EX');
    if (exIdx !== -1 && args[exIdx + 1]) {
      this._ttls.set(key, Date.now() + Number(args[exIdx + 1]) * 1000);
    }
    return 'OK';
  }

  async del(key) {
    this._store.delete(key);
    this._ttls.delete(key);
    return 1;
  }

  async incr(key) {
    const val = parseInt(await this.get(key) || '0', 10) + 1;
    await this.set(key, String(val));
    return val;
  }

  async expire(key, seconds) {
    if (this._store.has(key)) {
      this._ttls.set(key, Date.now() + seconds * 1000);
      return 1;
    }
    return 0;
  }

  async ttl(key) {
    const exp = this._ttls.get(key);
    if (!exp) return -1;
    const remaining = Math.ceil((exp - Date.now()) / 1000);
    return remaining > 0 ? remaining : -2;
  }

  // No-op ping for health checks
  async ping() { return 'PONG'; }
}

// ─── Build client ─────────────────────────────────────────────────────────────
let redis;

if (process.env.REDIS_URL) {
  const Redis = require('ioredis');
  redis = new Redis(process.env.REDIS_URL, {
    maxRetriesPerRequest: 3,
    enableReadyCheck: false,
    lazyConnect: true,
  });

  redis.on('connect', () => logger.info('Redis connected'));
  redis.on('error', (err) => logger.warn('Redis error (non-fatal): ' + err.message));
} else {
  logger.warn('REDIS_URL not set — using in-memory fallback (dev mode). Set REDIS_URL for production.');
  redis = new MemoryStore();
}

module.exports = redis;
