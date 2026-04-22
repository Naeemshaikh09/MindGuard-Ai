const mongoose = require('mongoose');

const doctorReviewSchema = new mongoose.Schema(
  {
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, maxlength: 1000, default: '' },
    isAnonymous: { type: Boolean, default: true },
    
    // Helpful feature
    helpfulCount: { type: Number, default: 0 },
    helpfulBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    
    // Moderation
    isReported: { type: Boolean, default: false },
    reportedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    reportReason: { type: String, default: '' },
    isHidden: { type: Boolean, default: false },
    hiddenReason: { type: String, default: '' },
    
    // Doctor response
    doctorResponse: { type: String, maxlength: 500, default: '' },
    doctorRespondedAt: { type: Date },
  },
  { timestamps: true }
);

// Indexes
doctorReviewSchema.index({ doctorId: 1, userId: 1 }, { unique: true });
doctorReviewSchema.index({ doctorId: 1, createdAt: -1 });
doctorReviewSchema.index({ doctorId: 1, rating: -1 });
doctorReviewSchema.index({ doctorId: 1, helpfulCount: -1 });

module.exports = mongoose.model('DoctorReview', doctorReviewSchema);
