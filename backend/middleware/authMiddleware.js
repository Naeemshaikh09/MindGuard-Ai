const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { bindSessionFingerprint } = require('./sessionSecurity');

const ADMIN_INACTIVITY_MS = 8 * 60 * 60 * 1000; // 8 hours

const protect = async (req, res, next) => {
  try {
    let token;

    // Prefer HttpOnly cookie (XSS-safe) — set by backend on login
    if (req.cookies?.mg_token) {
      token = req.cookies.mg_token;
    } else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      // Fallback: Authorization header (for API clients, mobile apps, service workers)
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized — no token provided',
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    req.user = await User.findById(decoded.id).select('-password');

    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'User not found',
      });
    }

    // Block suspended accounts (spec Req 4.6)
    if (req.user.isSuspended) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been suspended.',
      });
    }

    // tokenVersion check — invalidates tokens after logout/password-change
    if (decoded.tokenVersion !== undefined && decoded.tokenVersion !== (req.user.tokenVersion || 0)) {
      try {
        const AuditLog = require('../models/AuditLog');
        AuditLog.create({
          userId: req.user._id,
          action: 'SUSPICIOUS_TOKEN_REUSE',
          resource: 'auth',
          ipAddress: req.ip,
          userAgent: req.headers['user-agent']?.slice(0, 200),
          metadata: { expected: req.user.tokenVersion || 0, received: decoded.tokenVersion },
        }).catch(() => {});
      } catch { /* non-blocking */ }

      return res.status(401).json({
        success: false,
        message: 'Session expired. Please log in again.',
      });
    }

    // Apply session fingerprinting for additional security
    await bindSessionFingerprint(req, res, () => {
      // Admin: enforce 2FA and 8-hour inactivity timeout
      // Covers all admin-family roles: admin, super_admin, verification_admin, support_admin, moderation_admin, finance_admin, developer_ops, developer
      const ADMIN_ROLES = new Set(['admin', 'super_admin', 'verification_admin', 'support_admin', 'moderation_admin', 'finance_admin', 'developer_ops', 'developer']);
      if (ADMIN_ROLES.has(req.user.role)) {
        // 8-hour inactivity check
        if (req.user.lastActiveAt) {
          const inactive = Date.now() - new Date(req.user.lastActiveAt).getTime();
          if (inactive > ADMIN_INACTIVITY_MS) {
            return res.status(401).json({
              success: false,
              message: 'Admin session timed out. Please log in again.',
            });
          }
        }
        // Update lastActiveAt async (non-blocking)
        User.findByIdAndUpdate(req.user._id, { lastActiveAt: new Date() }).catch(() => {});

        // Skip 2FA in development and test for developer/admin roles (local testing convenience)
        if ((process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test') && (req.user.role === 'developer' || req.user.role === 'admin' || req.user.role === 'super_admin')) {
          return next();
        }

        // Enforce 2FA for admin accounts
        if (!req.user.twoFactorEnabled) {
          return res.status(403).json({
            success: false,
            message: 'Admin accounts must have 2FA configured.',
          });
        }
        // Validate 2FA token on every request
        const twoFAToken = req.headers['x-2fa-token'];
        if (!twoFAToken) {
          return res.status(401).json({
            success: false,
            message: '2FA token required for admin access.',
          });
        }
        try {
          const speakeasy = require('speakeasy');
          const valid = speakeasy.totp.verify({
            secret: req.user.twoFactorSecret,
            encoding: 'base32',
            token: twoFAToken,
            window: 4, // accept codes ±2 minutes to handle clock drift and slow page loads
          });
          if (!valid) {
            return res.status(401).json({ success: false, message: 'Invalid 2FA token.' });
          }
        } catch {
          return res.status(401).json({ success: false, message: 'Invalid 2FA token.' });
        }
      }

      next();
    });
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized — invalid token',
    });
  }
};

// Middleware: require a specific role (or array of roles)
const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Not authenticated' });
  }
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ success: false, message: 'Access denied — insufficient role' });
  }
  next();
};

// Middleware: require verified doctor (approved + 2FA configured + registration not expired)
// Enhanced version with audit logging and registration expiry checks
const requireVerifiedDoctor = async (req, res, next) => {
  try {
    // Skip if not a doctor (allows other roles to pass through)
    if (!req.user || req.user.role !== 'doctor') return next();

    const Doctor = require('../models/Doctor');
    const AuditLog = require('../models/AuditLog');
    const logger = require('../utils/logger');
    
    // Find doctor profile linked to user account
    const doctor = await Doctor.findOne({ userId: req.user._id })
      .select('verificationStatus isVerified twoFactorEnabled registrationExpiryDate name email');

    if (!doctor) {
      logger.warn(`Doctor profile not found for user: ${req.user._id}`);
      return res.status(404).json({
        success: false,
        message: 'Doctor profile not found. Please complete your registration.',
      });
    }

    // Check verification status
    if (!doctor.isVerified || doctor.verificationStatus !== 'approved') {
      // Log unauthorized access attempt
      await AuditLog.create({
        userId: req.user._id,
        action: 'UNVERIFIED_DOCTOR_ACCESS_ATTEMPT',
        resource: 'patient_data',
        resourceId: doctor._id,
        metadata: {
          verificationStatus: doctor.verificationStatus,
          isVerified: doctor.isVerified,
          route: req.originalUrl,
        },
        ipAddress: req.ip,
        userAgent: req.headers['user-agent']?.slice(0, 200),
      }).catch(() => {}); // Non-blocking

      logger.warn(`Unverified doctor attempted patient data access: ${doctor._id} (status: ${doctor.verificationStatus})`);

      return res.status(403).json({
        success: false,
        message: 'Your account is pending verification. Please complete the verification process to access patient data.',
        verificationStatus: doctor.verificationStatus,
        needsVerification: true,
      });
    }

    // Check registration expiry
    if (doctor.registrationExpiryDate && doctor.registrationExpiryDate < new Date()) {
      // Log expired registration access attempt
      await AuditLog.create({
        userId: req.user._id,
        action: 'EXPIRED_REGISTRATION_ACCESS_ATTEMPT',
        resource: 'patient_data',
        resourceId: doctor._id,
        metadata: {
          registrationExpiryDate: doctor.registrationExpiryDate,
          route: req.originalUrl,
        },
        ipAddress: req.ip,
        userAgent: req.headers['user-agent']?.slice(0, 200),
      }).catch(() => {}); // Non-blocking

      logger.warn(`Doctor with expired registration attempted access: ${doctor._id} (expired: ${doctor.registrationExpiryDate})`);

      return res.status(403).json({
        success: false,
        message: 'Your registration has expired. Please renew your registration to continue accessing patient data.',
        registrationExpired: true,
        registrationExpiryDate: doctor.registrationExpiryDate,
      });
    }

    // Check 2FA requirement — enforced in production only
    // In development/test, allow access without 2FA so demo accounts work
    if (!doctor.twoFactorEnabled && process.env.NODE_ENV === 'production') {
      return res.status(403).json({
        success: false,
        message: '2FA is required for verified doctors. Please configure TOTP in your settings.',
        requires2FA: true,
      });
    }

    // Attach doctor to request for downstream use
    req.doctor = doctor;
    next();
  } catch (err) {
    const logger = require('../utils/logger');
    logger.error('requireVerifiedDoctor middleware error:', err);
    return res.status(500).json({
      success: false,
      message: 'Server error during verification check',
    });
  }
};

module.exports = { protect, requireRole, requireVerifiedDoctor, requireAdminReauth, requireAdminRole };

// ─── requireAdminReauth ───────────────────────────────────────────────────────
// For sensitive admin actions (doctor approval, bulk export, payout approval).
// Validates X-2FA-Token (TOTP) if 2FA is configured, or X-Admin-Password as fallback.
// Must be used AFTER protect middleware.
async function requireAdminReauth(req, res, next) {
  try {
    const bcrypt = require('bcryptjs');
    const speakeasy = require('speakeasy');
    const User = require('../models/User');
    const AuditLog = require('../models/AuditLog');

    const ADMIN_ROLES = new Set(['admin', 'super_admin', 'verification_admin', 'support_admin', 'moderation_admin', 'finance_admin', 'developer_ops', 'developer']);
    if (!req.user || !ADMIN_ROLES.has(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Admin access required' });
    }

    const user = await User.findById(req.user._id).select('+twoFactorSecret twoFactorEnabled password');

    // Prefer TOTP if 2FA is configured
    if (user.twoFactorEnabled && user.twoFactorSecret) {
      const totpToken = req.headers['x-2fa-token'];
      if (!totpToken) {
        return res.status(401).json({
          success: false,
          message: 'Re-authentication required. Include X-2FA-Token header with your TOTP code.',
          requiresReauth: true,
        });
      }
      const valid = speakeasy.totp.verify({
        secret: user.twoFactorSecret,
        encoding: 'base32',
        token: totpToken.replace(/\s/g, ''),
        window: 4, // accept codes ±2 minutes
      });
      if (!valid) {
        return res.status(401).json({ success: false, message: 'Invalid 2FA token. Re-authentication failed.' });
      }
    } else {
      // Fallback: password re-entry via X-Admin-Password header
      const adminPassword = req.headers['x-admin-password'];
      if (!adminPassword) {
        return res.status(401).json({
          success: false,
          message: 'Re-authentication required. Include X-Admin-Password header.',
          requiresReauth: true,
        });
      }
      const passwordMatch = await bcrypt.compare(adminPassword, user.password);
      if (!passwordMatch) {
        return res.status(401).json({ success: false, message: 'Invalid password. Re-authentication failed.' });
      }
    }

    // Log the re-authentication event
    AuditLog.create({
      userId: req.user._id,
      action: 'admin_reauthenticated',
      resource: 'admin',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']?.slice(0, 200),
      metadata: { path: req.path, method: req.method },
    }).catch(() => {});

    next();
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

// ─── requireAdminRole ─────────────────────────────────────────────────────────
// Role-based access control for admin console endpoints.
// Spec: admin-console/design.md — requireAdminRole middleware
// Backward compat: 'admin' → 'super_admin', 'developer' → 'developer_ops'
//
// Usage: requireAdminRole(['verification_admin', 'super_admin'])
// super_admin always passes regardless of allowedRoles list.
function requireAdminRole(allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Not authenticated' });
    }

    const raw = req.user.role;
    // Normalize legacy roles for backward compatibility
    const role = raw === 'admin' ? 'super_admin'
      : raw === 'developer' ? 'developer_ops'
      : raw;

    // super_admin bypasses all role checks
    if (role === 'super_admin') {
      req.adminRole = role;
      return next();
    }

    // developer_ops bypasses all role checks (developer is normalized to developer_ops above)
    if (role === 'developer_ops') {
      req.adminRole = role;
      return next();
    }

    if (!allowedRoles.includes(role)) {
      return res.status(403).json({
        success: false,
        message: 'Access restricted. You do not have permission for this section.',
      });
    }

    req.adminRole = role;
    next();
  };
}
