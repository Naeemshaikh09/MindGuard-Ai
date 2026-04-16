const express = require('express');
const router = express.Router();
const { rateLimit, ipKeyGenerator } = require('express-rate-limit');
const { validateBody, doctorSchemas } = require('../utils/validation');
const { doctorLogin, doctorRegisterAuth, setupPassword } = require('../controllers/doctorAuthController');

// Doctor login: 10 attempts per IP per 15 min (brute-force protection)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  keyGenerator: (req) => ipKeyGenerator(req),
  message: { success: false, message: 'Too many login attempts. Please wait 15 minutes.' },
  standardHeaders: true, legacyHeaders: false,
});

router.post('/login', loginLimiter, validateBody(doctorSchemas.login), doctorLogin);
router.post('/register-auth', validateBody(doctorSchemas.register), doctorRegisterAuth);
router.post('/setup-password', validateBody(doctorSchemas.setupPassword), setupPassword);

module.exports = router;
