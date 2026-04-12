// DoctorVerificationEvent.js
// Separate collection for verification history — avoids unbounded array growth on Doctor document.
// Spec: admin-console/design.md — DoctorVerificationEvent Model
// Each admin verification action appends one document here instead of pushing to Doctor.verificationHistory.
const mongoose = require('mongoose');

const doctorVerificationEventSchema = new mongoose.Schema(
  {
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: true,
      index: true,
    },
    layer: {
      type: String,
      enum: ['identity', 'credential', 'platform', 'overall'],
      required: true,
    },
    fromStatus: { type: String, default: '' },
    toStatus: {
      type: String,
      enum: ['pending', 'under_review', 'approved', 'rejected', 'needs_correction', 'verified'],
      required: true,
    },
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    // Denormalized for display without join
    adminDisplayName: { type: String, default: '' },
    notes: { type: String, default: '' },
    ipAddress: { type: String, default: '' },
    timestamp: { type: Date, default: Date.now },
  },
  {
    // No updatedAt — this collection is append-only
    timestamps: { createdAt: 'timestamp', updatedAt: false },
  }
);

// Indexes per spec: admin-console/design.md
doctorVerificationEventSchema.index({ doctorId: 1, timestamp: -1 });
doctorVerificationEventSchema.index({ adminId: 1, timestamp: -1 });

// Append-only guard — block any update or delete at the model level
doctorVerificationEventSchema.pre(['findOneAndUpdate', 'updateOne', 'updateMany', 'deleteOne', 'deleteMany', 'findOneAndDelete'], function () {
  throw new Error('DoctorVerificationEvent is append-only. Updates and deletes are not permitted.');
});

module.exports = mongoose.model('DoctorVerificationEvent', doctorVerificationEventSchema);
