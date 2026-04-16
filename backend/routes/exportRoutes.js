const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { validateBody } = require('../utils/validation');
const { exportSchemas } = require('../utils/validation');
const { exportUserData, requestPDFReport, getPDFReportStatus } = require('../controllers/exportController');

router.get('/my-data', protect, exportUserData);
router.post('/pdf-report', protect, validateBody(exportSchemas.requestPDFReport), requestPDFReport);
router.get('/pdf-report/:jobId', protect, getPDFReportStatus);

module.exports = router;
