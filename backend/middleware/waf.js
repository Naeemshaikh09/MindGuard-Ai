// WAF (Web Application Firewall) middleware — Section 35 of security PDF
// Detects and blocks: DDoS patterns, path traversal, suspicious user agents, scanner tools
const logger = require('../utils/logger');

// In-memory fallback counters (used when Redis is unavailable)
const ipRequestCounts = new Map();
const ipRegistrationCounts = new Map();
const DDOS_WINDOW_MS = 60 * 1000;
const DDOS_MAX_REQUESTS = process.env.NODE_ENV === 'test' ? 50000 : 500; // Much higher limit for tests
const REG_WINDOW_MS = 60 * 60 * 1000;
const REG_MAX_PER_IP = process.env.NODE_ENV === 'test' ? 10000 : 5; // Much higher limit for tests

// Lazy-load Redis — WAF must not crash if Redis is unavailable
let _redis = null;
let _redisLoaded = false;
function getRedis() {
  if (!_redisLoaded) {
    try { _redis = require('../utils/redisClient'); } catch { _redis = null; }
    _redisLoaded = true;
  }
  return _redis;
}

// Redis-backed DDoS counter — falls back to in-memory Map
async function checkDDoS(ip) {
  try {
    const redis = getRedis();
    if (redis && process.env.REDIS_URL) {
      const key = `waf:ddos:${ip}`;
      const count = await redis.incr(key);
      if (count === 1) await redis.expire(key, 60); // 1-minute window
      return count;
    }
  } catch { /* fall through to in-memory */ }
  // In-memory fallback
  const now = Date.now();
  const d = ipRequestCounts.get(ip) || { count: 0, windowStart: now };
  if (now - d.windowStart > DDOS_WINDOW_MS) { d.count = 1; d.windowStart = now; }
  else d.count++;
  ipRequestCounts.set(ip, d);
  return d.count;
}

// Redis-backed registration velocity counter
async function checkRegistrationVelocity(ip) {
  try {
    const redis = getRedis();
    if (redis && process.env.REDIS_URL) {
      const key = `waf:reg:${ip}`;
      const count = await redis.incr(key);
      if (count === 1) await redis.expire(key, 3600); // 1-hour window
      return count;
    }
  } catch { /* fall through */ }
  const now = Date.now();
  const d = ipRegistrationCounts.get(ip) || { count: 0, windowStart: now };
  if (now - d.windowStart > REG_WINDOW_MS) { d.count = 1; d.windowStart = now; }
  else d.count++;
  ipRegistrationCounts.set(ip, d);
  return d.count;
}

const BLOCKED_PATHS = [
  /\.\.\//,
  /\/etc\/passwd/,
  /\/proc\//,
  /\.env$/,
  /wp-admin/,
  /phpMyAdmin/i,
  /\.php$/,
  /\/admin\/config/,
  /eval\(/i,
  /base64_decode/i,
  /UNION.*SELECT/i,
  /\bSELECT\b.*\bFROM\b/i,
  /<script/i,
];

const BLOCKED_USER_AGENTS = [
  /sqlmap/i,
  /nikto/i,
  /nmap/i,
  /masscan/i,
  /zgrab/i,
  /python-requests\/[0-1]\./i,
  /curl\/[0-6]\./i,
  /Go-http-client\/1\.0/i,
];

// Track payment failure counts per booking — DEPRECATED: now handled via Redis in paymentController.js
const paymentFailureCounts = new Map();

function wafMiddleware(req, res, next) {
  const ip = req.ip || req.connection?.remoteAddress || 'unknown';
  const path = req.path;
  const ua = req.headers['user-agent'] || '';

  // ── Account velocity check ──────────────────────────────────────────────────
  if (req.method === 'POST' && path === '/api/auth/register') {
    // Skip registration rate limiting in test environment
    if (process.env.NODE_ENV === 'test') {
      continueWaf();
      return;
    }
    
    checkRegistrationVelocity(ip).then(count => {
      if (count > REG_MAX_PER_IP) {
        logger.warn(`WAF_ACCOUNT_VELOCITY ip=${ip} count=${count}`);
        return res.status(429).json({ success: false, message: 'Too many accounts created from this IP. Please try again later.' });
      }
      continueWaf();
    }).catch(() => continueWaf());
    return;
  }

  continueWaf();

  function continueWaf() {
    // ── DDoS detection ────────────────────────────────────────────────────────
    checkDDoS(ip).then(count => {
      if (count > DDOS_MAX_REQUESTS) {
        logger.warn(`WAF_DDOS ip=${ip} count=${count} path=${path}`);
        return res.status(429).json({ success: false, message: 'Too many requests' });
      }
      runStaticChecks();
    }).catch(() => runStaticChecks());
  }

  function runStaticChecks() {
    // ── Path traversal & injection ──────────────────────────────────────────
    const fullUrl = req.originalUrl || path;
    for (const pattern of BLOCKED_PATHS) {
      if (pattern.test(fullUrl)) {
        logger.warn(`WAF_BLOCKED_PATH ip=${ip} path=${fullUrl}`);
        return res.status(400).json({ success: false, message: 'Invalid request' });
      }
    }
    // ── Blocked user agents ─────────────────────────────────────────────────
    for (const pattern of BLOCKED_USER_AGENTS) {
      if (pattern.test(ua)) {
        logger.warn(`WAF_BLOCKED_UA ip=${ip} ua="${ua.slice(0, 80)}"`);
        return res.status(403).json({ success: false, message: 'Forbidden' });
      }
    }
    // ── No user agent in production ─────────────────────────────────────────
    if (process.env.NODE_ENV === 'production' && !ua && req.path.startsWith('/api/')) {
      logger.warn(`WAF_NO_UA ip=${ip} path=${path}`);
      return res.status(400).json({ success: false, message: 'Invalid request' });
    }
    next();
  }
}

// Cleanup in-memory fallback maps every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [ip, data] of ipRequestCounts.entries()) {
    if (now - data.windowStart > DDOS_WINDOW_MS * 2) ipRequestCounts.delete(ip);
  }
  for (const [ip, data] of ipRegistrationCounts.entries()) {
    if (now - data.windowStart > REG_WINDOW_MS * 2) ipRegistrationCounts.delete(ip);
  }
  paymentFailureCounts.clear();
}, 5 * 60 * 1000);

module.exports = wafMiddleware;
module.exports.paymentFailureCounts = paymentFailureCounts;
