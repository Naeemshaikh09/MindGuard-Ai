const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { exportUserData } = require('../controllers/exportController');

router.get('/my-data', protect, exportUserData);

module.exports = router;
