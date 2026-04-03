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

function wafMiddleware(req, res, next) {
  const ip = req.ip || req.connection.remoteAddress || 'unknown';
  const path = req.path;
  const ua = req.headers['user-agent'] || '';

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
}, 5 * 60 * 1000);

module.exports = wafMiddleware;
