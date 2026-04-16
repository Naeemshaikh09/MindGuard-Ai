const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { validateBody } = require('../utils/validation');
const { consentSchemas } = require('../utils/validation');
const { recordConsent, getMyConsents, getLatestConsent, triggerEmergency } = require('../controllers/consentController');

router.post('/record', protect, validateBody(consentSchemas.record), recordConsent);
router.get('/my', protect, getMyConsents);
router.get('/latest/:type', protect, getLatestConsent);
router.post('/sessions/:bookingId/emergency', protect, validateBody(consentSchemas.triggerEmergency), triggerEmergency);

module.exports = router;
