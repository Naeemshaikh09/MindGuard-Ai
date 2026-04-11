// WAF (Web Application Firewall) middleware — Section 35 of security PDF
// Detects and blocks: DDoS patterns, path traversal, suspicious user agents, scanner tools
const logger = require('../utils/logger');

// Track request counts per IP (in-memory, use Redis in production)
const ipRequestCounts = new Map();
const DDOS_WINDOW_MS = 60 * 1000; // 1 minute
const DDOS_MAX_REQUESTS = 500; // 500 req/min per IP = DDoS threshold

// Suspicious patterns to block
const BLOCKED_PATHS = [
  /\.\.\//,           // path traversal
  /\/etc\/passwd/,    // Linux file access
  /\/proc\//,         // Linux proc
  /\.env$/,           // env file access
  /wp-admin/,         // WordPress scanner
  /phpMyAdmin/i,      // phpMyAdmin scanner
  /\.php$/,           // PHP file access (not a PHP app)
  /\/admin\/config/,  // config access
  /eval\(/i,          // eval injection
  /base64_decode/i,   // base64 injection
  /UNION.*SELECT/i,   // SQL injection
  /\bSELECT\b.*\bFROM\b/i, // SQL injection
  /<script/i,         // XSS in URL
];

const BLOCKED_USER_AGENTS = [
  /sqlmap/i,
  /nikto/i,
  /nmap/i,
  /masscan/i,
  /zgrab/i,
  /python-requests\/[0-1]\./i, // old Python scrapers
  /curl\/[0-6]\./i,            // old curl versions used by scanners
  /Go-http-client\/1\.0/i,     // Go scanner
];

// Track registration counts per IP (v2 arch: account velocity check)
const ipRegistrationCounts = new Map();
const REG_WINDOW_MS = 60 * 60 * 1000; // 1 hour
const REG_MAX_PER_IP = 5; // v2 spec: 5 per hour per IP (authRoutes also has 5/hr limiter)

// Track payment failure counts per booking (v2 arch: payment abuse prevention)
const paymentFailureCounts = new Map();

function wafMiddleware(req, res, next) {
  const ip = req.ip || req.connection.remoteAddress || 'unknown';
  const path = req.path;
  const ua = req.headers['user-agent'] || '';

  // ── Account velocity check — block if >3 registrations from same IP in 1hr ──
  if (req.method === 'POST' && path === '/api/auth/register') {
    const now = Date.now();
    const regData = ipRegistrationCounts.get(ip) || { count: 0, windowStart: now };
    if (now - regData.windowStart > REG_WINDOW_MS) {
      regData.count = 1; regData.windowStart = now;
    } else {
      regData.count++;
    }
    ipRegistrationCounts.set(ip, regData);
    if (regData.count > REG_MAX_PER_IP) {
      logger.warn(`WAF_ACCOUNT_VELOCITY ip=${ip} count=${regData.count}`);
      return res.status(429).json({ success: false, message: 'Too many accounts created from this IP. Please try again later.' });
    }
  }

  // ── DDoS detection ──────────────────────────────────────────────────────────
  const now = Date.now();
  const ipData = ipRequestCounts.get(ip) || { count: 0, windowStart: now };

  if (now - ipData.windowStart > DDOS_WINDOW_MS) {
    ipData.count = 1;
    ipData.windowStart = now;
  } else {
    ipData.count++;
  }
  ipRequestCounts.set(ip, ipData);

  if (ipData.count > DDOS_MAX_REQUESTS) {
    logger.warn(`WAF_DDOS ip=${ip} count=${ipData.count} path=${path}`);
    return res.status(429).json({ success: false, message: 'Too many requests' });
  }

  // ── Path traversal & injection detection ────────────────────────────────────
  const fullUrl = req.originalUrl || path;
  for (const pattern of BLOCKED_PATHS) {
    if (pattern.test(fullUrl)) {
      logger.warn(`WAF_BLOCKED_PATH ip=${ip} path=${fullUrl} pattern=${pattern}`);
      return res.status(400).json({ success: false, message: 'Invalid request' });
    }
  }

  // ── Blocked user agents (scanners, bots) ────────────────────────────────────
  for (const pattern of BLOCKED_USER_AGENTS) {
    if (pattern.test(ua)) {
      logger.warn(`WAF_BLOCKED_UA ip=${ip} ua="${ua.slice(0, 80)}"`);
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }
  }

  // ── Block requests with no user agent in production ─────────────────────────
  if (process.env.NODE_ENV === 'production' && !ua && req.path.startsWith('/api/')) {
    logger.warn(`WAF_NO_UA ip=${ip} path=${path}`);
    return res.status(400).json({ success: false, message: 'Invalid request' });
  }

  next();
}

// Cleanup old IP entries every 5 minutes to prevent memory leak
setInterval(() => {
  const now = Date.now();
  for (const [ip, data] of ipRequestCounts.entries()) {
    if (now - data.windowStart > DDOS_WINDOW_MS * 2) {
      ipRequestCounts.delete(ip);
    }
  }
  for (const [ip, data] of ipRegistrationCounts.entries()) {
    if (now - data.windowStart > REG_WINDOW_MS * 2) {
      ipRegistrationCounts.delete(ip);
    }
  }
  // Cleanup stale payment failure entries (older than 1 hour)
  for (const [key, data] of paymentFailureCounts.entries()) {
    if (now - (data.lastAttempt || 0) > 60 * 60 * 1000) {
      paymentFailureCounts.delete(key);
    }
  }
}, 5 * 60 * 1000);

module.exports = wafMiddleware;
module.exports.paymentFailureCounts = paymentFailureCounts;
