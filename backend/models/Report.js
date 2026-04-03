const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema({
  reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  reportedUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reportedDoctor: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor' },
  reportType: {
    type: String,
    required: true,
    enum: ['inappropriate_content', 'harassment', 'spam', 'unprofessional_conduct', 'safety_concern', 'other'],
  },
  description: { type: String, maxlength: 1000 },
  bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking' },
  status: { type: String, enum: ['pending', 'reviewed', 'resolved', 'dismissed'], default: 'pending' },
  adminNotes: { type: String },
  resolvedAt: { type: Date },
}, { timestamps: true });

reportSchema.index({ status: 1, createdAt: -1 });
module.exports = mongoose.model('Report', reportSchema);
