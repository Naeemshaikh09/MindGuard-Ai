const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
  getDoctorDashboard, getDoctorSessions, getDoctorPatients,
  updateAvailability, getDoctorEarnings, requestPayout,
  createReport, getAdminReports, resolveReport,
} = require('../controllers/doctorDashboardController');

// Doctor routes
router.get('/dashboard', protect, getDoctorDashboard);
router.get('/sessions', protect, getDoctorSessions);
router.get('/patients', protect, getDoctorPatients);
router.put('/availability', protect, updateAvailability);
router.get('/earnings', protect, getDoctorEarnings);
router.post('/payout-request', protect, requestPayout);

// Bank details / UPI setup for payouts
router.put('/bank-details', protect, async (req, res) => {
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
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Report routes
router.post('/reports/create', protect, createReport);
router.get('/reports', protect, getAdminReports);
router.put('/reports/:id', protect, resolveReport);

// Doctor profile update
router.put('/profile', protect, async (req, res) => {
  try {
    const Doctor = require('../models/Doctor');
    const User = require('../models/User');
    const user = await User.findById(req.user._id).select('linkedDoctorId');
    if (!user?.linkedDoctorId) return res.status(404).json({ success: false, message: 'Doctor profile not found' });

    const allowed = [
      'name', 'bio', 'approachStyle', 'sessionExpectations',
      'languages', 'specializations', 'sessionModes',
      'sessionFees', 'availability', 'photo', 'documents',
    ];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }

    const doctor = await Doctor.findByIdAndUpdate(user.linkedDoctorId, updates, { returnDocument: 'after' });
    return res.json({ success: true, message: 'Profile updated.', data: { doctor } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
