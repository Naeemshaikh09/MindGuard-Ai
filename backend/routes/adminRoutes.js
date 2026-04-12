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
router.get('/users', protect, require2FA, getUsers);
router.get('/recent-activity', protect, require2FA, getRecentActivity);
router.delete('/forum/:postId', protect, require2FA, deleteForumPost);
router.get('/crisis-alerts', protect, require2FA, getCrisisAlerts);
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

// v2 arch: forum moderation queue
router.get('/forum/moderation-queue', protect, require2FA, async (req, res) => {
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

// v2 arch: admin approve/remove forum post from moderation queue
router.put('/forum/:postId/moderate', protect, require2FA, async (req, res) => {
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
router.put('/users/:id/force-logout', protect, require2FA, requireAdminReauth, async (req, res) => {
  try {
    const { isAdmin } = require('../controllers/adminController');
    if (!isAdmin(req)) return res.status(403).json({ success: false, message: 'Admin access required' });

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
router.get('/crisis-spike', protect, require2FA, async (req, res) => {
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
router.get('/bookings', protect, require2FA, async (req, res) => {
  try {
    if (!isAdmin(req)) return res.status(403).json({ success: false, message: 'Admin access required' });

    const Booking = require('../models/Booking');
    const User = require('../models/User');
    const Doctor = require('../models/Doctor');
    const { status, page = 1, search } = req.query;
    const limit = 20;

    // Build base filter
    const filter = {};
    if (status && status !== 'all') filter.status = status;
    else filter.status = { $ne: 'draft' };

    // Search by user displayName or doctor name
    if (search) {
      const [matchingUsers, matchingDoctors] = await Promise.all([
        User.find({ displayName: { $regex: search, $options: 'i' } }).select('_id').lean(),
        Doctor.find({ name: { $regex: search, $options: 'i' } }).select('_id').lean(),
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

// ─── GET /api/admin/worker-status ────────────────────────────────────────────
// Returns last-run timestamp and status for each background job (reads Redis heartbeats)
router.get('/worker-status', protect, requireAdmin, async (req, res) => {
  try {
    const { getJobStatuses } = require('../worker/jobRunner');
    const { JOB_NAMES } = require('../worker/scheduler');
    const statuses = await getJobStatuses(JOB_NAMES);
    return res.json({ success: true, data: { jobs: statuses, workerEnabled: process.env.WORKER_ENABLED !== 'false' } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// ─── User Management Routes ───────────────────────────────────────────────────
// Spec: admin-console/requirements.md — Requirement 4
// MUST be registered BEFORE /:id routes to avoid conflicts
router.get('/users', protect, require2FA, getUsers);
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
    if (action) filter.action = { $regex: action, $options: 'i' };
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

module.exports = router;
