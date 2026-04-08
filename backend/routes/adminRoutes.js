const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { require2FA } = require('../controllers/twoFactorController');
const { getAdminStats, getUsers, deleteForumPost, getCrisisAlerts, getRecentActivity, updateDoctorVerificationLayer, getDoctorVerificationDetail } = require('../controllers/adminController');
const { verifyDoctor, getAdminDoctors } = require('../controllers/doctorController');

// All admin routes require auth + 2FA (when enabled)
router.get('/stats', protect, require2FA, getAdminStats);
router.get('/users', protect, require2FA, getUsers);
router.get('/recent-activity', protect, require2FA, getRecentActivity);
router.delete('/forum/:postId', protect, require2FA, deleteForumPost);
router.get('/crisis-alerts', protect, require2FA, getCrisisAlerts);
router.get('/doctors', protect, require2FA, getAdminDoctors);
router.put('/doctors/:id/verify', protect, require2FA, verifyDoctor);
// 3-layer verification endpoints
router.get('/doctors/:id/verification', protect, require2FA, getDoctorVerificationDetail);
router.put('/doctors/:id/verification-layer', protect, require2FA, updateDoctorVerificationLayer);

module.exports = router;
