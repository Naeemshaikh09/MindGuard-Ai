const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { completeSession, generateSummary, getSummary, saveDoctorNotes, getSessionHistory, downloadSessionReport, createDailyRoom } = require('../controllers/sessionController');

router.get('/my-history', protect, getSessionHistory);
router.post('/create-room', protect, createDailyRoom);
router.post('/:bookingId/complete', protect, completeSession);
router.post('/:bookingId/generate-summary', protect, generateSummary);
router.get('/:bookingId/summary', protect, getSummary);
router.get('/:bookingId/report/download', protect, downloadSessionReport);
router.put('/:bookingId/doctor-notes', protect, saveDoctorNotes);

module.exports = router;
