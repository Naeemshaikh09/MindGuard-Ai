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
    // Skip 2FA in development and test environments for developer/admin roles
    // This allows local testing without setting up an authenticator app
    if (process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test') {
      const role = req.user?.role;
      if (role === 'developer' || role === 'admin' || role === 'super_admin') return next();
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


// ─── POST /api/2fa/backup-codes/generate ─────────────────────────────────────
// Generate 10 single-use backup codes (bcrypt hashed)
const generateBackupCodes = async (req, res) => {
  try {
    const userId = req.user._id;
    const user = await User.findById(userId).select('twoFactorEnabled role');

    // Only doctors and admins can have 2FA
    if (user.role !== 'doctor' && user.role !== 'admin' && !user.role.includes('admin')) {
      return res.status(403).json({ 
        success: false, 
        message: 'Backup codes are only available for doctors and admins' 
      });
    }

    // 2FA must be enabled first
    if (!user.twoFactorEnabled) {
      return res.status(400).json({ 
        success: false, 
        message: 'Enable 2FA first before generating backup codes' 
      });
    }

    // Generate 10 random 8-character codes
    const crypto = require('crypto');
    const bcrypt = require('bcryptjs');
    const plainCodes = [];
    const hashedCodes = [];

    for (let i = 0; i < 10; i++) {
      // Generate random code: XXXX-XXXX format
      const code = crypto.randomBytes(4).toString('hex').toUpperCase();
      const formatted = `${code.slice(0, 4)}-${code.slice(4, 8)}`;
      plainCodes.push(formatted);

      // Hash with bcrypt (12 rounds)
      const salt = await bcrypt.genSalt(12);
      const hashed = await bcrypt.hash(formatted, salt);
      hashedCodes.push({
        code: hashed,
        used: false,
        usedAt: null,
      });
    }

    // Store hashed codes in database
    await User.findByIdAndUpdate(userId, {
      backupCodes: hashedCodes,
    });

    logger.info(`Backup codes generated for user: ${req.user.displayName}`);

    return res.json({
      success: true,
      message: 'Backup codes generated successfully. Save these codes in a secure place!',
      data: {
        codes: plainCodes,
        warning: 'These codes will only be shown once. Each code can be used only once.',
        instructions: [
          'Save these codes in a secure location (password manager, encrypted file)',
          'Each code can only be used once',
          'Use backup codes if you lose access to your authenticator app',
          'Generate new codes if you run out or suspect they are compromised',
        ],
      },
    });
  } catch (err) {
    logger.error('Backup codes generation error: ' + err.message);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── POST /api/2fa/backup-codes/use ───────────────────────────────────────────
// Use a backup code to bypass 2FA (single-use)
const useBackupCode = async (req, res) => {
  try {
    const { code } = req.body;
    if (!code) {
      return res.status(400).json({ success: false, message: 'Backup code required' });
    }

    const user = await User.findById(req.user._id).select('backupCodes twoFactorEnabled displayName');
    
    if (!user.twoFactorEnabled) {
      return res.status(400).json({ success: false, message: '2FA is not enabled' });
    }

    if (!user.backupCodes || user.backupCodes.length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'No backup codes available. Generate backup codes first.' 
      });
    }

    // Try to match the code with any unused backup code
    const bcrypt = require('bcryptjs');
    let matchedIndex = -1;

    for (let i = 0; i < user.backupCodes.length; i++) {
      const backupCode = user.backupCodes[i];
      
      // Skip already used codes
      if (backupCode.used) continue;

      // Compare with bcrypt
      const isMatch = await bcrypt.compare(code.trim().toUpperCase(), backupCode.code);
      if (isMatch) {
        matchedIndex = i;
        break;
      }
    }

    if (matchedIndex === -1) {
      logger.warn(`Failed backup code attempt for user: ${user.displayName}`);
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid or already used backup code' 
      });
    }

    // Mark code as used
    user.backupCodes[matchedIndex].used = true;
    user.backupCodes[matchedIndex].usedAt = new Date();
    await user.save();

    // Count remaining codes
    const remainingCodes = user.backupCodes.filter(bc => !bc.used).length;

    logger.info(`Backup code used for user: ${user.displayName}. Remaining: ${remainingCodes}`);

    return res.json({
      success: true,
      message: 'Backup code verified successfully',
      data: {
        remainingCodes,
        warning: remainingCodes <= 2 ? 'You are running low on backup codes. Generate new ones soon.' : null,
      },
    });
  } catch (err) {
    logger.error('Backup code use error: ' + err.message);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET /api/2fa/backup-codes/status ─────────────────────────────────────────
// Check backup codes status (how many remaining)
const getBackupCodesStatus = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('backupCodes twoFactorEnabled');
    
    if (!user.twoFactorEnabled) {
      return res.json({
        success: true,
        data: {
          enabled: false,
          total: 0,
          remaining: 0,
          used: 0,
        },
      });
    }

    const total = user.backupCodes?.length || 0;
    const used = user.backupCodes?.filter(bc => bc.used).length || 0;
    const remaining = total - used;

    return res.json({
      success: true,
      data: {
        enabled: true,
        total,
        remaining,
        used,
        warning: remaining <= 2 && remaining > 0 ? 'Running low on backup codes' : null,
        needsGeneration: remaining === 0,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { 
  setup2FA, 
  verify2FA, 
  disable2FA, 
  get2FAStatus, 
  require2FA,
  generateBackupCodes,
  useBackupCode,
  getBackupCodesStatus,
};
