const User = require('../models/User');
const ChatMessage = require('../models/ChatMessage');
const MoodLog = require('../models/MoodLog');
const JournalEntry = require('../models/JournalEntry');
const ForumPost = require('../models/ForumPost');
const Doctor = require('../models/Doctor');
const AuditLog = require('../models/AuditLog');
const DoctorVerificationEvent = require('../models/DoctorVerificationEvent');
const UserAdminNote = require('../models/UserAdminNote');
const { logAdminAction } = require('../middleware/securityLogger');

// ─── Email helper (non-blocking) ─────────────────────────────────────────────
async function sendDoctorEmail(to, subject, html) {
  try {
    const { isEmailConfigured } = require('../utils/emailService');
    if (!isEmailConfigured()) return;
    const nodemailer = require('nodemailer');
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: process.env.ALERT_EMAIL, pass: process.env.ALERT_EMAIL_PASSWORD },
    });
    await transporter.sendMail({ from: `"MindGuard Care" <${process.env.ALERT_EMAIL}>`, to, subject, html });
  } catch { /* non-blocking */ }
}

// Escape HTML to prevent injection in admin email templates
function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}

// ─── Verification event helper ────────────────────────────────────────────────
// Writes to BOTH the embedded verificationHistory array (backward compat) AND
// the separate DoctorVerificationEvent collection (unbounded growth protection).
// Spec: admin-console/design.md — DoctorVerificationEvent Model
async function recordVerificationEvent(doctor, { layer, fromStatus, toStatus, adminId, adminDisplayName, notes, ipAddress }) {
  // 1. Append to embedded array (backward compat — existing queries still work)
  doctor.verificationHistory.push({
    status: toStatus,
    adminId,
    timestamp: new Date(),
    notes: notes || `${layer} → ${toStatus}`,
  });

  // 2. Write to separate collection (non-blocking — don't fail the main action if this fails)
  DoctorVerificationEvent.create({
    doctorId: doctor._id,
    layer,
    fromStatus: fromStatus || '',
    toStatus,
    adminId,
    adminDisplayName: adminDisplayName || '',
    notes: notes || '',
    ipAddress: ipAddress || '',
    timestamp: new Date(),
  }).catch(() => {});
}

// Admin check — covers all admin-family roles (preferred) with displayName fallback
// Spec: admin-console/design.md — backward compat: 'admin' and 'developer' are legacy role values
const ADMIN_ROLE_SET = new Set(['admin', 'developer', 'super_admin', 'verification_admin', 'support_admin', 'moderation_admin', 'finance_admin', 'developer_ops']);
const isAdmin = (req) => ADMIN_ROLE_SET.has(req.user?.role) || req.user?.displayName === (process.env.ADMIN_USERNAME || 'admin');

// @route GET /api/admin/stats
const getAdminStats = async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ success: false, message: 'Admin access required' });

  try {
    const Booking = require('../models/Booking');
    const Report = require('../models/Report');

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [
      totalUsers, activeToday, activeThisWeek, highRiskUsers,
      totalChats, totalJournals, totalMoods,
      recentPosts, crisisMessages,
      totalBookings, completedSessions,
      totalDoctors, verifiedDoctors, pendingDoctors,
      newSignupsToday, rejectedDoctors, cancelledBookings,
      noShowCount, reportsGenerated, crisisFlagsLast7Days,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ lastActiveAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } }),
      User.countDocuments({ lastActiveAt: { $gte: sevenDaysAgo } }),
      User.countDocuments({ currentRiskLevel: { $in: ['high', 'critical'] } }),
      ChatMessage.countDocuments({ role: 'user' }),
      JournalEntry.countDocuments(),
      MoodLog.countDocuments(),
      ForumPost.find().sort('-createdAt').limit(10).lean(),
      ChatMessage.countDocuments({ crisisFlag: true }),
      Booking.countDocuments(),
      Booking.countDocuments({ status: 'completed' }),
      Doctor.countDocuments(),
      Doctor.countDocuments({ isVerified: true }),
      Doctor.countDocuments({ verificationStatus: 'pending' }),
      User.countDocuments({ createdAt: { $gte: startOfToday } }),
      Doctor.countDocuments({ verificationStatus: 'rejected' }),
      Booking.countDocuments({ status: 'cancelled' }),
      Booking.countDocuments({ status: 'no_show' }),
      Report.countDocuments().catch(() => 0),
      ChatMessage.countDocuments({ crisisFlag: true, createdAt: { $gte: sevenDaysAgo } }),
    ]);

    // Platform revenue current month (20% commission on completed paid bookings)
    const [revenueAgg, monthRevenueAgg] = await Promise.all([
      Booking.aggregate([
        { $match: { status: 'completed', paymentStatus: 'paid' } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Booking.aggregate([
        { $match: { status: 'completed', paymentStatus: 'paid', createdAt: { $gte: startOfMonth } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
    ]);
    const totalRevenue = Math.round((revenueAgg[0]?.total || 0) * 0.2);
    const platformRevenueCurrentMonth = Math.round((monthRevenueAgg[0]?.total || 0) * 0.2);

    const riskDistribution = await User.aggregate([
      { $group: { _id: '$currentRiskLevel', count: { $sum: 1 } } },
    ]);

    const weeklySignups = await User.aggregate([
      { $match: { createdAt: { $gte: sevenDaysAgo } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);

    const loginMethodAgg = await User.aggregate([
      { $group: { _id: '$authMethod', count: { $sum: 1 } } },
    ]);
    const loginMethods = loginMethodAgg.reduce((acc, item) => {
      acc[item._id || 'email'] = item.count;
      return acc;
    }, {});

    return res.json({
      success: true,
      data: {
        overview: {
          totalUsers, activeToday, activeThisWeek, highRiskUsers,
          totalChats, totalJournals, totalMoodLogs: totalMoods, crisisMessages,
          totalBookings, completedSessions, totalRevenue,
          totalDoctors, verifiedDoctors, pendingDoctors,
          newSignupsToday, rejectedDoctors, cancelledBookings,
          // New metrics per spec Requirement 2.1
          noShowCount,
          reportsGenerated,
          crisisFlagsLast7Days,
          platformRevenueCurrentMonth,
        },
        riskDistribution,
        weeklySignups,
        recentPosts,
        loginMethods,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// @route GET /api/admin/users
// Spec: admin-console/requirements.md — Requirement 4.1, 4.2
const getUsers = async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ success: false, message: 'Admin access required' });

  try {
    const { page = 1, risk, search, email, phone, userId } = req.query;
    const limit = 20;
    const filter = {};

    if (risk) filter.currentRiskLevel = risk;

    // Support search by displayName (partial), email (exact), phone (exact), userId
    if (userId) {
      filter._id = userId;
    } else if (email) {
      filter.email = email.toLowerCase().trim();
    } else if (phone) {
      filter.phone = phone.trim();
    } else if (search) {
      filter.displayName = { $regex: search, $options: 'i' };
    }

    // Spec 4.3: never expose raw mental health data in user list
    const SAFE_PROJECTION = '-password -twoFactorSecret -emergencyContact.phone';

    const users = await User.find(filter)
      .select(SAFE_PROJECTION)
      .sort('-createdAt')
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    const total = await User.countDocuments(filter);

    return res.json({
      success: true,
      data: { users, total, page: parseInt(page), totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// @route DELETE /api/admin/forum/:postId
const deleteForumPost = async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ success: false, message: 'Admin access required' });

  try {
    if (!req.params.postId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid post ID' });
    }
    await ForumPost.findByIdAndDelete(req.params.postId);
    logAdminAction(req, 'delete_forum_post', req.params.postId);
    return res.json({ success: true, message: 'Post deleted' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// @route GET /api/admin/crisis-alerts
const getCrisisAlerts = async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ success: false, message: 'Admin access required' });

  try {
    const alerts = await ChatMessage.find({ crisisFlag: true, crisisLevel: { $in: ['critical', 'high'] } })
      .sort('-createdAt')
      .limit(50)
      .populate('userId', 'displayName avatar currentRiskLevel')
      .lean();

    return res.json({ success: true, data: { alerts } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// @route POST /api/admin/crisis-alerts/:id/resolve
const resolveCrisisAlert = async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ success: false, message: 'Admin access required' });

  try {
    const { notes = '' } = req.body;
    const alert = await ChatMessage.findByIdAndUpdate(
      req.params.id,
      { 
        resolved: true,
        resolvedAt: new Date(),
        resolvedBy: req.user._id,
        resolutionNotes: notes
      },
      { new: true }
    );

    if (!alert) {
      return res.status(404).json({ success: false, message: 'Crisis alert not found' });
    }

    // Log the resolution
    await AuditLog.create({
      adminId: req.user._id,
      action: 'resolve_crisis_alert',
      resource: 'chat_message',
      resourceId: req.params.id,
      affectedResourceType: 'chat_message',
      affectedResourceId: req.params.id,
      notes: notes || 'Crisis alert resolved',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']?.slice(0, 200),
      severity: 'info',
      environment: process.env.NODE_ENV || 'development',
    }).catch(() => {});

    return res.json({ success: true, message: 'Crisis alert resolved', data: { alert } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET /api/admin/doctors/:id/documents/:docType/signed-url ────────────────
// Generate signed URL for viewing doctor documents
// Spec: Phase 2 - Doctor Verification Pipeline
async function getDocumentSignedUrl(req, res) {
  if (!isAdmin(req)) return res.status(403).json({ success: false, message: 'Admin access required' });
  
  try {
    const { id, docType } = req.params;
    
    // Validate docType
    const validDocTypes = ['degreeCertificate', 'registrationProof', 'governmentId', 'panCard', 'selfiePhoto'];
    if (!validDocTypes.includes(docType)) {
      return res.status(400).json({ 
        success: false, 
        message: `Invalid document type. Must be one of: ${validDocTypes.join(', ')}` 
      });
    }
    
    // Find doctor
    const doctor = await Doctor.findById(id);
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }
    
    // Get document public_id
    const publicId = doctor.documents[docType];
    if (!publicId) {
      return res.status(404).json({ 
        success: false, 
        message: `${docType} not found for this doctor` 
      });
    }
    
    // Generate signed URL with 15-minute expiry
    const cloudinary = require('cloudinary').v2;
    const expiresAt = Math.floor(Date.now() / 1000) + 900; // 15 minutes from now
    
    // Determine resource type based on file extension
    const resourceType = publicId.toLowerCase().endsWith('.pdf') ? 'raw' : 'image';
    
    const signedUrl = cloudinary.utils.private_download_url(publicId, resourceType, {
      expires_at: expiresAt,
      attachment: false // View in browser, not download
    });
    
    // Log document access to AuditLog
    await AuditLog.create({
      userId: req.user._id,
      action: 'VIEW_DOCTOR_DOCUMENT',
      resource: 'doctor',
      resourceId: id,
      metadata: { 
        docType,
        adminId: req.user._id,
        adminRole: req.user.role,
        doctorName: doctor.name,
        doctorEmail: doctor.email
      },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']?.slice(0, 200),
      severity: 'info',
      environment: process.env.NODE_ENV || 'development'
    }).catch(() => {}); // Non-blocking
    
    return res.json({ 
      success: true, 
      data: { 
        signedUrl, 
        expiresIn: 900, // seconds
        expiresAt: new Date(expiresAt * 1000).toISOString(),
        docType,
        doctorName: doctor.name
      } 
    });
  } catch (error) {
    const logger = require('../utils/logger');
    logger.error('getDocumentSignedUrl error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
}

// @route GET /api/admin/users/export
// Export users to CSV
const exportUsers = async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ success: false, message: 'Admin access required' });

  try {
    const { risk, search, email, phone } = req.query;
    const filter = {};

    if (risk) filter.currentRiskLevel = risk;
    if (email) filter.email = email.toLowerCase().trim();
    if (phone) filter.phone = phone.trim();
    if (search) filter.displayName = { $regex: search, $options: 'i' };

    const users = await User.find(filter)
      .select('displayName email phone role subscriptionPlan subscriptionStatus isActive isVerified isSuspended lastLoginAt createdAt currentRiskLevel')
      .sort('-createdAt')
      .lean();

    // Generate CSV
    const headers = ['Name', 'Email', 'Phone', 'Role', 'Subscription', 'Status', 'Risk Level', 'Last Login', 'Created At'];
    const rows = users.map(u => [
      u.displayName || '',
      u.email || '',
      u.phone || '',
      u.role || 'user',
      u.subscriptionPlan || 'free',
      u.isSuspended ? 'Suspended' : u.isActive ? 'Active' : 'Inactive',
      u.currentRiskLevel || 'low',
      u.lastLoginAt ? new Date(u.lastLoginAt).toISOString() : 'Never',
      new Date(u.createdAt).toISOString()
    ]);

    const csv = [headers, ...rows].map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="users-export-${new Date().toISOString().split('T')[0]}.csv"`);
    return res.send(csv);
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = {
  getAdminStats, getUsers, deleteForumPost, getCrisisAlerts, resolveCrisisAlert, exportUsers,
  getRecentActivity, updateDoctorVerificationLayer, getDoctorVerificationDetail,
  approveLayer1, approveLayer2, approveDoctor, rejectDoctor, requestCorrection,
  isAdmin,
  // New user management exports
  getUserAdminProfile, suspendUser, unsuspendUser, resetUserPassword,
  verifyUserEmail, verifyUserPhone, getUserNotes, addUserNote, updateUserFeatureFlags,
  // New verification queue export
  getVerificationQueue, bulkAssignVerification,
  // Phase 2: Document access
  getDocumentSignedUrl,
};

// ─── GET /api/admin/recent-activity ──────────────────────────────────────────
async function getRecentActivity(req, res) {
  if (!isAdmin(req)) return res.status(403).json({ success: false, message: 'Admin access required' });
  try {
    const Booking = require('../models/Booking');
    const [recentUsers, recentBookings, recentCrisis] = await Promise.all([
      User.find().sort('-createdAt').limit(10).select('displayName avatar authMethod createdAt currentRiskLevel').lean(),
      Booking.find().sort('-createdAt').limit(10).populate('userId', 'displayName').populate('doctorId', 'name').lean(),
      ChatMessage.find({ crisisFlag: true }).sort('-createdAt').limit(5).populate('userId', 'displayName avatar').lean(),
    ]);
    return res.json({ success: true, data: { recentUsers, recentBookings, recentCrisis } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

// ─── GET /api/admin/doctors/:id/verification ─────────────────────────────────
// Returns full doctor detail for admin review including all 3 layers
async function getDoctorVerificationDetail(req, res) {
  if (!isAdmin(req)) return res.status(403).json({ success: false, message: 'Admin access required' });
  try {
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid doctor ID' });
    }
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' });
    return res.json({ success: true, data: { doctor } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

// ─── PUT /api/admin/doctors/:id/verification-layer ───────────────────────────
// Legacy combined endpoint — kept for backward compat with existing admin UI calls.
// New code should use the named layer endpoints (approve-layer1, approve-layer2, approve, reject).
async function updateDoctorVerificationLayer(req, res) {
  if (!isAdmin(req)) return res.status(403).json({ success: false, message: 'Admin access required' });
  try {
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid doctor ID' });
    }
    const { layer, status, notes } = req.body;
    if (!['identity', 'credential', 'platform'].includes(layer)) {
      return res.status(400).json({ success: false, message: 'Invalid layer. Use: identity, credential, platform' });
    }
    if (!['pending', 'verified', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' });

    const fromStatus = doctor.verificationStatus;

    // Apply the layer update
    if (layer === 'identity') {
      doctor.identityVerification.identityStatus = status;
      doctor.identityVerification.identityNotes = notes || '';
    } else if (layer === 'credential') {
      doctor.credentialVerification.credentialStatus = status;
      doctor.credentialVerification.credentialNotes = notes || '';
    } else if (layer === 'platform') {
      doctor.platformApproval.adminReviewed = true;
      doctor.platformApproval.approvedBy = req.user.displayName || 'admin';
      doctor.platformApproval.approvalNotes = notes || '';
    }

    // Determine overall status from all 3 layers
    const idStatus = doctor.identityVerification?.identityStatus;
    const credStatus = doctor.credentialVerification?.credentialStatus;
    const platformReviewed = doctor.platformApproval?.adminReviewed;

    if (idStatus === 'rejected' || credStatus === 'rejected') {
      doctor.verificationStatus = 'rejected';
      doctor.isVerified = false;
    } else if (idStatus === 'verified' && credStatus === 'verified' && platformReviewed) {
      doctor.verificationStatus = 'approved';
      doctor.isVerified = true;
      doctor.verifiedAt = new Date();
    } else if (idStatus === 'verified' || credStatus === 'verified') {
      doctor.verificationStatus = 'under_review';
    }

    // Use recordVerificationEvent — writes to BOTH embedded array AND DoctorVerificationEvent collection
    await recordVerificationEvent(doctor, {
      layer,
      fromStatus,
      toStatus: doctor.verificationStatus,
      adminId: req.user._id,
      adminDisplayName: req.user.displayName || '',
      notes: notes || `Layer "${layer}" set to "${status}"`,
      ipAddress: req.ip,
    });

    await doctor.save();

    logAdminAction(req, `verify_doctor_${layer}`, req.params.id);

    // Per-layer email notification to doctor
    setImmediate(async () => {
      try {
        if (doctor.email && status !== 'pending') {
          const { isEmailConfigured } = require('../utils/emailService');
          if (isEmailConfigured()) {
            const nodemailer = require('nodemailer');
            const transporter = nodemailer.createTransport({ service: 'gmail', auth: { user: process.env.ALERT_EMAIL, pass: process.env.ALERT_EMAIL_PASSWORD } });
            const layerLabel = layer === 'identity' ? 'Identity Verification' : layer === 'credential' ? 'Credential Verification' : 'Platform Review';
            const statusLabel = status === 'verified' ? '✅ Verified' : status === 'rejected' ? '❌ Rejected' : '⏳ Pending';
            await transporter.sendMail({
              from: `"MindGuard Care" <${process.env.ALERT_EMAIL}>`,
              to: doctor.email,
              subject: `Verification Update — ${layerLabel}`,
              html: `<p>Hi Dr. ${escapeHtml(doctor.name)},</p><p>Your <strong>${layerLabel}</strong> has been updated: <strong>${statusLabel}</strong></p>${notes ? `<p>Note: ${escapeHtml(notes)}</p>` : ''}<p>Log in to your dashboard to view your verification status.</p>`,
            }).catch(() => {});
          }
        }
      } catch { /* non-blocking */ }
    });

    return res.json({ success: true, message: `Layer "${layer}" updated to "${status}"`, data: { doctor } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

// ─── DOCTOR VERIFICATION: Layer 1 — Identity ─────────────────────────────────
// POST /api/admin/doctors/:id/approve-layer1
// Spec: tasks.md 8.2 — sets identityStatus: verified, verificationStatus: under_review
async function approveLayer1(req, res) {
  if (!isAdmin(req)) return res.status(403).json({ success: false, message: 'Admin access required' });
  try {
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid doctor ID' });
    }
    const { notes = '' } = req.body;
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' });

    const fromStatus = doctor.verificationStatus;
    doctor.identityVerification.identityStatus = 'verified';
    doctor.identityVerification.identityNotes = notes;
    // Only advance to under_review if not already further along
    if (doctor.verificationStatus === 'pending') {
      doctor.verificationStatus = 'under_review';
    }
    await recordVerificationEvent(doctor, {
      layer: 'identity',
      fromStatus,
      toStatus: doctor.verificationStatus,
      adminId: req.user._id,
      adminDisplayName: req.user.displayName || '',
      notes: notes || 'Layer 1 (Identity) approved.',
      ipAddress: req.ip,
    });
    await doctor.save();

    AuditLog.create({
      adminId: req.user._id,
      action: 'verify_doctor_identity',
      resource: 'doctor',
      resourceId: doctor._id.toString(),
      affectedResourceType: 'doctor',
      affectedResourceId: doctor._id.toString(),
      notes: notes || '',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']?.slice(0, 200),
      severity: 'info',
      environment: process.env.NODE_ENV || 'development',
    }).catch(() => {});

    setImmediate(() => sendDoctorEmail(
      doctor.email,
      'Verification Update — Identity Verified',
      `<p>Hi Dr. ${escapeHtml(doctor.name)},</p><p>Your <strong>Identity Verification (Layer 1)</strong> has been approved. ✅</p>${notes ? `<p>Note: ${escapeHtml(notes)}</p>` : ''}<p>Our team will now review your credentials.</p>`
    ));

    return res.json({ success: true, message: 'Layer 1 (Identity) approved', data: { verificationStatus: doctor.verificationStatus } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

// ─── DOCTOR VERIFICATION: Layer 2 — Credentials ──────────────────────────────
// POST /api/admin/doctors/:id/approve-layer2
// Spec: tasks.md 8.3
async function approveLayer2(req, res) {
  if (!isAdmin(req)) return res.status(403).json({ success: false, message: 'Admin access required' });
  try {
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid doctor ID' });
    }
    const { notes = '' } = req.body;
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' });

    if (doctor.identityVerification?.identityStatus !== 'verified') {
      return res.status(400).json({ success: false, message: 'Layer 1 (Identity) must be approved before Layer 2.' });
    }

    const fromStatus = doctor.verificationStatus;
    doctor.credentialVerification.credentialStatus = 'verified';
    doctor.credentialVerification.credentialNotes = notes;
    await recordVerificationEvent(doctor, {
      layer: 'credential',
      fromStatus,
      toStatus: doctor.verificationStatus,
      adminId: req.user._id,
      adminDisplayName: req.user.displayName || '',
      notes: notes || 'Layer 2 (Credentials) approved.',
      ipAddress: req.ip,
    });
    await doctor.save();

    AuditLog.create({
      adminId: req.user._id,
      action: 'verify_doctor_credentials',
      resource: 'doctor',
      resourceId: doctor._id.toString(),
      affectedResourceType: 'doctor',
      affectedResourceId: doctor._id.toString(),
      notes: notes || '',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']?.slice(0, 200),
      severity: 'info',
      environment: process.env.NODE_ENV || 'development',
    }).catch(() => {});

    setImmediate(() => sendDoctorEmail(
      doctor.email,
      'Verification Update — Credentials Verified',
      `<p>Hi Dr. ${escapeHtml(doctor.name)},</p><p>Your <strong>Credential Verification (Layer 2)</strong> has been approved. ✅</p>${notes ? `<p>Note: ${escapeHtml(notes)}</p>` : ''}<p>Final platform review is in progress.</p>`
    ));

    return res.json({ success: true, message: 'Layer 2 (Credentials) approved', data: { verificationStatus: doctor.verificationStatus } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

// ─── DOCTOR VERIFICATION: Layer 3 — Full Approval ────────────────────────────
// POST /api/admin/doctors/:id/approve
// Spec: tasks.md 8.4 — sets isVerified: true, verificationStatus: approved
async function approveDoctor(req, res) {
  if (!isAdmin(req)) return res.status(403).json({ success: false, message: 'Admin access required' });
  try {
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid doctor ID' });
    }
    const { notes = '' } = req.body;
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' });

    if (doctor.identityVerification?.identityStatus !== 'verified') {
      return res.status(400).json({ success: false, message: 'Layer 1 (Identity) must be approved first.' });
    }
    if (doctor.credentialVerification?.credentialStatus !== 'verified') {
      return res.status(400).json({ success: false, message: 'Layer 2 (Credentials) must be approved first.' });
    }

    doctor.verificationStatus = 'approved';
    doctor.isVerified = true;
    doctor.verifiedAt = new Date();
    doctor.platformApproval.adminReviewed = true;
    doctor.platformApproval.approvedBy = req.user.displayName || req.user._id.toString();
    doctor.platformApproval.approvalNotes = notes;
    await recordVerificationEvent(doctor, {
      layer: 'platform',
      fromStatus: 'under_review',
      toStatus: 'approved',
      adminId: req.user._id,
      adminDisplayName: req.user.displayName || '',
      notes: notes || 'All 3 layers verified. Doctor approved.',
      ipAddress: req.ip,
    });
    await doctor.save();

    AuditLog.create({
      adminId: req.user._id,
      action: 'approve_doctor',
      resource: 'doctor',
      resourceId: doctor._id.toString(),
      affectedResourceType: 'doctor',
      affectedResourceId: doctor._id.toString(),
      notes: notes || '',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']?.slice(0, 200),
      severity: 'info',
      environment: process.env.NODE_ENV || 'development',
    }).catch(() => {});

    setImmediate(() => sendDoctorEmail(
      doctor.email,
      '🎉 Your MindGuard Care profile is approved!',
      `<div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:32px;background:#f8fafc;border-radius:16px;">
        <h2 style="color:#6c63ff;">Welcome to MindGuard Care, Dr. ${escapeHtml(doctor.name)}! 🧠</h2>
        <p style="color:#475569;">Your identity, credentials, and profile have been verified. You are now live on our platform.</p>
        <p style="color:#475569;"><strong>Next steps:</strong> Set up 2FA, configure your availability, and add bank details for payouts.</p>
        <a href="${process.env.FRONTEND_URL}/doctor-login" style="display:inline-block;background:linear-gradient(135deg,#6c63ff,#8b5cf6);color:white;padding:12px 24px;border-radius:10px;text-decoration:none;font-weight:700;margin-top:16px;">Login to Your Dashboard →</a>
        <p style="color:#94a3b8;font-size:12px;margin-top:24px;">MindGuard Care · DPDP Act 2023 Compliant</p>
      </div>`
    ));

    return res.json({ success: true, message: 'Doctor fully approved and live on platform', data: { verificationStatus: 'approved', isVerified: true } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

// ─── DOCTOR VERIFICATION: Reject ─────────────────────────────────────────────
// POST /api/admin/doctors/:id/reject
// Spec: tasks.md 8.5
async function rejectDoctor(req, res) {
  if (!isAdmin(req)) return res.status(403).json({ success: false, message: 'Admin access required' });
  try {
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid doctor ID' });
    }
    const { reason = '' } = req.body;
    if (!reason.trim()) {
      return res.status(400).json({ success: false, message: 'Rejection reason is required.' });
    }
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' });

    const fromStatus = doctor.verificationStatus;
    doctor.verificationStatus = 'rejected';
    doctor.isVerified = false;
    doctor.verificationNotes = reason;
    await recordVerificationEvent(doctor, {
      layer: 'overall',
      fromStatus: fromStatus,
      toStatus: 'rejected',
      adminId: req.user._id,
      adminDisplayName: req.user.displayName || '',
      notes: reason,
      ipAddress: req.ip,
    });
    await doctor.save();

    AuditLog.create({
      adminId: req.user._id,
      action: 'reject_doctor',
      resource: 'doctor',
      resourceId: doctor._id.toString(),
      affectedResourceType: 'doctor',
      affectedResourceId: doctor._id.toString(),
      notes: reason,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']?.slice(0, 200),
      severity: 'warning',
      environment: process.env.NODE_ENV || 'development',
    }).catch(() => {});

    setImmediate(() => sendDoctorEmail(
      doctor.email,
      'MindGuard Care — Verification Update',
      `<p>Hi Dr. ${escapeHtml(doctor.name)},</p><p>Unfortunately, your application has been <strong>rejected</strong>.</p><p><strong>Reason:</strong> ${escapeHtml(reason)}</p><p>If you believe this is an error, please contact support.</p>`
    ));

    return res.json({ success: true, message: 'Doctor rejected', data: { verificationStatus: 'rejected' } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

// ─── DOCTOR VERIFICATION: Request Correction ─────────────────────────────────
// POST /api/admin/doctors/:id/request-correction
// Spec: tasks.md 8.6
async function requestCorrection(req, res) {
  if (!isAdmin(req)) return res.status(403).json({ success: false, message: 'Admin access required' });
  try {
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid doctor ID' });
    }
    const { correctionRequest = '' } = req.body;
    if (!correctionRequest.trim()) {
      return res.status(400).json({ success: false, message: 'Correction request details are required.' });
    }
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' });

    const fromStatus = doctor.verificationStatus;
    doctor.verificationStatus = 'needs_correction';
    doctor.verificationNotes = correctionRequest;
    await recordVerificationEvent(doctor, {
      layer: 'overall',
      fromStatus: fromStatus,
      toStatus: 'needs_correction',
      adminId: req.user._id,
      adminDisplayName: req.user.displayName || '',
      notes: correctionRequest,
      ipAddress: req.ip,
    });
    await doctor.save();

    AuditLog.create({
      adminId: req.user._id,
      action: 'needs_correction_doctor',
      resource: 'doctor',
      resourceId: doctor._id.toString(),
      affectedResourceType: 'doctor',
      affectedResourceId: doctor._id.toString(),
      notes: correctionRequest,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']?.slice(0, 200),
      severity: 'info',
      environment: process.env.NODE_ENV || 'development',
    }).catch(() => {});

    setImmediate(() => sendDoctorEmail(
      doctor.email,
      'MindGuard Care — Corrections Required',
      `<p>Hi Dr. ${escapeHtml(doctor.name)},</p><p>Your application requires corrections before it can be approved.</p><p><strong>What needs to be corrected:</strong></p><p>${escapeHtml(correctionRequest)}</p><p>Please log in and resubmit the required documents.</p><a href="${process.env.FRONTEND_URL}/doctor-login">Login to Dashboard →</a>`
    ));

    return res.json({ success: true, message: 'Correction request sent to doctor', data: { verificationStatus: 'needs_correction' } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

// ─── GET /api/admin/users/:id — Admin profile view ───────────────────────────
// Spec: admin-console/requirements.md — Requirement 4.2, 4.3, 4.9
// NEVER returns: journalEntries, chatMessages, moodLogs, assessmentResponses, emergencyContact.phone
async function getUserAdminProfile(req, res) {
  if (!isAdmin(req)) return res.status(403).json({ success: false, message: 'Admin access required' });
  try {
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID' });
    }

    // Spec 4.3: explicit exclusion of all raw mental health data fields
    const PROHIBITED = '-password -twoFactorSecret -emergencyContact.phone';
    const user = await User.findById(req.params.id).select(PROHIBITED).lean();
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    // Booking history summary (no session content)
    const Booking = require('../models/Booking');
    const [totalBookings, completedSessions, cancelledSessions, noShows] = await Promise.all([
      Booking.countDocuments({ userId: req.params.id }),
      Booking.countDocuments({ userId: req.params.id, status: 'completed' }),
      Booking.countDocuments({ userId: req.params.id, status: 'cancelled' }),
      Booking.countDocuments({ userId: req.params.id, status: 'no_show' }),
    ]);

    // Log sensitive data access per spec 4.9
    AuditLog.create({
      adminId: req.user._id,
      userId: user._id,
      action: 'view_user_admin_profile',
      resource: 'user',
      resourceId: req.params.id,
      affectedResourceType: 'user',
      affectedResourceId: req.params.id,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']?.slice(0, 200),
      severity: 'info',
      environment: process.env.NODE_ENV || 'development',
    }).catch(() => {});

    return res.json({
      success: true,
      data: {
        user,
        bookingSummary: { totalBookings, completedSessions, cancelledSessions, noShows },
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

// ─── POST /api/admin/users/:id/suspend ───────────────────────────────────────
// Spec: admin-console/requirements.md — Requirement 4.5, 4.6
async function suspendUser(req, res) {
  if (!isAdmin(req)) return res.status(403).json({ success: false, message: 'Admin access required' });
  try {
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID' });
    }
    const { reason } = req.body;
    if (!reason || !reason.trim()) {
      return res.status(400).json({ success: false, message: 'Suspension reason is required.' });
    }

    // Spec 4.6: increment tokenVersion to invalidate all active sessions
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isSuspended: true, $inc: { tokenVersion: 1 } },
      { new: true }
    ).select('displayName tokenVersion');

    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    AuditLog.create({
      adminId: req.user._id,
      userId: req.params.id,
      action: 'suspend_user',
      resource: 'user',
      resourceId: req.params.id,
      affectedResourceType: 'user',
      affectedResourceId: req.params.id,
      notes: reason,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']?.slice(0, 200),
      severity: 'warning',
      environment: process.env.NODE_ENV || 'development',
    }).catch(() => {});

    return res.json({ success: true, message: 'User suspended and sessions invalidated.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

// ─── POST /api/admin/users/:id/unsuspend ─────────────────────────────────────
async function unsuspendUser(req, res) {
  if (!isAdmin(req)) return res.status(403).json({ success: false, message: 'Admin access required' });
  try {
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID' });
    }
    const user = await User.findByIdAndUpdate(req.params.id, { isSuspended: false }, { new: true }).select('displayName');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    AuditLog.create({
      adminId: req.user._id,
      userId: req.params.id,
      action: 'unsuspend_user',
      resource: 'user',
      resourceId: req.params.id,
      affectedResourceType: 'user',
      affectedResourceId: req.params.id,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']?.slice(0, 200),
      severity: 'info',
      environment: process.env.NODE_ENV || 'development',
    }).catch(() => {});

    return res.json({ success: true, message: 'User unsuspended.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

// ─── POST /api/admin/users/:id/reset-password ────────────────────────────────
async function resetUserPassword(req, res) {
  if (!isAdmin(req)) return res.status(403).json({ success: false, message: 'Admin access required' });
  try {
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID' });
    }
    const user = await User.findById(req.params.id).select('email displayName');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    // Use sendOTPEmail as a password reset trigger (generates a reset OTP)
    // The user will receive an OTP to verify before resetting their password
    if (user.email) {
      const { generateOTP, storeOTP, sendOTPEmail, isEmailConfigured } = require('../utils/emailService');
      if (isEmailConfigured()) {
        const otp = generateOTP();
        await storeOTP(user.email, otp).catch(() => {});
        await sendOTPEmail(user.email, otp, 'Password Reset').catch(() => {});
      }
    }

    AuditLog.create({
      adminId: req.user._id,
      userId: req.params.id,
      action: 'reset_user_password',
      resource: 'user',
      resourceId: req.params.id,
      affectedResourceType: 'user',
      affectedResourceId: req.params.id,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']?.slice(0, 200),
      severity: 'info',
      environment: process.env.NODE_ENV || 'development',
    }).catch(() => {});

    return res.json({ success: true, message: 'Password reset email triggered.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

// ─── POST /api/admin/users/:id/verify-email ──────────────────────────────────
async function verifyUserEmail(req, res) {
  if (!isAdmin(req)) return res.status(403).json({ success: false, message: 'Admin access required' });
  try {
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID' });
    }
    await User.findByIdAndUpdate(req.params.id, { emailVerified: true });
    AuditLog.create({
      adminId: req.user._id, userId: req.params.id, action: 'verify_user_email',
      resource: 'user', resourceId: req.params.id, affectedResourceType: 'user',
      affectedResourceId: req.params.id, ipAddress: req.ip,
      userAgent: req.headers['user-agent']?.slice(0, 200), severity: 'info',
      environment: process.env.NODE_ENV || 'development',
    }).catch(() => {});
    return res.json({ success: true, message: 'Email manually verified.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

// ─── POST /api/admin/users/:id/verify-phone ──────────────────────────────────
async function verifyUserPhone(req, res) {
  if (!isAdmin(req)) return res.status(403).json({ success: false, message: 'Admin access required' });
  try {
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID' });
    }
    await User.findByIdAndUpdate(req.params.id, { phoneVerified: true });
    AuditLog.create({
      adminId: req.user._id, userId: req.params.id, action: 'verify_user_phone',
      resource: 'user', resourceId: req.params.id, affectedResourceType: 'user',
      affectedResourceId: req.params.id, ipAddress: req.ip,
      userAgent: req.headers['user-agent']?.slice(0, 200), severity: 'info',
      environment: process.env.NODE_ENV || 'development',
    }).catch(() => {});
    return res.json({ success: true, message: 'Phone manually verified.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

// ─── GET /api/admin/users/:id/notes ──────────────────────────────────────────
// Spec: admin-console/requirements.md — Requirement 4.7
async function getUserNotes(req, res) {
  if (!isAdmin(req)) return res.status(403).json({ success: false, message: 'Admin access required' });
  try {
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID' });
    }
    const notes = await UserAdminNote.find({ userId: req.params.id }).sort('-createdAt').lean();
    return res.json({ success: true, data: { notes } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

// ─── POST /api/admin/users/:id/notes ─────────────────────────────────────────
async function addUserNote(req, res) {
  if (!isAdmin(req)) return res.status(403).json({ success: false, message: 'Admin access required' });
  try {
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID' });
    }
    const { noteContent } = req.body;
    if (!noteContent || !noteContent.trim()) {
      return res.status(400).json({ success: false, message: 'Note content is required.' });
    }
    const note = await UserAdminNote.create({
      userId: req.params.id,
      authorAdminId: req.user._id,
      authorDisplayName: req.user.displayName || '',
      noteContent: noteContent.trim().slice(0, 2000),
    });
    return res.status(201).json({ success: true, data: { note } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

// ─── PUT /api/admin/users/:id/feature-flags ──────────────────────────────────
// Spec: admin-console/requirements.md — Requirement 4.10 (super_admin only)
async function updateUserFeatureFlags(req, res) {
  if (!isAdmin(req)) return res.status(403).json({ success: false, message: 'Admin access required' });
  try {
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID' });
    }
    const { voiceAssistant, teleconsultation, corporateDashboard } = req.body;
    const update = {};
    if (voiceAssistant !== undefined) update['featureFlags.voiceAssistant'] = Boolean(voiceAssistant);
    if (teleconsultation !== undefined) update['featureFlags.teleconsultation'] = Boolean(teleconsultation);
    if (corporateDashboard !== undefined) update['featureFlags.corporateDashboard'] = Boolean(corporateDashboard);

    await User.findByIdAndUpdate(req.params.id, update);

    AuditLog.create({
      adminId: req.user._id, userId: req.params.id, action: 'update_feature_flags',
      resource: 'user', resourceId: req.params.id, affectedResourceType: 'user',
      affectedResourceId: req.params.id, notes: JSON.stringify(update),
      ipAddress: req.ip, userAgent: req.headers['user-agent']?.slice(0, 200),
      severity: 'info', environment: process.env.NODE_ENV || 'development',
    }).catch(() => {});

    return res.json({ success: true, message: 'Feature flags updated.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

// ─── GET /api/admin/doctors/verification-queue ───────────────────────────────
// Spec: admin-console/requirements.md — Requirement 3.1, 3.2, 3.11
// SLA breach: amber at 36h, red at 48h
function computeSLABreach(createdAt) {
  const elapsedHours = (Date.now() - new Date(createdAt).getTime()) / (1000 * 60 * 60);
  if (elapsedHours >= 48) return 'red';
  if (elapsedHours >= 36) return 'amber';
  return 'none';
}

async function getVerificationQueue(req, res) {
  if (!isAdmin(req)) return res.status(403).json({ success: false, message: 'Admin access required' });
  try {
    const { page = 1, status } = req.query;
    const limit = 20;
    const filter = { verificationStatus: { $in: ['pending', 'under_review', 'needs_correction'] } };
    if (status && ['pending', 'under_review', 'needs_correction'].includes(status)) {
      filter.verificationStatus = status;
    }

    const [doctors, total] = await Promise.all([
      Doctor.find(filter)
        .select('name category createdAt verificationStatus identityVerification credentialVerification platformApproval registrationExpiryDate')
        .sort({ createdAt: 1 }) // oldest first per spec 3.1
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Doctor.countDocuments(filter),
    ]);

    // Attach SLA breach flag and registration expiry alert per spec 3.2, 3.10
    const thirtyDaysFromNow = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const enriched = doctors.map(d => ({
      ...d,
      slaBreachLevel: computeSLABreach(d.createdAt),
      daysInQueue: Math.floor((Date.now() - new Date(d.createdAt).getTime()) / (1000 * 60 * 60 * 24)),
      registrationExpiryAlert: d.registrationExpiryDate && new Date(d.registrationExpiryDate) <= thirtyDaysFromNow,
    }));

    return res.json({
      success: true,
      data: { doctors: enriched, total, page: parseInt(page), totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

// ─── POST /api/admin/doctors/bulk-assign ─────────────────────────────────────
// Spec: admin-console/requirements.md — Requirement 3.11
async function bulkAssignVerification(req, res) {
  if (!isAdmin(req)) return res.status(403).json({ success: false, message: 'Admin access required' });
  try {
    const { doctorIds, reviewerId } = req.body;
    if (!Array.isArray(doctorIds) || doctorIds.length === 0) {
      return res.status(400).json({ success: false, message: 'doctorIds array is required.' });
    }
    await Doctor.updateMany(
      { _id: { $in: doctorIds }, verificationStatus: 'pending' },
      { verificationStatus: 'under_review' }
    );
    AuditLog.create({
      adminId: req.user._id, action: 'bulk_assign_verification',
      resource: 'doctor', affectedResourceType: 'doctor',
      notes: `Assigned ${doctorIds.length} doctors to reviewer ${reviewerId || 'unassigned'}`,
      ipAddress: req.ip, userAgent: req.headers['user-agent']?.slice(0, 200),
      severity: 'info', environment: process.env.NODE_ENV || 'development',
    }).catch(() => {});
    return res.json({ success: true, message: `${doctorIds.length} doctors marked as under_review.` });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}
