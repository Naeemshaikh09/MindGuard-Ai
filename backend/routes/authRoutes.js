const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { rateLimit, ipKeyGenerator } = require('express-rate-limit');
const { makeStore } = require('../utils/rateLimitStore');
const { validateBody, authSchemas } = require('../utils/validation');

// ─── Rate limiters (Redis-backed in production, in-memory fallback in dev) ───

// Registration: 5 per IP per hour
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  store: makeStore('register'),
  keyGenerator: (req) => ipKeyGenerator(req),
  message: { success: false, message: 'Too many accounts created from this IP. Try again in an hour.' },
  standardHeaders: true, legacyHeaders: false,
});

// Login: 10 attempts per IP per 15 min (brute-force protection)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  store: makeStore('login'),
  keyGenerator: (req) => ipKeyGenerator(req),
  message: { success: false, message: 'Too many login attempts. Please wait 15 minutes.' },
  standardHeaders: true, legacyHeaders: false,
});

// OTP: 3 requests per IP per 10 min (OTP flood prevention)
const otpLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 3,
  store: makeStore('otp'),
  keyGenerator: (req) => ipKeyGenerator(req),
  message: { success: false, message: 'Too many OTP requests. Please wait 10 minutes.' },
  standardHeaders: true, legacyHeaders: false,
});

// Password reset: 5 per IP per hour
const resetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  store: makeStore('reset'),
  keyGenerator: (req) => ipKeyGenerator(req),
  message: { success: false, message: 'Too many password reset attempts. Try again in an hour.' },
  standardHeaders: true, legacyHeaders: false,
});

// Refresh token: 20 per IP per 15 min — prevents token refresh abuse
const refreshLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  store: makeStore('refresh'),
  keyGenerator: (req) => ipKeyGenerator(req),
  message: { success: false, message: 'Too many token refresh attempts. Please wait.' },
  standardHeaders: true, legacyHeaders: false,
});

// ─── Routes ───────────────────────────────────────────────────────────────────
router.post('/register', registerLimiter, validateBody(authSchemas.register), authController.register);
router.post('/login', loginLimiter, validateBody(authSchemas.login), authController.login);
router.post('/google', authController.googleAuth);
router.post('/refresh', refreshLimiter, validateBody(authSchemas.refreshToken), authController.refreshToken);
router.post('/logout', protect, authController.logout);
router.get('/me', protect, authController.getMe);
router.put('/profile', protect, authController.updateProfile);
router.put('/onboarding', protect, authController.updateOnboarding);
router.post('/verify-email/request', protect, otpLimiter, authController.requestEmailVerification);
router.post('/verify-email/confirm', protect, authController.verifyEmail);
router.delete('/account', protect, authController.deleteAccount);
router.post('/forgot-password', resetLimiter, validateBody(authSchemas.resetPassword), authController.requestPasswordReset);
router.post('/reset-password', resetLimiter, validateBody(authSchemas.updatePassword), authController.verifyOTPAndReset);

// ─── Phone OTP (Feature 2 — PDF) ─────────────────────────────────────────────
router.post('/send-otp', otpLimiter, authController.sendPhoneOTP);
router.post('/verify-otp', loginLimiter, validateBody(authSchemas.verifyOTP), authController.verifyPhoneOTP);

// ─── Privacy / Consent Dashboard (Feature 7 — PDF) ───────────────────────────
router.get('/privacy', protect, authController.getPrivacySettings);
router.put('/privacy', protect, authController.updatePrivacySettings);

// ─── User Data Management (DPDP Compliance) ──────────────────────────────────
router.get('/user/data-summary', protect, authController.getDataSummary);
router.get('/user/consent-settings', protect, authController.getConsentSettings);
router.put('/user/consent', protect, authController.updateConsent);

// ─── Session Management ───────────────────────────────────────────────────────
router.get('/sessions', protect, authController.getSessions);
router.delete('/sessions/:id', protect, authController.revokeSession);
router.delete('/sessions', protect, authController.revokeAllSessions);

// ─── Account Activity / Audit Log ────────────────────────────────────────────
router.get('/activity', protect, async (req, res) => {
  try {
    const AuditLog = require('../models/AuditLog');
    const logs = await AuditLog.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(20)
      .select('action createdAt ipAddress')
      .lean();
    return res.json({ success: true, data: { logs } });
  } catch (err) {
    return res.json({ success: true, data: { logs: [] } });
  }
});

// Contact / institution inquiry — public, rate limited
router.post('/contact', rateLimit({ windowMs: 60 * 60 * 1000, max: 5, keyGenerator: (req) => ipKeyGenerator(req), standardHeaders: true, legacyHeaders: false }), async (req, res) => {
  try {
    const { name, org, email, size, message, type } = req.body;
    if (!name || !email) return res.status(400).json({ success: false, message: 'Name and email required' });

    const { isEmailConfigured } = require('../utils/emailService');
    if (isEmailConfigured()) {
      const nodemailer = require('nodemailer');
      // Escape user-provided fields before inserting into HTML
      const esc = (s) => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
      const transporter = nodemailer.createTransport({ service: 'gmail', auth: { user: process.env.ALERT_EMAIL, pass: process.env.ALERT_EMAIL_PASSWORD } });
      await transporter.sendMail({
        from: `"MindGuard AI" <${process.env.ALERT_EMAIL}>`,
        to: process.env.ALERT_EMAIL,
        subject: `[${esc(type || 'inquiry')}] ${esc(org || name)} — Demo Request`,
        html: `<p><strong>Name:</strong> ${esc(name)}</p><p><strong>Org:</strong> ${esc(org) || '—'}</p><p><strong>Email:</strong> ${esc(email)}</p><p><strong>Size:</strong> ${esc(size) || '—'}</p><p><strong>Message:</strong> ${esc(message) || '—'}</p>`,
      }).catch(() => {});
    }
    return res.json({ success: true, message: 'Inquiry received. We will contact you within 24 hours.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: process.env.NODE_ENV === 'production' ? 'An internal error occurred.' : err.message });
  }
});

module.exports = router;
