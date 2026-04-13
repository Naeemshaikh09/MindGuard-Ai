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

  _isExpired(key) {
    const ttl = this._ttls.get(key);
    if (ttl && Date.now() > ttl) {
      this._store.delete(key);
      this._ttls.delete(key);
      return true;
    }
    return false;
  }

  async get(key) {
    if (this._isExpired(key)) return null;
    return this._store.get(key) ?? null;
  }

  async set(key, value, ...args) {
    this._store.set(key, String(value));
    // Support: set(key, value, 'EX', seconds) and set(key, value, 'NX', 'EX', seconds)
    const exIdx = args.findIndex(a => String(a).toUpperCase() === 'EX');
    if (exIdx !== -1 && args[exIdx + 1]) {
      this._ttls.set(key, Date.now() + Number(args[exIdx + 1]) * 1000);
    }
    // NX — only set if not exists
    const nxIdx = args.findIndex(a => String(a).toUpperCase() === 'NX');
    if (nxIdx !== -1) {
      if (this._store.has(key) && !this._isExpired(key)) return null; // key exists — NX fails
      this._store.set(key, String(value));
      if (exIdx !== -1 && args[exIdx + 1]) {
        this._ttls.set(key, Date.now() + Number(args[exIdx + 1]) * 1000);
      }
    }
    return 'OK';
  }

  async del(key) {
    this._store.delete(key);
    this._ttls.delete(key);
    return 1;
  }

  async incr(key) {
    if (this._isExpired(key)) this._store.delete(key);
    const val = parseInt(this._store.get(key) || '0', 10) + 1;
    this._store.set(key, String(val));
    return val;
  }

  async decr(key) {
    if (this._isExpired(key)) this._store.delete(key);
    const val = parseInt(this._store.get(key) || '0', 10) - 1;
    this._store.set(key, String(val));
    return val;
  }

  async expire(key, seconds) {
    if (this._store.has(key) && !this._isExpired(key)) {
      this._ttls.set(key, Date.now() + Number(seconds) * 1000);
      return 1;
    }
    return 0;
  }

  async ttl(key) {
    if (this._isExpired(key)) return -2;
    const exp = this._ttls.get(key);
    if (!exp) return -1;
    const remaining = Math.ceil((exp - Date.now()) / 1000);
    return remaining > 0 ? remaining : -2;
  }

  async ping() { return 'PONG'; }

  // rate-limit-redis uses sendCommand — proxy to our methods
  async call(...args) {
    const cmd = String(args[0]).toUpperCase();
    if (cmd === 'INCR') return this.incr(args[1]);
    if (cmd === 'DECR') return this.decr(args[1]);
    if (cmd === 'GET') return this.get(args[1]);
    if (cmd === 'SET') return this.set(...args.slice(1));
    if (cmd === 'DEL') return this.del(args[1]);
    if (cmd === 'EXPIRE') return this.expire(args[1], args[2]);
    if (cmd === 'TTL') return this.ttl(args[1]);
    return null;
  }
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
