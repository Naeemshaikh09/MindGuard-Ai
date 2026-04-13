// autoAuditLog.js — Automatic audit logging for all mutating admin API calls
// Spec: admin-console/design.md — Automatic Audit Logging Middleware
// Applied as router-level middleware on /api/admin/* routes.
// Intercepts POST/PUT/PATCH/DELETE responses and creates AuditLog entries automatically.

const AuditLog = require('../models/AuditLog');

// Map HTTP method + path segment to a human-readable action string
function deriveAction(req) {
  const method = req.method;
  const path = req.path.toLowerCase();

  if (path.includes('/suspend')) return 'suspend_user';
  if (path.includes('/unsuspend')) return 'unsuspend_user';
  if (path.includes('/force-logout')) return 'force_logout_user';
  if (path.includes('/verify-email')) return 'verify_user_email';
  if (path.includes('/verify-phone')) return 'verify_user_phone';
  if (path.includes('/reset-password')) return 'reset_user_password';
  if (path.includes('/feature-flags')) return 'update_feature_flags';
  if (path.includes('/notes')) return method === 'POST' ? 'add_admin_note' : 'read_admin_notes';
  if (path.includes('/approve-layer1')) return 'verify_doctor_identity';
  if (path.includes('/approve-layer2')) return 'verify_doctor_credentials';
  if (path.includes('/approve')) return 'approve_doctor';
  if (path.includes('/reject')) return 'reject_doctor';
  if (path.includes('/request-correction')) return 'request_doctor_correction';
  if (path.includes('/verification-layer')) return 'update_verification_layer';
  if (path.includes('/moderate')) return 'moderate_forum_post';
  if (path.includes('/warn-user')) return 'warn_forum_user';
  if (path.includes('/forum-ban')) return 'forum_ban_user';
  if (path.includes('/cancel')) return 'cancel_booking';
  if (path.includes('/mark-no-show')) return 'mark_no_show';
  if (path.includes('/process')) return 'process_payout';
  if (path.includes('/refunds')) return 'initiate_refund';
  if (path.includes('/deactivate')) return 'deactivate_coupon';
  if (path.includes('/retry')) return 'retry_queue_job';
  if (path.includes('/coupons') && method === 'POST') return 'create_coupon';
  if (path.includes('/bulk-assign')) return 'bulk_assign_verification';

  // Generic fallback
  const methodMap = { POST: 'create', PUT: 'update', PATCH: 'patch', DELETE: 'delete' };
  return `${methodMap[method] || method.toLowerCase()}_admin_action`;
}

// Derive affected resource type from path
function deriveResourceType(path) {
  const p = path.toLowerCase();
  if (p.includes('/users')) return 'user';
  if (p.includes('/doctors')) return 'doctor';
  if (p.includes('/bookings')) return 'booking';
  if (p.includes('/forum') || p.includes('/moderation')) return 'forum_post';
  if (p.includes('/payouts') || p.includes('/refunds') || p.includes('/finance')) return 'payout';
  if (p.includes('/coupons')) return 'coupon';
  if (p.includes('/system') || p.includes('/queues')) return 'system';
  return undefined;
}

// Derive severity from path and method
function deriveSeverity(req) {
  const path = req.path.toLowerCase();
  if (
    path.includes('/suspend') ||
    path.includes('/force-logout') ||
    path.includes('/reject') ||
    path.includes('/process') ||
    path.includes('/refunds') ||
    path.includes('/forum-ban') ||
    path.includes('/cancel')
  ) return 'warning';

  if (
    path.includes('/approve') ||
    path.includes('/moderate') ||
    path.includes('/deactivate')
  ) return 'info';

  return 'info';
}

const autoAuditLog = (req, res, next) => {
  // Express 5 (^5.2.1): res.on('finish') fires when response is fully sent.
  // 'finish' is a Node.js http.ServerResponse event — works in both Express 4 and 5.
  res.on('finish', async () => {
    try {
      if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && res.statusCode < 400) {
        const resourceType = deriveResourceType(req.path);
        await AuditLog.create({
          adminId: req.user?._id,
          userId: req.params?.userId || req.body?.userId || undefined,
          action: deriveAction(req),
          resource: resourceType || 'admin',
          resourceId: req.params?.id || req.params?.doctorId || req.params?.postId || req.params?.bookingId || undefined,
          affectedResourceType: resourceType,
          affectedResourceId: req.params?.id || req.params?.doctorId || req.params?.postId || req.params?.bookingId || undefined,
          notes: req.body?.reason || req.body?.notes || req.body?.correctionRequest || '',
          ipAddress: req.ip,
          userAgent: req.headers['user-agent']?.slice(0, 200),
          severity: deriveSeverity(req),
          environment: process.env.NODE_ENV || 'development',
        });
      }
    } catch { /* non-blocking — never fail the request due to audit logging */ }
  });
  next();
};

module.exports = { autoAuditLog, deriveAction, deriveResourceType, deriveSeverity };
