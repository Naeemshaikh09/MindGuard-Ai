const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { getMessages, sendMessage, getUnreadCount } = require('../controllers/messageController');

router.get('/unread-count', protect, getUnreadCount);
router.get('/:bookingId', protect, getMessages);
router.post('/:bookingId', protect, sendMessage);

module.exports = router;
