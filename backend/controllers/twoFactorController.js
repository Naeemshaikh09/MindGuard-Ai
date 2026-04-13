// 2FA (TOTP) Controller — Section 2 of security PDF
// Supports doctors and admins using authenticator apps (Google Authenticator, Authy)
const speakeasy = require('speakeasy');
const QRCode = require('qrcode');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const logger = require('../utils/logger');

// ─── POST /api/2fa/setup ──────────────────────────────────────────────────────
// Generate a TOTP secret and QR code for the user to scan
const setup2FA = async (req, res) => {
  try {
    const userId = req.user._id;
    const isDoctor = req.user.role === 'doctor';
    const isAdmin = req.user.role === 'admin';

    if (!isDoctor && !isAdmin) {
      return res.status(403).json({ success: false, message: '2FA is only available for doctors and admins' });
    }

    const accountName = isDoctor
      ? `MindGuard Care — Dr. ${req.user.displayName}`
      : `MindGuard Admin — ${req.user.displayName}`;

    const secret = speakeasy.generateSecret({
      name: accountName,
      issuer: 'MindGuard Care',
      length: 32,
    });

    // Store secret (not yet enabled — user must verify first)
    await User.findByIdAndUpdate(userId, {
      twoFactorSecret: secret.base32,
      twoFactorEnabled: false,
    });

    // Generate QR code as data URL
    const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url);

    return res.json({
      success: true,
      data: {
        secret: secret.base32,
        qrCode: qrCodeUrl,
        manualEntry: secret.base32,
        message: 'Scan the QR code with Google Authenticator or Authy, then verify with a code to enable 2FA.',
      },
    });
  } catch (err) {
    logger.error('2FA setup error: ' + err.message);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── POST /api/2fa/verify ─────────────────────────────────────────────────────
// Verify a TOTP code and enable 2FA
const verify2FA = async (req, res) => {
  try {
    const { token } = req.body;
    if (!token) return res.status(400).json({ success: false, message: 'TOTP token required' });

    const user = await User.findById(req.user._id).select('+twoFactorSecret');
    if (!user?.twoFactorSecret) {
      return res.status(400).json({ success: false, message: 'Run 2FA setup first' });
    }

    const verified = speakeasy.totp.verify({
      secret: user.twoFactorSecret,
      encoding: 'base32',
      token: token.replace(/\s/g, ''),
      window: 1, // allow 30s clock drift
    });

    if (!verified) {
      return res.status(400).json({ success: false, message: 'Invalid code. Please try again.' });
    }

    await User.findByIdAndUpdate(req.user._id, { twoFactorEnabled: true });
    logger.info(`2FA enabled for user: ${req.user.displayName}`);

    return res.json({ success: true, message: '2FA enabled successfully. You will need your authenticator app on next login.' });
  } catch (err) {
    logger.error('2FA verify error: ' + err.message);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── POST /api/2fa/disable ────────────────────────────────────────────────────
const disable2FA = async (req, res) => {
  try {
    const { token } = req.body;
    if (!token) return res.status(400).json({ success: false, message: 'TOTP token required to disable 2FA' });

    const user = await User.findById(req.user._id).select('+twoFactorSecret');
    if (!user?.twoFactorEnabled) {
      return res.status(400).json({ success: false, message: '2FA is not enabled' });
    }

    const verified = speakeasy.totp.verify({
      secret: user.twoFactorSecret,
      encoding: 'base32',
      token: token.replace(/\s/g, ''),
      window: 1,
    });

    if (!verified) {
      return res.status(400).json({ success: false, message: 'Invalid code' });
    }

    await User.findByIdAndUpdate(req.user._id, {
      twoFactorEnabled: false,
      twoFactorSecret: '',
    });

    logger.info(`2FA disabled for user: ${req.user.displayName}`);
    return res.json({ success: true, message: '2FA disabled.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── POST /api/2fa/status ─────────────────────────────────────────────────────
const get2FAStatus = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('twoFactorEnabled role');
    return res.json({
      success: true,
      data: {
        enabled: user?.twoFactorEnabled || false,
        required: user?.role === 'admin', // mandatory for admins
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── Middleware: require2FA ───────────────────────────────────────────────────
// Use on sensitive admin routes — checks if 2FA token is present in header
const require2FA = async (req, res, next) => {
  try {
    // Skip 2FA in development for developer/admin roles
    if (process.env.NODE_ENV === 'development') {
      const role = req.user?.role;
      if (role === 'developer' || role === 'admin') return next();
    }

    const user = await User.findById(req.user._id).select('twoFactorEnabled twoFactorSecret role');

    // Admins must have 2FA enabled
    if (user?.role === 'admin' && !user?.twoFactorEnabled) {
      return res.status(403).json({
        success: false,
        message: '2FA is required for admin accounts.',
        requires2FASetup: true,
        setupUrl: '/settings#2fa',
        hint: 'Go to Settings → Two-Factor Authentication → Enable 2FA, then try again.',
      });
    }

    // If 2FA is enabled, validate the token from header
    if (user?.twoFactorEnabled) {
      const totpToken = req.headers['x-2fa-token'];
      if (!totpToken) {
        return res.status(401).json({
          success: false,
          message: '2FA token required. Include X-2FA-Token header.',
          requires2FA: true,
        });
      }

      const verified = speakeasy.totp.verify({
        secret: user.twoFactorSecret,
        encoding: 'base32',
        token: totpToken.replace(/\s/g, ''),
        window: 4,
      });

      if (!verified) {
        return res.status(401).json({ success: false, message: 'Invalid 2FA token' });
      }
    }

    next();
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { setup2FA, verify2FA, disable2FA, get2FAStatus, require2FA };
