const Doctor = require('../models/Doctor');
const Booking = require('../models/Booking');
const SessionSummary = require('../models/SessionSummary');
const Report = require('../models/Report');
const AuditLog = require('../models/AuditLog');
const DoctorReview = require('../models/DoctorReview');
const { decrypt } = require('../utils/encrypt');

// Helper: find doctor by userId — requires linkedDoctorId for security
// Email fallback is intentionally removed: it could allow a user whose email
// happens to match a doctor's email to access that doctor's earnings/patients.
async function getDoctorForUser(req) {
  const User = require('../models/User');
  const user = await User.findById(req.user._id).select('linkedDoctorId role');

  // Admin can pass explicit doctorId via query param for admin operations
  if (['admin', 'super_admin', 'developer_ops', 'developer'].includes(user?.role)) {
    const { doctorId } = req.query;
    if (doctorId) return Doctor.findById(doctorId);
  }

  // For doctor role: must have linkedDoctorId — no email fallback
  if (user?.linkedDoctorId) return Doctor.findById(user.linkedDoctorId);

  return null;
}

// ─── GET /api/doctor/dashboard ────────────────────────────────────────────────
const getDoctorDashboard = async (req, res) => {
  try {
    const doctor = await getDoctorForUser(req);
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor profile not found' });

    const today = new Date().toISOString().split('T')[0];
    const thisMonth = new Date().toISOString().slice(0, 7); // YYYY-MM

    const [
      totalBookings,
      todaySessions,
      upcomingSessions,
      completedSessions,
      pendingNotes,
      totalEarnings,
      monthlyEarnings,
      uniquePatients,
    ] = await Promise.all([
      Booking.countDocuments({ doctorId: doctor._id }),
      Booking.find({ doctorId: doctor._id, date: today }).populate('userId', 'displayName avatar'),
      Booking.find({ doctorId: doctor._id, status: 'upcoming' }).sort('date time').limit(10).populate('userId', 'displayName avatar currentRiskLevel'),
      Booking.countDocuments({ doctorId: doctor._id, status: 'completed' }),
      SessionSummary.countDocuments({ doctorId: doctor._id, isReviewedByDoctor: false }),
      Booking.aggregate([
        { $match: { doctorId: doctor._id, status: 'completed', paymentStatus: 'paid' } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Booking.aggregate([
        { $match: { doctorId: doctor._id, status: 'completed', paymentStatus: 'paid', date: { $regex: `^${thisMonth}` } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Booking.distinct('userId', { doctorId: doctor._id }),
    ]);

    const earnings = totalEarnings[0]?.total || 0;
    const monthEarnings = monthlyEarnings[0]?.total || 0;
    // Platform takes 20% commission
    const doctorEarnings = Math.round(earnings * 0.8);
    const doctorMonthEarnings = Math.round(monthEarnings * 0.8);

    return res.json({
      success: true,
      data: {
        doctor: {
          _id: doctor._id, name: doctor.name, category: doctor.category,
          degree: doctor.degree, university: doctor.university,
          yearsOfExperience: doctor.yearsOfExperience,
          rating: doctor.rating, reviewCount: doctor.reviewCount,
          isVerified: doctor.isVerified, verificationStatus: doctor.verificationStatus,
          verificationNotes: doctor.verificationNotes || '',
          identityVerification: doctor.identityVerification,
          documents: {
            degreeCertificate: !!doctor.documents?.degreeCertificate,
            registrationProof: !!doctor.documents?.registrationProof,
            governmentId: !!doctor.documents?.governmentId,
            panCard: !!doctor.documents?.panCard,
          },
          photo: doctor.photo || '',
          gender: doctor.gender,
          availability: doctor.availability,
          bankDetails: {
            upiId: doctor.bankDetails?.upiId || '',
            phonePeNumber: doctor.bankDetails?.phonePeNumber || '',
            paytmNumber: doctor.bankDetails?.paytmNumber || '',
            accountName: doctor.bankDetails?.accountName || '',
          },
        },
        stats: {
          totalSessions: totalBookings,
          todaySessions: todaySessions.length,
          upcomingSessions: upcomingSessions.length,
          completedSessions,
          pendingNotes,
          totalEarnings: doctorEarnings,
          monthlyEarnings: doctorMonthEarnings,
          platformCommission: Math.round(earnings * 0.2),
          totalPatients: uniquePatients.length,
          averageRating: doctor.rating || 0,
          reviewCount: doctor.reviewCount || 0,
        },
        todaySessions,
        upcomingSessions,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET /api/doctor/sessions ─────────────────────────────────────────────────
const getDoctorSessions = async (req, res) => {
  try {
    const doctor = await getDoctorForUser(req);
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' });

    const { status, page = 1 } = req.query;
    const filter = { doctorId: doctor._id };
    if (status) filter.status = status;

    const sessions = await Booking.find(filter)
      .sort('-createdAt')
      .skip((Number(page) - 1) * 15)
      .limit(15)
      .populate('userId', 'displayName avatar currentRiskLevel');

    const total = await Booking.countDocuments(filter);

    return res.json({ success: true, data: { sessions, total } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET /api/doctor/patients ─────────────────────────────────────────────────
const getDoctorPatients = async (req, res) => {
  try {
    const doctor = await getDoctorForUser(req);
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' });

    const { search, status, page = 1, limit = 50 } = req.query;

    // Build match filter
    const matchFilter = { doctorId: doctor._id };

    // Use aggregation to avoid N+1 — group by patient in one query
    const patients = await Booking.aggregate([
      { $match: matchFilter },
      { $sort: { date: -1 } },
      { $group: {
        _id: '$userId',
        sessionCount: { $sum: 1 },
        totalSpent: { $sum: '$amount' },
        lastSession: { $first: '$date' },
        lastBookingId: { $first: '$_id' },
      }},
      { $lookup: {
        from: 'users',
        localField: '_id',
        foreignField: '_id',
        as: 'user',
        pipeline: [{ $project: { displayName: 1, avatar: 1, currentRiskLevel: 1, wellnessScore: 1, email: 1 } }],
      }},
      { $unwind: { path: '$user', preserveNullAndEmptyArrays: false } },
      { $project: {
        user: 1, sessionCount: 1, totalSpent: 1, lastSession: 1, lastBookingId: 1,
      }},
      { $sort: { sessionCount: -1 } },
    ]);

    // Apply search filter on the results (post-aggregation)
    let filteredPatients = patients;
    if (search) {
      const searchLower = search.toLowerCase();
      filteredPatients = patients.filter(p => 
        p.user?.displayName?.toLowerCase().includes(searchLower) ||
        p.user?.email?.toLowerCase().includes(searchLower)
      );
    }

    // Apply status filter
    if (status === 'active') {
      // Active: had a session in last 30 days
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      filteredPatients = filteredPatients.filter(p => new Date(p.lastSession) >= thirtyDaysAgo);
    } else if (status === 'inactive') {
      // Inactive: no session in last 30 days
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      filteredPatients = filteredPatients.filter(p => new Date(p.lastSession) < thirtyDaysAgo);
    }

    // Pagination
    const skip = (Number(page) - 1) * Number(limit);
    const paginatedPatients = filteredPatients.slice(skip, skip + Number(limit));

    return res.json({
      success: true,
      data: { 
        patients: paginatedPatients, 
        total: filteredPatients.length,
        page: Number(page),
        pages: Math.ceil(filteredPatients.length / Number(limit)),
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── PUT /api/doctor/availability ─────────────────────────────────────────────
const updateAvailability = async (req, res) => {
  try {
    const { availability } = req.body;
    const doctor = await getDoctorForUser(req);
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' });

    await Doctor.findByIdAndUpdate(doctor._id, { availability });
    return res.json({ success: true, message: 'Availability updated' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET /api/doctor/earnings ─────────────────────────────────────────────────
const getDoctorEarnings = async (req, res) => {
  try {
    const doctor = await getDoctorForUser(req);
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' });

    const monthly = await Booking.aggregate([
      { $match: { doctorId: doctor._id, status: 'completed', paymentStatus: 'paid' } },
      {
        $group: {
          _id: { $substr: ['$date', 0, 7] }, // YYYY-MM
          sessions: { $sum: 1 },
          gross: { $sum: '$amount' },
        },
      },
      { $sort: { _id: -1 } },
      { $limit: 6 },
    ]);

    const totalGross = monthly.reduce((a, m) => a + m.gross, 0);
    const totalNet = Math.round(totalGross * 0.8);
    const totalCommission = Math.round(totalGross * 0.2);

    // Sync ledger on doctor doc
    const ledger = doctor.payoutLedger || {};
    const completedPayout = ledger.completedPayout || 0;
    const pendingPayout = Math.max(0, totalNet - completedPayout);

    // Build payout history from completed payouts
    const payoutHistory = [];
    if (ledger.lastPayoutDate && ledger.lastPayoutAmount > 0) {
      payoutHistory.push({
        date: ledger.lastPayoutDate,
        amount: ledger.lastPayoutAmount,
        status: 'completed',
      });
    }

    return res.json({
      success: true,
      data: {
        monthly: monthly.map(m => ({
          month: m._id,
          sessions: m.sessions,
          gross: m.gross,
          net: Math.round(m.gross * 0.8),
          commission: Math.round(m.gross * 0.2),
        })),
        // Ledger summary — PDF Section 84
        totalGross,
        totalNet,
        totalCommission,
        pendingPayout,
        completedPayout,
        lastPayoutDate: ledger.lastPayoutDate || null,
        lastPayoutAmount: ledger.lastPayoutAmount || 0,
        payoutHistory,
        commissionRate: '20%',
        payoutCycle: 'Monthly (1st of each month)',
        payoutStatus: doctor.payoutStatus || 'pending',
        bankDetailsAdded: !!(doctor.bankDetails?.accountNumber && doctor.bankDetails.accountNumber.length > 0),
        upiId: doctor.bankDetails?.upiId || '',
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── POST /api/reports/create ─────────────────────────────────────────────────
const createReport = async (req, res) => {
  try {
    const { reportedUser, reportedDoctor, reportType, description, bookingId } = req.body;
    if (!reportType) return res.status(400).json({ success: false, message: 'reportType is required' });

    const report = await Report.create({
      reportedBy: req.user._id,
      reportedUser, reportedDoctor, reportType, description, bookingId,
    });

    // Log audit
    await AuditLog.create({
      userId: req.user._id,
      action: 'report_created',
      resource: 'report',
      resourceId: report._id.toString(),
    });

    return res.status(201).json({ success: true, message: 'Report submitted. Our team will review it within 24 hours.', data: { reportId: report._id } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET /api/admin/reports ───────────────────────────────────────────────────
const getAdminReports = async (req, res) => {
  try {
    const { status = 'pending', page = 1 } = req.query;
    const filter = status === 'all' ? {} : { status };

    const reports = await Report.find(filter)
      .sort('-createdAt')
      .skip((Number(page) - 1) * 20)
      .limit(20)
      .populate('reportedBy', 'displayName avatar')
      .populate('reportedUser', 'displayName')
      .populate('reportedDoctor', 'name');

    const total = await Report.countDocuments(filter);
    return res.json({ success: true, data: { reports, total } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── PUT /api/admin/reports/:id ───────────────────────────────────────────────
const resolveReport = async (req, res) => {
  try {
    const { status, adminNotes } = req.body;
    const report = await Report.findByIdAndUpdate(
      req.params.id,
      { status, adminNotes, resolvedAt: new Date() },
      { returnDocument: 'after' }
    );
    if (!report) return res.status(404).json({ success: false, message: 'Report not found' });
    return res.json({ success: true, message: 'Report updated', data: { report } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = {
  getDoctorDashboard, getDoctorSessions, getDoctorPatients,
  updateAvailability, getDoctorEarnings, requestPayout,
  createReport, getAdminReports, resolveReport,
  getDoctorReviews,
};

// ─── GET /api/doctor/reviews ──────────────────────────────────────────────────
async function getDoctorReviews(req, res) {
  try {
    const doctor = await getDoctorForUser(req);
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' });

    const { limit = 10, page = 1 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const reviews = await DoctorReview.find({ doctorId: doctor._id })
      .sort('-createdAt')
      .skip(skip)
      .limit(Number(limit))
      .populate('userId', 'displayName avatar');

    const total = await DoctorReview.countDocuments({ doctorId: doctor._id });

    return res.json({
      success: true,
      data: {
        reviews,
        total,
        page: Number(page),
        pages: Math.ceil(total / Number(limit)),
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

// ─── POST /api/doctor/payout-request ─────────────────────────────────────────
async function requestPayout(req, res) {
  try {
    const doctor = await getDoctorForUser(req);
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' });
    if (!doctor.bankDetails?.accountNumber) {
      return res.status(400).json({ success: false, message: 'Please add bank details before requesting a payout.' });
    }

    const lastMonth = new Date();
    lastMonth.setMonth(lastMonth.getMonth() - 1);
    const monthStr = lastMonth.toISOString().slice(0, 7);

    const earnings = await Booking.aggregate([
      { $match: { doctorId: doctor._id, status: 'completed', paymentStatus: 'paid', date: { $regex: `^${monthStr}` } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);

    const gross = earnings[0]?.total || 0;
    const net = Math.round(gross * 0.8);
    if (net < 100) return res.status(400).json({ success: false, message: 'Minimum payout amount is ₹100.' });

    const { isEmailConfigured } = require('../utils/emailService');
    if (isEmailConfigured()) {
      const nodemailer = require('nodemailer');
      const transporter = nodemailer.createTransport({ service: 'gmail', auth: { user: process.env.ALERT_EMAIL, pass: process.env.ALERT_EMAIL_PASSWORD } });
      // Never expose full account number in email — show last 4 digits only
      const decryptedAccount = decrypt(doctor.bankDetails.accountNumber || '');
      const maskedAccount = decryptedAccount.length >= 4
        ? `****${decryptedAccount.slice(-4)}`
        : '****';
      const safeDoctorName = String(doctor.name || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
      const safeUpiId = String(doctor.bankDetails?.upiId || 'N/A').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
      await transporter.sendMail({
        from: `"MindGuard Care" <${process.env.ALERT_EMAIL}>`,
        to: process.env.ALERT_EMAIL,
        subject: `Payout Request — Dr. ${safeDoctorName}`,
        html: `<p>Dr. ${safeDoctorName} has requested a payout of <strong>₹${net}</strong> for ${monthStr}.</p><p>Account ending: ${maskedAccount} | UPI: ${safeUpiId}</p>`,
      }).catch(() => {});
    }

    await Doctor.findByIdAndUpdate(doctor._id, {
      payoutStatus: 'requested',
      'payoutLedger.pendingPayout': net,
    });
    return res.json({ success: true, message: `Payout request of ₹${net} submitted. Processing within 3-5 business days.`, data: { amount: net } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}
