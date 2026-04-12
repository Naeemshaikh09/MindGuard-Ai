const User = require('../models/User');
const ChatMessage = require('../models/ChatMessage');
const MoodLog = require('../models/MoodLog');
const Assessment = require('../models/Assessment');
const JournalEntry = require('../models/JournalEntry');
const ForumPost = require('../models/ForumPost');
const Doctor = require('../models/Doctor');
const { logAdminAction } = require('../middleware/securityLogger');

// Admin check — uses role field (preferred) with displayName fallback
const isAdmin = (req) => req.user?.role === 'admin' || req.user?.role === 'developer' || req.user?.displayName === (process.env.ADMIN_USERNAME || 'admin');

// @route GET /api/admin/stats
const getAdminStats = async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ success: false, message: 'Admin access required' });

  try {
    const Booking = require('../models/Booking');
    const Doctor = require('../models/Doctor');

    const [
      totalUsers, activeToday, activeThisWeek, highRiskUsers,
      totalChats, totalJournals, totalMoods,
      recentPosts, crisisMessages,
      totalBookings, completedSessions,
      totalDoctors, verifiedDoctors, pendingDoctors,
      newSignupsToday, rejectedDoctors, cancelledBookings,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ lastActiveAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } }),
      User.countDocuments({ lastActiveAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } }),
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
      User.countDocuments({ createdAt: { $gte: new Date(new Date().setHours(0,0,0,0)) } }),
      Doctor.countDocuments({ verificationStatus: 'rejected' }),
      Booking.countDocuments({ status: 'cancelled' }),
    ]);

    // Calculate platform revenue (20% commission on completed paid bookings)
    const revenueAgg = await Booking.aggregate([
      { $match: { status: 'completed', paymentStatus: 'paid' } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);
    const totalRevenue = Math.round((revenueAgg[0]?.total || 0) * 0.2);

    const riskDistribution = await User.aggregate([
      { $group: { _id: '$currentRiskLevel', count: { $sum: 1 } } },
    ]);

    const weeklySignups = await User.aggregate([
      { $match: { createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);

    // Login method distribution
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
const getUsers = async (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ success: false, message: 'Admin access required' });

  try {
    const { page = 1, risk, search } = req.query;
    const limit = 20;
    const filter = {};
    if (risk) filter.currentRiskLevel = risk;
    if (search) filter.displayName = { $regex: search, $options: 'i' };

    const users = await User.find(filter)
      .select('-password')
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

module.exports = { getAdminStats, getUsers, deleteForumPost, getCrisisAlerts, getRecentActivity, updateDoctorVerificationLayer, getDoctorVerificationDetail, isAdmin };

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
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' });
    return res.json({ success: true, data: { doctor } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

// ─── PUT /api/admin/doctors/:id/verification-layer ───────────────────────────
// Update individual verification layer (identity / credential / platform)
// body: { layer: 'identity'|'credential'|'platform', status: 'verified'|'rejected'|'pending', notes: '' }
async function updateDoctorVerificationLayer(req, res) {
  if (!isAdmin(req)) return res.status(403).json({ success: false, message: 'Admin access required' });
  try {
    const { layer, status, notes } = req.body;
    if (!['identity', 'credential', 'platform'].includes(layer)) {
      return res.status(400).json({ success: false, message: 'Invalid layer. Use: identity, credential, platform' });
    }
    if (!['pending', 'verified', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    const update = {};

    if (layer === 'identity') {
      update['identityVerification.identityStatus'] = status;
      update['identityVerification.identityNotes'] = notes || '';
    } else if (layer === 'credential') {
      update['credentialVerification.credentialStatus'] = status;
      update['credentialVerification.credentialNotes'] = notes || '';
    } else if (layer === 'platform') {
      update['platformApproval.adminReviewed'] = true;
      update['platformApproval.approvedBy'] = req.user.displayName || 'admin';
      update['platformApproval.approvalNotes'] = notes || '';
    }

    // Auto-compute overall verificationStatus based on all 3 layers
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' });

    // Apply the layer update first
    Object.assign(doctor, {});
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

    // Determine overall status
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

    await doctor.save();

    logAdminAction(req, `verify_doctor_${layer}`, req.params.id);

    // Append to verificationHistory (spec task 8.1 — append-only audit trail)
    await Doctor.findByIdAndUpdate(req.params.id, {
      $push: {
        verificationHistory: {
          status: doctor.verificationStatus,
          adminId: req.user._id,
          timestamp: new Date(),
          notes: notes || `Layer "${layer}" set to "${status}"`,
        },
      },
    });

    // Per-layer email notification to doctor (must be before return — not after)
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
              html: `<p>Hi Dr. ${doctor.name},</p><p>Your <strong>${layerLabel}</strong> has been updated: <strong>${statusLabel}</strong></p>${notes ? `<p>Note: ${notes}</p>` : ''}<p>Log in to your dashboard to view your verification status.</p>`,
            }).catch(() => {});
          }
        }
      } catch { /* non-blocking */ }
    });

    // Full approval email (on approved status)
    if (doctor.verificationStatus === 'approved' && doctor.email) {
      setImmediate(async () => {
        try {
          const { isEmailConfigured } = require('../utils/emailService');
          if (isEmailConfigured()) {
            const nodemailer = require('nodemailer');
            const transporter = nodemailer.createTransport({ service: 'gmail', auth: { user: process.env.ALERT_EMAIL, pass: process.env.ALERT_EMAIL_PASSWORD } });
            await transporter.sendMail({
              from: `"MindGuard Care" <${process.env.ALERT_EMAIL}>`,
              to: doctor.email,
              subject: '🎉 Your MindGuard Care profile is approved!',
              html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:32px;background:#f8fafc;border-radius:16px;">
                <h2 style="color:#6c63ff;">Welcome to MindGuard Care, Dr. ${doctor.name}! 🧠</h2>
                <p style="color:#475569;">Your identity, credentials, and profile have been verified. You are now live on our platform.</p>
                <a href="${process.env.FRONTEND_URL}/doctor-login" style="display:inline-block;background:linear-gradient(135deg,#6c63ff,#8b5cf6);color:white;padding:12px 24px;border-radius:10px;text-decoration:none;font-weight:700;margin-top:16px;">Login to Your Dashboard →</a>
                <p style="color:#94a3b8;font-size:12px;margin-top:24px;">MindGuard Care · DPDP Act 2023 Compliant</p>
              </div>`,
            }).catch(() => {});
          }
        } catch { /* non-blocking */ }
      });
    }

    return res.json({ success: true, message: `Layer "${layer}" updated to "${status}"`, data: { doctor } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}
