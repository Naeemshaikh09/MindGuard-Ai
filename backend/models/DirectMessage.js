const mongoose = require('mongoose');

const directMessageSchema = new mongoose.Schema({
  bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
  senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  senderRole: { type: String, enum: ['patient', 'doctor'], required: true },
  content: { type: String, required: true, maxlength: 2000, trim: true },
  isRead: { type: Boolean, default: false },
}, { timestamps: true });

directMessageSchema.index({ bookingId: 1, createdAt: 1 });
module.exports = mongoose.model('DirectMessage', directMessageSchema);
