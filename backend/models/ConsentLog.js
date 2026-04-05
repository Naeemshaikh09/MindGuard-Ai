const mongoose = require('mongoose');

const consentLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  consentType: {
    type: String,
    required: true,
    enum: ['session_recording', 'ai_analysis', 'data_processing', 'onboarding', 'session_start', 'transcript', 'reportSharing', 'recording', 'dataRetention'],
  },
  granted: { type: Boolean, required: true },
  ipAddress: { type: String },
  userAgent: { type: String },
}, { timestamps: true });

consentLogSchema.index({ userId: 1, consentType: 1 });
module.exports = mongoose.model('ConsentLog', consentLogSchema);
