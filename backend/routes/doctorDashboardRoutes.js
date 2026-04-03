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

// Report routes
router.post('/reports/create', protect, createReport);
router.get('/reports', protect, getAdminReports);
router.put('/reports/:id', protect, resolveReport);

module.exports = router;
