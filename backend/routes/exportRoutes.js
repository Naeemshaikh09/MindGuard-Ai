const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { exportUserData, requestPDFReport, getPDFReportStatus } = require('../controllers/exportController');

router.get('/my-data', protect, exportUserData);
router.post('/pdf-report', protect, requestPDFReport);
router.get('/pdf-report/:jobId', protect, getPDFReportStatus);

module.exports = router;
