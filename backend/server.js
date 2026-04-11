require('dotenv').config(); // MUST be first

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');
const { connectDB, disconnectDB } = require('./config/db');
const { initSocket } = require('./utils/socketHandler');
const { ensureIndexes } = require('./utils/ensureIndexes');
// NOTE: Background jobs are handled by the separate worker process (worker/index.js).
// Do NOT import or start cronJobs here.
const logger = require('./utils/logger');

const { requestTracer } = require('./middleware/requestTracer');

connectDB();

const app = express();
const server = require('http').createServer(app);

// Initialize Socket.io
initSocket(server);

// WAF — first line of defense (DDoS, path traversal, scanner detection)
app.use(require('./middleware/waf'));

// Request tracing — assigns X-Request-ID to every request
app.use(requestTracer);

// Security + middleware — hardened helmet with CSP
app.use(helmet({
  // Clickjacking protection (Section 12 of PDF)
  frameguard: { action: 'deny' },
  // XSS protection header
  xssFilter: true,
  // Prevent MIME sniffing
  noSniff: true,
  // HSTS — force HTTPS in production
  hsts: process.env.NODE_ENV === 'production'
    ? { maxAge: 31536000, includeSubDomains: true, preload: true }
    : false,
  // Content Security Policy
  contentSecurityPolicy: process.env.NODE_ENV === 'production' ? {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'", process.env.FRONTEND_URL || 'http://localhost:3000'],
      frameSrc: ["'none'"],
      objectSrc: ["'none'"],
      upgradeInsecureRequests: [],
    },
  } : false,
  // Referrer policy
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
}));

app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  })
);

// Body parsers FIRST
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Input sanitization
app.use(require('./middleware/sanitize'));

// Additional NoSQL injection protection via mongo-sanitize
const mongoSanitize = require('mongo-sanitize');
app.use((req, res, next) => {
  if (req.body) req.body = mongoSanitize(req.body);
  if (req.query) req.query = mongoSanitize(req.query);
  if (req.params) req.params = mongoSanitize(req.params);
  next();
});

// Security event logging (4xx/5xx monitoring)
app.use(require('./middleware/securityLogger').responseLogger);

// Rate limiting after body parser — skip in test environment
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 10000 : process.env.NODE_ENV === 'production' ? 300 : 2000,
  skip: () => process.env.NODE_ENV === 'test',
  message: {
    success: false,
    message: 'Too many requests, please try again later.',
  },
});

app.use('/api', limiter);

// Main routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/2fa', require('./routes/twoFactorRoutes'));
app.use('/api/upload', require('./routes/uploadRoutes'));
app.use('/api/assessment', require('./routes/assessmentRoutes'));
app.use('/api/mood', require('./routes/moodRoutes'));
app.use('/api/chat', require('./routes/chatRoutes'));
app.use('/api/journal', require('./routes/journalRoutes'));
app.use('/api/analytics', require('./routes/analyticsRoutes'));
app.use('/api/forum', require('./routes/forumRoutes'));
app.use('/api/export', require('./routes/exportRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/doctors', require('./routes/doctorRoutes'));
app.use('/api/doctor-auth', require('./routes/doctorAuthRoutes'));
app.use('/api/bookings', require('./routes/bookingRoutes'));
app.use('/api/sessions', require('./routes/sessionRoutes'));
app.use('/api/subscription', require('./routes/subscriptionRoutes'));
app.use('/api/consent', require('./routes/consentRoutes'));
app.use('/api/doctor', require('./routes/doctorDashboardRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/payments', require('./routes/paymentRoutes'));
app.use('/api/coupons', require('./routes/couponRoutes'));
app.use('/api/intake', require('./routes/intakeRoutes'));
app.use('/api/messages', require('./routes/messageRoutes'));
app.use('/api/care-path', require('./routes/carePathRoutes'));
app.use('/api/programs', require('./routes/recoveryRoutes'));
app.use('/whatsapp', require('./routes/whatsappRoutes'));

// Health
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'MindGuard AI Backend is running! 🧠💙',
    dbState: mongoose.connection.readyState,
    timestamp: new Date().toISOString(),
    traceId: req.traceId || null,
  });
});

app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to MindGuard AI API 🧠',
    version: '1.0.0',
  });
});

// Error handler
const errorHandler = require('./middleware/errorHandler');
app.use(errorHandler);

// 404
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
  });
});

// Start server
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  logger.info(`MindGuard AI Backend running on port ${PORT} [${process.env.NODE_ENV}]`);
  // Sync MongoDB indexes after startup (non-blocking)
  setImmediate(() => ensureIndexes().catch(() => {}));
}).on('error', (err) => {
  logger.error('Server startup error: ' + err.message);
});

// Graceful shutdown
process.on('SIGINT', async () => {
  logger.info('Shutting down server...');
  await disconnectDB();
  server.close(() => process.exit(0));
});