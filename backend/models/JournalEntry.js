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
      maxlength: 10000, // increased to accommodate encrypted ciphertext (longer than plaintext)
      trim: true,
    },
    // Flag: true when content is AES-256-GCM encrypted (iv:tag:ciphertext format)
    // false/undefined = legacy plaintext entry — decrypt will return as-is
    contentEncrypted: { type: Boolean, default: false },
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
    retentionExpiresAt: { type: Date, default: null },
  },
  { timestamps: true }
);

journalEntrySchema.index({ userId: 1, createdAt: -1 });
// Note: text index on encrypted content is not useful — search is handled in controller
// by decrypting before matching (or using title-only text index)
journalEntrySchema.index({ userId: 1, title: 'text' });

// ─── Pre-save: encrypt content ────────────────────────────────────────────────
// Encrypts content field with AES-256-GCM before writing to MongoDB.
// Idempotent: skips if already encrypted (contentEncrypted flag is true).
journalEntrySchema.pre('save', function (next) {
  try {
    if (this.isModified('content') && !this.contentEncrypted) {
      const { encrypt } = require('../utils/encrypt');
      this.content = encrypt(this.content);
      this.contentEncrypted = true;
    }
    next();
  } catch (err) {
    next(err);
  }
});

module.exports = mongoose.model('JournalEntry', journalEntrySchema);