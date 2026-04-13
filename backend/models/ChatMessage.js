const mongoose = require('mongoose');

const chatMessageSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    sessionId: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      required: true,
      enum: ['user', 'assistant'],
    },
    content: {
      type: String,
      required: true,
      trim: true,
    },
    sentiment: {
      score: { type: Number, default: 0 },
      label: { type: String, default: 'neutral' },
      confidence: { type: Number, default: 0 },
    },
    emotions: {
      joy: { type: Number, default: 0 },
      sadness: { type: Number, default: 0 },
      anger: { type: Number, default: 0 },
      fear: { type: Number, default: 0 },
      surprise: { type: Number, default: 0 },
      disgust: { type: Number, default: 0 },
      neutral: { type: Number, default: 0 },
    },
    dominantEmotion: {
      type: String,
      default: 'neutral',
    },
    crisisFlag: {
      type: Boolean,
      default: false,
    },
    crisisLevel: {
      type: String,
      // Values emitted by crisisKeywords.js detectCrisis(): none, moderate, high, critical
      // 'low' is kept for backward compatibility with any existing documents
      enum: ['none', 'low', 'moderate', 'high', 'critical'],
      default: 'none',
    },
    performance: {
      responseTime: { type: Number, default: 0 }, // ms
      latency: { type: Number, default: 0 }, // ms
      processingTime: { type: Number, default: 0 }, // ms
      confidenceScore: { type: Number, default: 0 }, // AI confidence
    },
    metadata: {
      intent: { type: String, default: 'unknown' },
      category: { type: String, default: 'general' },
      device: { type: String },
      browser: { type: String },
      // v2 arch: mode flags — written by chatController for vent/student mode sessions
      ventMode: { type: Boolean, default: false },
      studentMode: { type: Boolean, default: false },
    },
    // v2 arch: data retention — 2 years for chat messages (DPDP Act 2023)
    retentionExpiresAt: { type: Date, default: () => new Date(Date.now() + 2 * 365 * 24 * 60 * 60 * 1000) },
  },
  {
    timestamps: true,
  }
);

chatMessageSchema.index({ userId: 1, sessionId: 1, createdAt: 1 });
// performance-blueprint §6.1: {userId, createdAt, role} for AI check-in distinct query
chatMessageSchema.index({ userId: 1, createdAt: -1, role: 1 });
chatMessageSchema.index({ crisisFlag: 1, crisisLevel: 1, createdAt: -1 });
// TTL index — auto-delete messages when retentionExpiresAt is reached (2 years)
// expireAfterSeconds: 0 means delete exactly at the retentionExpiresAt timestamp
chatMessageSchema.index({ retentionExpiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('ChatMessage', chatMessageSchema);