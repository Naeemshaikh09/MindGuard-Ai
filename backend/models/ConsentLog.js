const mongoose = require('mongoose');

const consentLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  consentType: {
    type: String,
    required: true,
    enum: ['session_recording', 'ai_analysis', 'data_processing', 'onboarding', 'session_start', 'transcript', 'reportSharing', 'recording', 'dataRetention',
           'aiAnalysisEnabled', 'transcriptEnabled', 'whatsappEnabled', 'reportSharingEnabled', 'trustedContactEnabled'],
  },
  granted: { type: Boolean, required: true },
  value: { type: Boolean }, // alias for granted — v2 arch spec uses 'value'
  ipAddress: { type: String },
  userAgent: { type: String },
  // v2 arch: consent logs retained 7 years (DPDP Act 2023)
  retentionExpiresAt: { type: Date, default: () => new Date(Date.now() + 7 * 365 * 24 * 60 * 60 * 1000) },
}, { timestamps: true });

consentLogSchema.index({ userId: 1, consentType: 1 });
module.exports = mongoose.model('ConsentLog', consentLogSchema);
