const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

// ─── Rate limiters ────────────────────────────────────────────────────────────

// Registration: 5 per IP per hour
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  keyGenerator: (req) => ipKeyGenerator(req),
  message: { success: false, message: 'Too many accounts created from this IP. Try again in an hour.' },
  standardHeaders: true, legacyHeaders: false,
});

// Login: 10 attempts per IP per 15 min (brute-force protection)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  keyGenerator: (req) => ipKeyGenerator(req),
  message: { success: false, message: 'Too many login attempts. Please wait 15 minutes.' },
  standardHeaders: true, legacyHeaders: false,
});

// OTP: 3 requests per IP per 10 min (OTP flood prevention)
const otpLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 3,
  keyGenerator: (req) => ipKeyGenerator(req),
  message: { success: false, message: 'Too many OTP requests. Please wait 10 minutes.' },
  standardHeaders: true, legacyHeaders: false,
});

// Password reset: 5 per IP per hour
const resetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  keyGenerator: (req) => ipKeyGenerator(req),
  message: { success: false, message: 'Too many password reset attempts. Try again in an hour.' },
  standardHeaders: true, legacyHeaders: false,
});

// ─── Routes ───────────────────────────────────────────────────────────────────
router.post('/register', registerLimiter, authController.register);
router.post('/login', loginLimiter, authController.login);
router.post('/google', authController.googleAuth);
router.post('/refresh', authController.refreshToken);
router.get('/me', protect, authController.getMe);
router.put('/profile', protect, authController.updateProfile);
router.put('/onboarding', protect, authController.updateOnboarding);
router.post('/verify-email/request', protect, otpLimiter, authController.requestEmailVerification);
router.post('/verify-email/confirm', protect, authController.verifyEmail);
router.delete('/account', protect, authController.deleteAccount);
router.post('/forgot-password', resetLimiter, authController.requestPasswordReset);
router.post('/reset-password', authController.verifyOTPAndReset);

module.exports = router;
