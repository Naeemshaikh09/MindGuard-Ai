const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  try {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized — no token provided',
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id).select('-password');

    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'User not found',
      });
    }

    // tokenVersion check — invalidates tokens after logout/password-change
    if (decoded.tokenVersion !== undefined && decoded.tokenVersion !== (req.user.tokenVersion || 0)) {
      // Log the mismatch for security audit (async, non-blocking)
      try {
        const AuditLog = require('../models/AuditLog');
        AuditLog.create({
          userId: req.user._id,
          action: 'token_version_mismatch',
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

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized — invalid token',
    });
  }
};

module.exports = { protect };