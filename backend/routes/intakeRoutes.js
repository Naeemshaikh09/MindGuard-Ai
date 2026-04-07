const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { submitIntake, getIntake, generateIntakeSummary } = require('../controllers/intakeController');

router.post('/generate', protect, generateIntakeSummary);
router.post('/:bookingId', protect, submitIntake);
router.get('/:bookingId', protect, getIntake);

module.exports = router;
