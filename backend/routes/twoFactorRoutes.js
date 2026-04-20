const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { validateBody } = require('../utils/validation');
const { twoFactorSchemas } = require('../utils/validation');
const { 
  setup2FA, 
  verify2FA, 
  disable2FA, 
  get2FAStatus,
  generateBackupCodes,
  useBackupCode,
  getBackupCodesStatus,
} = require('../controllers/twoFactorController');

router.get('/status', protect, get2FAStatus);
router.post('/setup', protect, setup2FA);
router.post('/verify', protect, validateBody(twoFactorSchemas.verify), verify2FA);
router.post('/disable', protect, validateBody(twoFactorSchemas.disable), disable2FA);

// Backup Codes Routes
router.post('/backup-codes/generate', protect, generateBackupCodes);
router.post('/backup-codes/use', protect, useBackupCode);
router.get('/backup-codes/status', protect, getBackupCodesStatus);

// Lightweight login challenge — validates TOTP without enabling/disabling
router.post('/verify-login', protect, validateBody(twoFactorSchemas.verify), async (req, res) => {
  try {
    const speakeasy = require('speakeasy');
    const User = require('../models/User');
    const user = await User.findById(req.user._id).select('twoFactorSecret twoFactorEnabled');
    if (!user?.twoFactorEnabled) return res.json({ success: true, message: '2FA not required' });
    const { token } = req.body;
    if (!token) return res.status(400).json({ success: false, message: 'Token required' });
    const ok = speakeasy.totp.verify({ secret: user.twoFactorSecret, encoding: 'base32', token: token.replace(/\s/g, ''), window: 1 });
    if (!ok) return res.status(401).json({ success: false, message: 'Invalid 2FA code' });
    return res.json({ success: true, message: '2FA verified' });
  } catch (err) {
    return res.status(500).json({ success: false, message: process.env.NODE_ENV === 'production' ? 'An internal error occurred.' : err.message });
  }
});

module.exports = router;
