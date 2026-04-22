const express = require('express');
const router = express.Router();
const { protect, requireVerifiedDoctor } = require('../middleware/authMiddleware');
const { validateBody } = require('../utils/validation');
const { doctorDashboardSchemas } = require('../utils/validation');

// Safe error response — never leak internal error messages in production
function safeErr(res, err) {
  const isProd = process.env.NODE_ENV === 'production';
  return res.status(500).json({ success: false, message: isProd ? 'An internal error occurred.' : err.message });
}
const {
  getDoctorDashboard, getDoctorSessions, getDoctorPatients,
  updateAvailability, getDoctorEarnings, requestPayout,
  createReport, getAdminReports, resolveReport,
  getDoctorReviews,
} = require('../controllers/doctorDashboardController');

// Patient-data routes — require verified doctor + 2FA configured
router.get('/dashboard', protect, requireVerifiedDoctor, getDoctorDashboard);
router.get('/sessions', protect, requireVerifiedDoctor, getDoctorSessions);
router.get('/patients', protect, requireVerifiedDoctor, getDoctorPatients);
router.get('/earnings', protect, requireVerifiedDoctor, getDoctorEarnings);
router.get('/reviews', protect, requireVerifiedDoctor, getDoctorReviews);
router.post('/payout-request', protect, requireVerifiedDoctor, requestPayout);

// Availability and profile — accessible without full verification gate
router.put('/availability', protect, validateBody(doctorDashboardSchemas.updateAvailability), updateAvailability);

// Bank details / UPI setup for payouts
router.put('/bank-details', protect, validateBody(doctorDashboardSchemas.updateBankDetails), async (req, res) => {
  try {
    const { accountNumber, ifscCode, accountName, panNumber, upiId, phonePeNumber, paytmNumber } = req.body;
    const Doctor = require('../models/Doctor');
    const { encrypt } = require('../utils/encrypt');
    const User = require('../models/User');
    const user = await User.findById(req.user._id).select('linkedDoctorId');
    if (!user?.linkedDoctorId) return res.status(404).json({ success: false, message: 'Doctor profile not found' });

    const updates = {
      'bankDetails.accountName': accountName || '',
      'bankDetails.upiId': upiId || '',
      'bankDetails.phonePeNumber': phonePeNumber || '',
      'bankDetails.paytmNumber': paytmNumber || '',
    };
    if (accountNumber) updates['bankDetails.accountNumber'] = encrypt(accountNumber);
    if (ifscCode) updates['bankDetails.ifscCode'] = encrypt(ifscCode);
    if (panNumber) updates['bankDetails.panNumber'] = encrypt(panNumber);

    await Doctor.findByIdAndUpdate(user.linkedDoctorId, updates);
    return res.json({ success: true, message: 'Bank details updated successfully.' });
  } catch (err) {
    return safeErr(res, err);
  }
});

// Report routes
router.post('/reports/create', protect, validateBody(doctorDashboardSchemas.createReport), createReport);
router.get('/reports', protect, getAdminReports);
router.put('/reports/:id', protect, resolveReport);

// Doctor conversations — list all bookings with message threads (patient-data)
router.get('/conversations', protect, requireVerifiedDoctor, async (req, res) => {
  try {
    const User = require('../models/User');
    const Booking = require('../models/Booking');
    const DirectMessage = require('../models/DirectMessage');
    const user = await User.findById(req.user._id).select('linkedDoctorId');
    if (!user?.linkedDoctorId) return res.status(404).json({ success: false, message: 'Doctor profile not found' });

    const bookings = await Booking.find({ doctorId: user.linkedDoctorId, status: { $in: ['upcoming', 'completed'] } })
      .populate('userId', 'displayName avatar currentRiskLevel')
      .sort({ date: -1 })
      .limit(50)
      .lean();

    const conversations = await Promise.all(bookings.map(async (b) => {
      const lastMsg = await DirectMessage.findOne({ bookingId: b._id }).sort({ createdAt: -1 }).lean();
      const unread = await DirectMessage.countDocuments({ bookingId: b._id, senderId: { $ne: req.user._id }, isRead: false });
      return { bookingId: b._id, date: b.date, time: b.time, patient: b.userId, lastMessage: lastMsg, unreadCount: unread };
    }));

    return res.json({ success: true, data: { conversations } });
  } catch (err) {
    return safeErr(res, err);
  }
});

// Doctor profile update — accessible without full verification (for pending doctors to update profile)
router.put('/profile', protect, validateBody(doctorDashboardSchemas.updateProfile), async (req, res) => {
  try {
    const Doctor = require('../models/Doctor');
    const User = require('../models/User');
    const user = await User.findById(req.user._id).select('linkedDoctorId');
    if (!user?.linkedDoctorId) return res.status(404).json({ success: false, message: 'Doctor profile not found' });

    const allowed = [
      'name', 'bio', 'approachStyle', 'sessionExpectations',
      'languages', 'specializations', 'sessionModes',
      'sessionFees', 'availability',
    ];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }
    // Validate photo URL — only allow http/https to prevent XSS via javascript: URIs
    if (req.body.photo !== undefined) {
      const photo = String(req.body.photo || '');
      if (photo === '' || photo.startsWith('http://') || photo.startsWith('https://')) {
        updates.photo = photo;
      }
    }
    // Note: documents are updated only via /api/upload/doctor-documents — not here

    const doctor = await Doctor.findByIdAndUpdate(user.linkedDoctorId, updates, { returnDocument: 'after' });
    return res.json({ success: true, message: 'Profile updated.', data: { doctor } });
  } catch (err) {
    return safeErr(res, err);
  }
});

module.exports = router;
