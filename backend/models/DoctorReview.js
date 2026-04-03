const mongoose = require('mongoose');

const doctorReviewSchema = new mongoose.Schema(
  {
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, maxlength: 500, default: '' },
    isAnonymous: { type: Boolean, default: true },
  },
  { timestamps: true }
);

doctorReviewSchema.index({ doctorId: 1, userId: 1 }, { unique: true });

module.exports = mongoose.model('DoctorReview', doctorReviewSchema);
