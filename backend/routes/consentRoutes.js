const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { recordConsent, getMyConsents, triggerEmergency } = require('../controllers/consentController');

router.post('/record', protect, recordConsent);
router.get('/my', protect, getMyConsents);
router.post('/sessions/:bookingId/emergency', protect, triggerEmergency);

module.exports = router;
