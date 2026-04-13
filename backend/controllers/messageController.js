const DirectMessage = require('../models/DirectMessage');
const Booking = require('../models/Booking');
const { createNotification } = require('./notificationController');

// ─── GET /api/messages/:bookingId ─────────────────────────────────────────────
const getMessages = async (req, res) => {
  try {
    const { bookingId } = req.params;
    if (!bookingId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid booking ID' });
    }
    const booking = await Booking.findById(bookingId);
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });

    // Only the patient or the assigned doctor can read messages
    const isPatient = booking.userId.toString() === req.user._id.toString();
    const Doctor = require('../models/Doctor');
    const doctorProfile = await Doctor.findOne({ _id: booking.doctorId }).select('_id').lean();
    const isDoctorOwner = doctorProfile && req.user.linkedDoctorId &&
      doctorProfile._id.toString() === req.user.linkedDoctorId.toString();
    if (!isPatient && !isDoctorOwner && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const messages = await DirectMessage.find({ bookingId }).sort('createdAt').limit(100);

    // Mark unread as read
    await DirectMessage.updateMany(
      { bookingId, senderId: { $ne: req.user._id }, isRead: false },
      { isRead: true }
    );

    return res.json({ success: true, data: { messages } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── POST /api/messages/:bookingId ────────────────────────────────────────────
const sendMessage = async (req, res) => {
  try {
    const { bookingId } = req.params;
    if (!bookingId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid booking ID' });
    }
    const { content } = req.body;
    if (!content?.trim()) return res.status(400).json({ success: false, message: 'Message content required' });

    // Content length cap — prevent oversized payloads
    if (content.trim().length > 5000) {
      return res.status(400).json({ success: false, message: 'Message too long. Maximum 5000 characters.' });
    }

    // Per-user rate limit: 20 messages per minute per booking
    try {
      const redis = require('../utils/redisClient');
      const rKey = `msg:rate:${req.user._id}:${bookingId}`;
      const count = await redis.incr(rKey);
      if (count === 1) await redis.expire(rKey, 60);
      if (count > 20) {
        return res.status(429).json({ success: false, message: 'Sending too fast. Please slow down.' });
      }
    } catch { /* Redis unavailable — allow */ }

    const booking = await Booking.findById(bookingId)
      .populate('userId', 'displayName')
      .populate('doctorId', 'name');
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });

    // Determine sender role — only patient or assigned doctor can send
    const isPatient = booking.userId._id.toString() === req.user._id.toString();
    const Doctor = require('../models/Doctor');
    const doctorProfile = await Doctor.findOne({ _id: booking.doctorId }).select('_id').lean();
    const isDoctorOwner = doctorProfile && req.user.linkedDoctorId &&
      doctorProfile._id.toString() === req.user.linkedDoctorId.toString();
    if (!isPatient && !isDoctorOwner && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }
    const senderRole = isPatient ? 'patient' : 'doctor';

    const message = await DirectMessage.create({
      bookingId,
      senderId: req.user._id,
      senderRole,
      content: content.trim(),
    });

    // Emit real-time to booking room
    try {
      const { getIo } = require('../utils/socketHandler');
      getIo().to(`booking_${bookingId}`).emit('direct_message', message);
    } catch { /* socket not initialized */ }

    // Notify the other party
    const recipientId = isPatient ? booking.doctorId._id : booking.userId._id;
    const senderName = isPatient ? booking.userId.displayName : `Dr. ${booking.doctorId.name}`;
    createNotification(
      recipientId,
      'system',
      `New message from ${senderName}`,
      content.trim().slice(0, 100),
      `/bookings/${bookingId}/messages`,
    ).catch(() => {});

    return res.status(201).json({ success: true, data: { message } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET /api/messages/unread-count ──────────────────────────────────────────
const getUnreadCount = async (req, res) => {
  try {
    const bookings = await Booking.find({ userId: req.user._id }).select('_id');
    const bookingIds = bookings.map(b => b._id);
    const count = await DirectMessage.countDocuments({
      bookingId: { $in: bookingIds },
      senderId: { $ne: req.user._id },
      isRead: false,
    });
    return res.json({ success: true, data: { count } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getMessages, sendMessage, getUnreadCount };
