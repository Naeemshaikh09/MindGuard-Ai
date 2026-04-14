const express = require('express');
const router = express.Router();
const { protect, requireAdminReauth, requireAdminRole } = require('../middleware/authMiddleware');
const { require2FA } = require('../controllers/twoFactorController');
const { autoAuditLog } = require('../middleware/autoAuditLog');
const {
  getAdminStats, getUsers, deleteForumPost, getCrisisAlerts,
  getRecentActivity, updateDoctorVerificationLayer, getDoctorVerificationDetail,
  approveLayer1, approveLayer2, approveDoctor, rejectDoctor, requestCorrection,
  isAdmin,
  // New user management
  getUserAdminProfile, suspendUser, unsuspendUser, resetUserPassword,
  verifyUserEmail, verifyUserPhone, getUserNotes, addUserNote, updateUserFeatureFlags,
  // New verification queue
  getVerificationQueue, bulkAssignVerification,
} = require('../controllers/adminController');
const { verifyDoctor, getAdminDoctors } = require('../controllers/doctorController');

// Apply automatic audit logging to all mutating admin routes
router.use(autoAuditLog);

// requireAdmin — role check only, no 2FA gate (safe for read-only overview)
const requireAdmin = (req, res, next) => {
  if (!isAdmin(req)) return res.status(403).json({ success: false, message: 'Admin access required' });
  next();
};

// Stats uses requireAdmin (no 2FA) so overview loads even before 2FA is set up
router.get('/stats', protect, requireAdmin, getAdminStats);
// Standard admin routes — require 2FA token in header
router.get('/recent-activity', protect, require2FA, requireAdminRole(['support_admin', 'super_admin']), getRecentActivity);
router.delete('/forum/:postId', protect, require2FA, requireAdminRole(['moderation_admin', 'super_admin']), deleteForumPost);
router.get('/crisis-alerts', protect, require2FA, requireAdminRole(['support_admin', 'developer_ops', 'super_admin']), getCrisisAlerts);
router.get('/doctors', protect, require2FA, requireAdminRole(['verification_admin', 'super_admin']), getAdminDoctors);

// ─── Signed URL for admin document review (spec: tasks.md 9.2) ───────────────
// MUST be registered BEFORE /:id routes — otherwise Express matches /:id first
// GET /api/admin/doctors/:doctorId/documents/:fieldName
router.get('/doctors/:doctorId/documents/:fieldName', protect, require2FA, requireAdminRole(['verification_admin', 'super_admin']), requireAdminReauth, async (req, res) => {
  try {
    const Doctor = require('../models/Doctor');
    const AuditLog = require('../models/AuditLog');

    const ALLOWED_FIELDS = ['degreeCertificate', 'registrationProof', 'governmentId', 'panCard', 'selfiePhoto'];
    const { doctorId, fieldName } = req.params;

    if (!ALLOWED_FIELDS.includes(fieldName)) {
      return res.status(400).json({ success: false, message: `Invalid document field. Allowed: ${ALLOWED_FIELDS.join(', ')}` });
    }

    const doctor = await Doctor.findById(doctorId).select('documents name email');
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' });

    const publicId = doctor.documents?.[fieldName];
    if (!publicId) {
      return res.status(404).json({ success: false, message: `Document "${fieldName}" has not been uploaded yet.` });
    }

    if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY) {
      return res.status(503).json({ success: false, message: 'Document storage not configured. Set CLOUDINARY_* env vars.' });
    }

    const cloudinary = require('cloudinary').v2;
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
    });

    const expiresAt = Math.floor(Date.now() / 1000) + 900; // 15 minutes
    const resourceType = publicId.includes('/raw/') ? 'raw' : 'image';
    const signedUrl = cloudinary.utils.private_download_url(publicId, '', {
      resource_type: resourceType,
      expires_at: expiresAt,
      attachment: false,
    });

    AuditLog.create({
      userId: req.user._id,
      action: 'doctor_document_accessed',
      resource: 'doctor',
      resourceId: doctorId,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']?.slice(0, 200),
      metadata: { adminId: req.user._id, doctorId, fieldName, doctorName: doctor.name, expiresAt: new Date(expiresAt * 1000).toISOString() },
    }).catch(() => {});

    return res.json({
      success: true,
      data: { signedUrl, fieldName, expiresAt: new Date(expiresAt * 1000).toISOString(), ttlSeconds: 900 },
    });
  } catch (err) {
    return res.status(502).json({ success: false, message: 'Failed to generate document URL. Please retry.' });
  }
});

router.get('/doctors/:id/verification', protect, require2FA, requireAdminRole(['verification_admin', 'super_admin']), getDoctorVerificationDetail);

// Sensitive doctor verification actions — require role + re-authentication
router.put('/doctors/:id/verify', protect, require2FA, requireAdminRole(['verification_admin', 'super_admin']), requireAdminReauth, verifyDoctor);
router.put('/doctors/:id/verification-layer', protect, require2FA, requireAdminRole(['verification_admin', 'super_admin']), requireAdminReauth, updateDoctorVerificationLayer);

// ─── Named 3-layer verification actions (spec: tasks.md 8.2–8.6) ─────────────
router.post('/doctors/:id/approve-layer1', protect, require2FA, requireAdminRole(['verification_admin', 'super_admin']), requireAdminReauth, approveLayer1);
router.post('/doctors/:id/approve-layer2', protect, require2FA, requireAdminRole(['verification_admin', 'super_admin']), requireAdminReauth, approveLayer2);
router.post('/doctors/:id/approve', protect, require2FA, requireAdminRole(['verification_admin', 'super_admin']), requireAdminReauth, approveDoctor);
router.post('/doctors/:id/reject', protect, require2FA, requireAdminRole(['verification_admin', 'super_admin']), requireAdminReauth, rejectDoctor);
router.post('/doctors/:id/request-correction', protect, require2FA, requireAdminRole(['verification_admin', 'super_admin']), requireAdminReauth, requestCorrection);

// v2 arch: forum moderation queue (legacy endpoint — kept for backward compat with old admin UI)
router.get('/forum/moderation-queue', protect, require2FA, requireAdminRole(['moderation_admin', 'super_admin']), async (req, res) => {
  try {
    const ForumPost = require('../models/ForumPost');
    const { status = 'auto_hidden', page = 1 } = req.query;
    const filter = { moderationStatus: status };
    const posts = await ForumPost.find(filter)
      .sort('-createdAt')
      .skip((Number(page) - 1) * 20)
      .limit(20)
      .lean();
    const total = await ForumPost.countDocuments(filter);
    return res.json({ success: true, data: { posts, total } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// v2 arch: admin approve/remove forum post from moderation queue (legacy — kept for backward compat)
router.put('/forum/:postId/moderate', protect, require2FA, requireAdminRole(['moderation_admin', 'super_admin']), async (req, res) => {
  try {
    const ForumPost = require('../models/ForumPost');
    const { action, reason = '' } = req.body; // action: 'approve' | 'remove' | 'escalate'
    const statusMap = { approve: 'approved', remove: 'removed', escalate: 'escalated' };
    const newStatus = statusMap[action];
    if (!newStatus) return res.status(400).json({ success: false, message: 'Invalid action' });

    await ForumPost.findByIdAndUpdate(req.params.postId, {
      moderationStatus: newStatus,
      moderationReason: reason,
    });

    // Notify post author if removed
    if (action === 'remove') {
      const post = await ForumPost.findById(req.params.postId).select('userId').lean();
      if (post?.userId) {
        const { createNotification } = require('../controllers/notificationController');
        createNotification(
          post.userId, 'system', 'Post removed',
          'Your post was removed by our moderation team for violating community guidelines.',
          '/forum'
        ).catch(() => {});
      }
    }

    return res.json({ success: true, message: `Post ${action}d successfully.` });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// v2 arch: force logout a user (increments tokenVersion — invalidates all their sessions)
router.put('/users/:id/force-logout', protect, require2FA, requireAdminRole(['support_admin', 'super_admin']), requireAdminReauth, async (req, res) => {
  try {
    const User = require('../models/User');
    await User.findByIdAndUpdate(req.params.id, { $inc: { tokenVersion: 1 } });

    const { logAdminAction } = require('../middleware/securityLogger');
    logAdminAction(req, 'force_logout', req.params.id);

    return res.json({ success: true, message: 'User sessions invalidated. They will be logged out on next request.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// v2 arch: crisis spike detection — count crisis flags in last 1 hour
router.get('/crisis-spike', protect, require2FA, requireAdminRole(['support_admin', 'developer_ops', 'super_admin']), async (req, res) => {
  try {
    const ChatMessage = require('../models/ChatMessage');
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const count = await ChatMessage.countDocuments({
      crisisFlag: true,
      createdAt: { $gte: oneHourAgo },
    });
    const isSpike = count >= 10;
    return res.json({ success: true, data: { count, isSpike, threshold: 10, window: '1 hour' } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// ─── GET /api/admin/bookings/stats ───────────────────────────────────────────
// Counts by status — used for overview summary card
router.get('/bookings/stats', protect, requireAdmin, async (req, res) => {
  try {
    const Booking = require('../models/Booking');
    const counts = await Booking.aggregate([
      { $match: { status: { $ne: 'draft' } } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);
    const stats = counts.reduce((acc, c) => { acc[c._id] = c.count; return acc; }, {});
    const total = Object.values(stats).reduce((a, b) => Number(a) + Number(b), 0);
    return res.json({ success: true, data: { stats, total } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// ─── GET /api/admin/bookings ──────────────────────────────────────────────────
// Booking overview — status filter, search by user/doctor name, pagination
router.get('/bookings', protect, require2FA, requireAdminRole(['support_admin', 'finance_admin', 'super_admin']), async (req, res) => {
  try {
    const Booking = require('../models/Booking');
    const User = require('../models/User');
    const Doctor = require('../models/Doctor');
    const { status, page = 1, search } = req.query;
    const limit = 20;

    // Build base filter
    const filter = {};
    if (status && status !== 'all') filter.status = status;
    else filter.status = { $ne: 'draft' };

    // Search by user displayName or doctor name — escape regex to prevent ReDoS
    if (search) {
      const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const [matchingUsers, matchingDoctors] = await Promise.all([
        User.find({ displayName: { $regex: safeSearch, $options: 'i' } }).select('_id').lean(),
        Doctor.find({ name: { $regex: safeSearch, $options: 'i' } }).select('_id').lean(),
      ]);
      const userIds = matchingUsers.map(u => u._id);
      const doctorIds = matchingDoctors.map(d => d._id);
      filter.$or = [
        ...(userIds.length ? [{ userId: { $in: userIds } }] : []),
        ...(doctorIds.length ? [{ doctorId: { $in: doctorIds } }] : []),
      ];
      if (!filter.$or.length) {
        return res.json({ success: true, data: { bookings: [], total: 0, page: 1, totalPages: 0 } });
      }
    }

    const [bookings, total] = await Promise.all([
      Booking.find(filter)
        .sort('-createdAt')
        .skip((Number(page) - 1) * limit)
        .limit(limit)
        .populate('userId', 'displayName')
        .populate('doctorId', 'name category')
        .lean(),
      Booking.countDocuments(filter),
    ]);

    return res.json({ success: true, data: { bookings, total, page: Number(page), totalPages: Math.ceil(total / limit) } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// ─── GET /api/admin/analytics ────────────────────────────────────────────────
// Platform-wide analytics for admin console overview dashboard.
// Returns aggregated metrics — never individual user data.
router.get('/analytics', protect, require2FA, requireAdminRole(['support_admin', 'developer_ops', 'super_admin']), async (req, res) => {
  const { getAdminPlatformAnalytics } = require('../controllers/analyticsController');
  return getAdminPlatformAnalytics(req, res);
});

// ─── GET /api/admin/worker-status ────────────────────────────────────────────
// Returns last-run timestamp, status, duration, and lock state for each background job.
// Also returns global worker heartbeat age and summary counts.
router.get('/worker-status', protect, require2FA, requireAdminRole(['developer_ops', 'super_admin']), async (req, res) => {
  try {
    const { getJobStatuses } = require('../worker/jobRunner');
    const { JOB_NAMES } = require('../worker/scheduler');
    const statuses = await getJobStatuses(JOB_NAMES);

    // Global worker heartbeat — written every 5 min by worker/index.js
    let workerHeartbeat = null;
    let workerHeartbeatAgeSeconds = null;
    let workerAlive = false;
    try {
      const redis = require('../utils/redisClient');
      const hb = await redis.get('worker:heartbeat');
      if (hb) {
        workerHeartbeat = hb;
        workerHeartbeatAgeSeconds = Math.floor((Date.now() - new Date(hb).getTime()) / 1000);
        workerAlive = workerHeartbeatAgeSeconds < 15 * 60; // alive if heartbeat < 15 min old
      }
    } catch { /* Redis unavailable */ }

    // Summary counts across all jobs
    const jobList = Object.values(statuses);
    const summary = {
      total: jobList.length,
      ok: jobList.filter(j => j.status === 'ok').length,
      failed: jobList.filter(j => j.status === 'failed').length,
      never_run: jobList.filter(j => j.status === 'never_run').length,
      skipped_overlap: jobList.filter(j => j.status === 'skipped_overlap').length,
    };

    return res.json({
      success: true,
      data: {
        worker: {
          enabled: process.env.WORKER_ENABLED !== 'false',
          alive: workerAlive,
          lastHeartbeat: workerHeartbeat,
          heartbeatAgeSeconds: workerHeartbeatAgeSeconds,
        },
        summary,
        jobs: statuses,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// ─── User Management Routes ───────────────────────────────────────────────────
// Spec: admin-console/requirements.md — Requirement 4
// MUST be registered BEFORE /:id routes to avoid conflicts
router.get('/users', protect, require2FA, requireAdminRole(['support_admin', 'super_admin']), getUsers);
router.get('/users/:id', protect, require2FA, requireAdminRole(['support_admin', 'super_admin']), getUserAdminProfile);
router.post('/users/:id/suspend', protect, require2FA, requireAdminRole(['support_admin', 'super_admin']), requireAdminReauth, suspendUser);
router.post('/users/:id/unsuspend', protect, require2FA, requireAdminRole(['support_admin', 'super_admin']), requireAdminReauth, unsuspendUser);
router.post('/users/:id/reset-password', protect, require2FA, requireAdminRole(['support_admin', 'super_admin']), resetUserPassword);
router.post('/users/:id/verify-email', protect, require2FA, requireAdminRole(['support_admin', 'super_admin']), verifyUserEmail);
router.post('/users/:id/verify-phone', protect, require2FA, requireAdminRole(['support_admin', 'super_admin']), verifyUserPhone);
router.get('/users/:id/notes', protect, require2FA, requireAdminRole(['support_admin', 'super_admin']), getUserNotes);
router.post('/users/:id/notes', protect, require2FA, requireAdminRole(['support_admin', 'super_admin']), addUserNote);
router.put('/users/:id/feature-flags', protect, require2FA, requireAdminRole(['super_admin']), updateUserFeatureFlags);

// ─── Verification Queue Routes ────────────────────────────────────────────────
// Spec: admin-console/requirements.md — Requirement 3
// MUST be registered BEFORE /:id routes
router.get('/doctors/verification-queue', protect, require2FA, requireAdminRole(['verification_admin', 'super_admin']), getVerificationQueue);
router.post('/doctors/bulk-assign', protect, require2FA, requireAdminRole(['verification_admin', 'super_admin']), bulkAssignVerification);

// ─── Audit Log Routes ─────────────────────────────────────────────────────────
// Spec: admin-console/requirements.md — Requirement 11
// On-demand only — no polling. super_admin only.
router.get('/audit', protect, require2FA, requireAdminRole(['super_admin']), async (req, res) => {
  try {
    const AuditLog = require('../models/AuditLog');
    const { page = 1, action, resource, adminId, severity } = req.query;
    const limit = 20;
    const filter = {};
    if (action) filter.action = { $regex: action.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    if (resource) filter.affectedResourceType = resource;
    if (adminId) filter.adminId = adminId;
    if (severity) filter.severity = severity;

    const [logs, total] = await Promise.all([
      AuditLog.find(filter)
        .sort({ createdAt: -1 })
        .skip((Number(page) - 1) * limit)
        .limit(limit)
        .lean(),
      AuditLog.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      data: { logs, total, page: Number(page), totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// ─── SSE Alert Stream ─────────────────────────────────────────────────────────
// Spec: admin-console/requirements.md — Requirement 2.4, 13.8
// EventSource doesn't support custom headers — token validated from query param
router.get('/alerts/stream', async (req, res) => {
  const { registerClient, removeClient } = require('../utils/adminAlertStream');
  const jwt = require('jsonwebtoken');
  const User = require('../models/User');

  // Validate token from query param (EventSource can't send Authorization header)
  const token = req.query.token;
  if (!token) return res.status(401).json({ success: false, message: 'Token required' });

  let user;
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    user = await User.findById(decoded.id).select('role twoFactorEnabled lastActiveAt tokenVersion');
    if (!user) return res.status(401).end();
    // tokenVersion check
    if (decoded.tokenVersion !== undefined && decoded.tokenVersion !== (user.tokenVersion || 0)) {
      return res.status(401).end();
    }
    const ADMIN_ROLES = new Set(['admin', 'super_admin', 'verification_admin', 'support_admin', 'moderation_admin', 'finance_admin', 'developer_ops', 'developer']);
    if (!ADMIN_ROLES.has(user.role)) return res.status(403).end();
  } catch {
    return res.status(401).end();
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  res.write(`data: ${JSON.stringify({ type: 'connected', message: 'Admin alert stream connected' })}\n\n`);

  const adminId = user._id.toString();
  registerClient(adminId, res);

  const heartbeat = setInterval(() => {
    try { res.write(': heartbeat\n\n'); } catch { clearInterval(heartbeat); }
  }, 30000);

  req.on('close', () => {
    clearInterval(heartbeat);
    removeClient(adminId);
  });
});

// ─── Booking Admin Actions ────────────────────────────────────────────────────
// Spec: admin-console/requirements.md — Requirement 5
// IMPORTANT: specific routes (in-progress, stats) MUST come BEFORE /:id parameterized routes
router.get('/bookings/in-progress', protect, require2FA, requireAdminRole(['support_admin', 'super_admin']), async (req, res) => {
  try {
    const Booking = require('../models/Booking');
    const bookings = await Booking.find({ status: 'in_progress' })
      .populate('userId', 'displayName').populate('doctorId', 'name').lean();
    return res.json({ success: true, data: { bookings } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/bookings/:id', protect, require2FA, requireAdminRole(['support_admin', 'finance_admin', 'super_admin']), async (req, res) => {
  try {
    const Booking = require('../models/Booking');
    const booking = await Booking.findById(req.params.id)
      .populate('userId', 'displayName email')
      .populate('doctorId', 'name category email')
      .lean();
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    return res.json({ success: true, data: { booking } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/bookings/:id/cancel', protect, require2FA, requireAdminRole(['support_admin', 'finance_admin', 'super_admin']), requireAdminReauth, async (req, res) => {
  try {
    const Booking = require('../models/Booking');
    const { reason } = req.body;
    if (!reason || !reason.trim()) return res.status(400).json({ success: false, message: 'Cancellation reason is required.' });

    const booking = await Booking.findByIdAndUpdate(req.params.id,
      { status: 'cancelled', cancelledBy: 'admin', cancellationReason: reason, cancelledAt: new Date() },
      { new: true }
    ).populate('userId', 'displayName').populate('doctorId', 'name');
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });

    // Notify both parties
    const { createNotification } = require('../controllers/notificationController');
    createNotification(booking.userId._id, 'system', 'Booking Cancelled', `Your booking has been cancelled by admin. Reason: ${reason}`, '/bookings').catch(() => {});

    return res.json({ success: true, message: 'Booking cancelled.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/bookings/:id/mark-no-show', protect, require2FA, requireAdminRole(['support_admin', 'super_admin']), async (req, res) => {
  try {
    const Booking = require('../models/Booking');
    const { party = 'user' } = req.body; // 'user' or 'doctor'
    await Booking.findByIdAndUpdate(req.params.id, { status: 'no_show' });
    return res.json({ success: true, message: `Marked as no-show (${party}).` });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/bookings/:id/resend-confirmation', protect, require2FA, requireAdminRole(['support_admin', 'super_admin']), async (req, res) => {
  try {
    const Booking = require('../models/Booking');
    const booking = await Booking.findById(req.params.id).populate('userId', 'displayName').lean();
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    const { createNotification } = require('../controllers/notificationController');
    createNotification(booking.userId._id, 'booking_confirmed', 'Booking Confirmed', `Your session on ${booking.date} at ${booking.time} is confirmed.`, `/bookings/${booking._id}`).catch(() => {});
    return res.json({ success: true, message: 'Confirmation resent.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// ─── Moderation Admin Actions ─────────────────────────────────────────────────
// Spec: admin-console/requirements.md — Requirement 6
router.get('/moderation/queue', protect, require2FA, requireAdminRole(['moderation_admin', 'super_admin']), async (req, res) => {
  try {
    const ForumPost = require('../models/ForumPost');
    const { page = 1 } = req.query;
    const limit = 20;
    const filter = { moderationStatus: { $in: ['auto_hidden', 'under_review', 'escalated'] } };

    // Severity sort: escalated first, then auto_hidden, then under_review; within each by reportCount desc
    const posts = await ForumPost.find(filter)
      .sort({ moderationStatus: -1, reportCount: -1, createdAt: -1 })
      .skip((Number(page) - 1) * limit)
      .limit(limit)
      .lean();
    const total = await ForumPost.countDocuments(filter);
    return res.json({ success: true, data: { posts, total, page: Number(page), totalPages: Math.ceil(total / limit) } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.put('/moderation/:postId/action', protect, require2FA, requireAdminRole(['moderation_admin', 'super_admin']), async (req, res) => {
  try {
    const ForumPost = require('../models/ForumPost');
    const { pushAdminAlert } = require('../utils/adminAlertStream');
    const { action, reason = '' } = req.body;
    const statusMap = { approve: 'approved', remove: 'removed', escalate: 'escalated' };
    const newStatus = statusMap[action];
    if (!newStatus) return res.status(400).json({ success: false, message: 'Invalid action. Use: approve, remove, escalate' });
    if ((action === 'remove' || action === 'escalate') && !reason.trim()) {
      return res.status(400).json({ success: false, message: 'Reason is required for remove/escalate actions.' });
    }

    const post = await ForumPost.findByIdAndUpdate(req.params.postId,
      { moderationStatus: newStatus, moderationReason: reason },
      { new: true }
    );
    if (!post) return res.status(404).json({ success: false, message: 'Post not found' });

    if (action === 'remove') {
      const { createNotification } = require('../controllers/notificationController');
      createNotification(post.userId, 'system', 'Post Removed', 'Your post was removed for violating community guidelines.', '/forum').catch(() => {});
    }
    if (action === 'escalate') {
      pushAdminAlert({ type: 'moderation_escalated', title: 'Post Escalated', message: `Post escalated for review`, severity: 'warning', resourceType: 'forum_post', resourceId: post._id.toString() });
    }
    return res.json({ success: true, message: `Post ${action}d.` });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/moderation/:postId/warn-user', protect, require2FA, requireAdminRole(['moderation_admin', 'super_admin']), async (req, res) => {
  try {
    const ForumPost = require('../models/ForumPost');
    const post = await ForumPost.findById(req.params.postId).select('userId').lean();
    if (!post) return res.status(404).json({ success: false, message: 'Post not found' });
    const { createNotification } = require('../controllers/notificationController');
    await createNotification(post.userId, 'system', 'Community Warning', 'Your recent post violated our community guidelines. Repeated violations may result in a posting ban.', '/forum');
    return res.json({ success: true, message: 'Warning sent to user.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/moderation/:userId/forum-ban', protect, require2FA, requireAdminRole(['moderation_admin', 'super_admin']), requireAdminReauth, async (req, res) => {
  try {
    const User = require('../models/User');
    const { reason = '' } = req.body;
    if (!reason.trim()) return res.status(400).json({ success: false, message: 'Ban reason is required.' });
    const banUntil = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await User.findByIdAndUpdate(req.params.userId, { forumBannedUntil: banUntil });
    return res.json({ success: true, message: '7-day forum ban applied.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// ─── Finance Admin Routes ─────────────────────────────────────────────────────
// Spec: admin-console/requirements.md — Requirement 9
router.get('/finance/revenue', protect, require2FA, requireAdminRole(['finance_admin', 'super_admin']), async (req, res) => {
  try {
    const Booking = require('../models/Booking');
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

    const [allTime, thisMonth, lastMonth, refunds] = await Promise.all([
      Booking.aggregate([{ $match: { status: 'completed', paymentStatus: 'paid' } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
      Booking.aggregate([{ $match: { status: 'completed', paymentStatus: 'paid', createdAt: { $gte: startOfMonth } } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
      Booking.aggregate([{ $match: { status: 'completed', paymentStatus: 'paid', createdAt: { $gte: startOfLastMonth, $lte: endOfLastMonth } } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
      Booking.aggregate([{ $match: { paymentStatus: 'refunded' } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
    ]);

    const gross = allTime[0]?.total || 0;
    const commission = Math.round(gross * 0.2);
    const netDoctors = Math.round(gross * 0.8);
    const totalRefunds = refunds[0]?.total || 0;

    return res.json({
      success: true,
      data: {
        grossAllTime: gross,
        commissionAllTime: commission,
        netDoctorsAllTime: netDoctors,
        totalRefunds,
        netPlatformRevenue: commission - totalRefunds,
        grossThisMonth: thisMonth[0]?.total || 0,
        commissionThisMonth: Math.round((thisMonth[0]?.total || 0) * 0.2),
        grossLastMonth: lastMonth[0]?.total || 0,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/finance/payouts', protect, require2FA, requireAdminRole(['finance_admin', 'super_admin']), async (req, res) => {
  try {
    const Doctor = require('../models/Doctor');
    const doctors = await Doctor.find({ 'payoutLedger.pendingPayout': { $gt: 0 } })
      .select('name category payoutLedger payoutStatus bankDetails.accountName bankDetails.accountNumber')
      .lean();
    return res.json({ success: true, data: { doctors } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/finance/payouts/:doctorId/process', protect, require2FA, requireAdminRole(['finance_admin', 'super_admin']), requireAdminReauth, async (req, res) => {
  try {
    const Doctor = require('../models/Doctor');
    const AuditLog = require('../models/AuditLog');
    const { maskBankAccount } = require('../utils/maskPII');
    const doctor = await Doctor.findById(req.params.doctorId);
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' });

    const amount = doctor.payoutLedger.pendingPayout;
    if (amount <= 0) return res.status(400).json({ success: false, message: 'No pending payout.' });

    // Mask bank account — never expose full number (spec Property 10)
    const maskedAccount = maskBankAccount(doctor.bankDetails?.accountNumber || '');

    doctor.payoutLedger.completedPayout = (doctor.payoutLedger.completedPayout || 0) + amount;
    doctor.payoutLedger.pendingPayout = 0;
    doctor.payoutLedger.lastPayoutDate = new Date();
    doctor.payoutLedger.lastPayoutAmount = amount;
    doctor.payoutStatus = 'paid';
    await doctor.save();

    // Audit trail — required for finance compliance
    AuditLog.create({
      adminId: req.user._id,
      action: 'payout_processed',
      resource: 'doctor',
      resourceId: doctor._id.toString(),
      affectedResourceType: 'doctor',
      affectedResourceId: doctor._id.toString(),
      notes: `Payout of ₹${amount} processed. Account: ${maskedAccount}`,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']?.slice(0, 200),
      severity: 'info',
      environment: process.env.NODE_ENV || 'development',
    }).catch(() => {});

    return res.json({ success: true, message: `Payout of ₹${amount} processed.`, data: { amount, maskedAccount } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/finance/refunds/:bookingId', protect, require2FA, requireAdminRole(['finance_admin', 'super_admin']), async (req, res) => {
  try {
    const Booking = require('../models/Booking');
    const { reason = '' } = req.body;
    if (!reason.trim()) return res.status(400).json({ success: false, message: 'Refund reason is required.' });
    const booking = await Booking.findByIdAndUpdate(req.params.bookingId,
      { paymentStatus: 'refunded', cancellationReason: reason },
      { new: true }
    );
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    return res.json({ success: true, message: 'Refund initiated.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/finance/coupons', protect, require2FA, requireAdminRole(['finance_admin', 'super_admin']), async (req, res) => {
  try {
    const Coupon = require('../models/Coupon');
    const coupons = await Coupon.find().sort('-createdAt').lean();
    return res.json({ success: true, data: { coupons } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.put('/finance/coupons/:id/deactivate', protect, require2FA, requireAdminRole(['finance_admin', 'super_admin']), async (req, res) => {
  try {
    const Coupon = require('../models/Coupon');
    await Coupon.findByIdAndUpdate(req.params.id, { isActive: false });
    return res.json({ success: true, message: 'Coupon deactivated.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// ─── System Health Routes ─────────────────────────────────────────────────────
// Spec: admin-console/requirements.md — Requirement 10
router.get('/system/health', protect, require2FA, requireAdminRole(['developer_ops', 'super_admin']), async (req, res) => {
  try {
    const mongoose = require('mongoose');
    const components = {};

    // MongoDB
    components.mongodb = mongoose.connection.readyState === 1 ? 'healthy' : 'degraded';

    // Redis
    if (process.env.REDIS_URL) {
      try {
        const redis = require('../utils/redisClient');
        const pong = await Promise.race([redis.ping(), new Promise((_, r) => setTimeout(() => r(new Error('timeout')), 2000))]);
        components.redis = pong === 'PONG' ? 'healthy' : 'degraded';
      } catch { components.redis = 'down'; }
    } else {
      components.redis = 'skipped';
    }

    // API server (self)
    components.api = 'healthy';

    const allHealthy = Object.values(components).every(s => s === 'healthy' || s === 'skipped');
    const status = allHealthy ? 'healthy' : Object.values(components).some(s => s === 'down') ? 'down' : 'degraded';

    return res.json({ success: true, data: { status, components, uptime: Math.floor(process.uptime()), timestamp: new Date().toISOString() } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/system/version', protect, require2FA, requireAdminRole(['developer_ops', 'super_admin']), (req, res) => {
  const pkg = require('../package.json');
  return res.json({
    success: true,
    data: {
      backendVersion: pkg.version,
      nodeEnv: process.env.NODE_ENV,
      uptime: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  });
});

// ─── Notification Stats Route ─────────────────────────────────────────────────
// Spec: admin-console/requirements.md — Requirement 8
router.get('/stats/notifications', protect, require2FA, requireAdminRole(['support_admin', 'developer_ops', 'super_admin']), async (req, res) => {
  try {
    const Notification = require('../models/Notification');
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const [total24h, byType] = await Promise.all([
      Notification.countDocuments({ createdAt: { $gte: oneDayAgo } }),
      Notification.aggregate([
        { $match: { createdAt: { $gte: oneDayAgo } } },
        { $group: { _id: '$type', count: { $sum: 1 } } },
      ]),
    ]);
    return res.json({ success: true, data: { total24h, byType } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
