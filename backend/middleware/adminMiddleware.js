/**
 * Admin Middleware
 * 
 * Middleware for admin-specific authorization and role checks.
 * Part of: Phase 2 - Doctor Verification Pipeline
 */

const logger = require('../utils/logger');

// Admin role set - supports 6-role system
const ADMIN_ROLE_SET = new Set([
  'admin',
  'super_admin',
  'verification_admin',
  'support_admin',
  'finance_admin',
  'system_admin'
]);

/**
 * Require admin middleware
 * Ensures only users with admin roles can access admin endpoints
 * 
 * Security requirements:
 * - User must have an admin role (no displayName fallback)
 * - 2FA must be enabled for all admin accounts
 * - Logs all admin access attempts
 */
const requireAdmin = (req, res, next) => {
  // Check if user is authenticated
  if (!req.user) {
    return res.status(401).json({ 
      success: false, 
      message: 'Authentication required' 
    });
  }
  
  // Check if user has admin role
  if (!ADMIN_ROLE_SET.has(req.user.role)) {
    logger.warn(`Non-admin user attempted admin access: ${req.user._id} (role: ${req.user.role})`);
    return res.status(403).json({ 
      success: false, 
      message: 'Admin access required' 
    });
  }
  
  // Enforce 2FA for all admin accounts
  if (!req.user.twoFactorEnabled) {
    logger.warn(`Admin without 2FA attempted access: ${req.user._id}`);
    return res.status(403).json({ 
      success: false, 
      message: '2FA is mandatory for admin accounts. Please set up 2FA to continue.',
      requires2FA: true
    });
  }
  
  // Log admin access (non-blocking)
  const AuditLog = require('../models/AuditLog');
  AuditLog.create({
    userId: req.user._id,
    action: 'ADMIN_ACCESS',
    resource: 'admin_panel',
    metadata: { 
      role: req.user.role,
      route: req.originalUrl,
      method: req.method
    },
    ipAddress: req.ip,
    userAgent: req.headers['user-agent']?.slice(0, 200)
  }).catch(() => {}); // Non-blocking
  
  next();
};

/**
 * Require specific admin role(s)
 * Use for endpoints that require specific admin permissions
 * 
 * @param {string|string[]} allowedRoles - Single role or array of allowed roles
 * @returns {Function} Express middleware
 * 
 * Example:
 *   router.post('/payout', requireAdminRole(['super_admin', 'finance_admin']), processPayoutHandler);
 */
const requireAdminRole = (allowedRoles) => {
  const rolesArray = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];
  
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ 
        success: false, 
        message: 'Authentication required' 
      });
    }
    
    if (!rolesArray.includes(req.user.role)) {
      logger.warn(`Admin with insufficient role attempted access: ${req.user._id} (role: ${req.user.role}, required: ${rolesArray.join(', ')})`);
      return res.status(403).json({ 
        success: false, 
        message: `This action requires one of the following roles: ${rolesArray.join(', ')}`,
        requiredRoles: rolesArray,
        currentRole: req.user.role
      });
    }
    
    next();
  };
};

/**
 * Check if user is admin (helper function)
 * Use in controllers when middleware can't be applied
 * 
 * @param {Object} req - Express request object
 * @returns {boolean} True if user is admin
 */
const isAdmin = (req) => {
  return req.user && ADMIN_ROLE_SET.has(req.user.role);
};

module.exports = { 
  requireAdmin,
  requireAdminRole,
  isAdmin,
  ADMIN_ROLE_SET
};
