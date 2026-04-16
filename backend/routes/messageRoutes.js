const express = require('express');
const router = express.Router();
const { protect, requireVerifiedDoctor } = require('../middleware/authMiddleware');
const { validateBody } = require('../utils/validation');
const { messageSchemas } = require('../utils/validation');
const { getMessages, sendMessage, getUnreadCount } = require('../controllers/messageController');

// Message routes - doctors need verification to access patient messages
router.get('/unread-count', protect, getUnreadCount);
router.get('/:bookingId', protect, getMessages); // Ownership check in controller
router.post('/:bookingId', protect, validateBody(messageSchemas.send), sendMessage); // Ownership check in controller

module.exports = router;
