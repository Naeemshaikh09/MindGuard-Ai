const mongoose = require('mongoose');

const journalEntrySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      default: 'Untitled Entry',
      maxlength: 100,
      trim: true,
    },
    content: {
      type: String,
      required: true,
      maxlength: 5000,
      trim: true,
    },
    mood: {
      type: String,
      enum: ['happy', 'calm', 'neutral', 'sad', 'anxious', 'angry', 'stressed', 'excited', 'tired', 'lonely'],
      default: 'neutral',
    },
    aiAnalysis: {
      emotions: {
        joy: { type: Number, default: 0 },
        sadness: { type: Number, default: 0 },
        anger: { type: Number, default: 0 },
        fear: { type: Number, default: 0 },
        surprise: { type: Number, default: 0 },
        neutral: { type: Number, default: 0 },
      },
      dominantEmotion: { type: String, default: 'neutral' },
      themes: [{ type: String }],
      suggestion: { type: String, default: '' },
      sentimentScore: { type: Number, default: 0 },
    },
    // v2 arch: user-controlled retention — deleted on account deletion
    retentionExpiresAt: { type: Date, default: null }, // null = user-controlled
  },
  {
    timestamps: true,
  }
);

journalEntrySchema.index({ userId: 1, createdAt: -1 });
journalEntrySchema.index({ userId: 1, content: 'text', title: 'text' }); // text search

module.exports = mongoose.model('JournalEntry', journalEntrySchema);