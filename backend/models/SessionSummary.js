const mongoose = require('mongoose');

const sessionSummarySchema = new mongoose.Schema(
  {
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, unique: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },

    // AI-generated content
    summary: { type: String, default: '' },
    emotionalThemes: [{ type: String }],
    keyPoints: [{ type: String }],
    copingRecommendations: [{ type: String }],
    riskFlags: [{ type: String }],
    nextGoals: [{ type: String }],
    followUpInterval: { type: String, default: '2 weeks' }, // suggested next session

    // Doctor notes (SOAP format)
    doctorNotes: {
      subjective: { type: String, default: '' },
      objective: { type: String, default: '' },
      assessment: { type: String, default: '' },
      plan: { type: String, default: '' },
    },

    // Live session transcript (from Web Speech API)
    transcript: { type: String, default: '' },

    // Sentiment analysis
    overallSentiment: { type: String, enum: ['positive', 'negative', 'neutral', 'mixed'], default: 'neutral' },
    riskLevel: { type: String, enum: ['low', 'moderate', 'high', 'critical'], default: 'low' },

    // Status
    isGeneratedByAI: { type: Boolean, default: false },
    isReviewedByDoctor: { type: Boolean, default: false },
    reviewedAt: { type: Date },
    // v2 arch: data retention — 5 years for session summaries (clinical continuity)
    retentionExpiresAt: { type: Date, default: () => new Date(Date.now() + 5 * 365 * 24 * 60 * 60 * 1000) },
  },
  { timestamps: true }
);

// bookingId unique index is created by unique:true in schema definition
sessionSummarySchema.index({ userId: 1, createdAt: -1 });
sessionSummarySchema.index({ doctorId: 1, createdAt: -1 });

module.exports = mongoose.model('SessionSummary', sessionSummarySchema);
