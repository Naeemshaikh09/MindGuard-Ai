const mongoose = require('mongoose');

const moodLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    mood: {
      type: String,
      required: true,
      enum: ['happy', 'calm', 'neutral', 'sad', 'anxious', 'angry', 'stressed', 'excited', 'tired', 'lonely'],
    },
    moodScore: {
      type: Number,
      required: true,
      min: 1,
      max: 10,
    },
    note: {
      type: String,
      maxlength: 500,
      trim: true,
      default: '',
    },
    activities: [
      {
        type: String,
        enum: [
          'exercise',
          'studying',
          'socializing',
          'working',
          'resting',
          'gaming',
          'reading',
          'meditation',
          'no_sleep',
          'eating_well',
          'outdoor',
          'creative',
          'family_time',
        ],
      },
    ],
    sleepHours: {
      type: Number,
      min: 0,
      max: 24,
      default: 7,
    },
    energyLevel: {
      type: Number,
      min: 1,
      max: 10,
      default: 5,
    },
    // v2 arch: data retention — 3 years for mood logs (DPDP Act 2023)
    retentionExpiresAt: { type: Date, default: () => new Date(Date.now() + 3 * 365 * 24 * 60 * 60 * 1000) },
  },
  {
    timestamps: true,
  }
);

moodLogSchema.index({ userId: 1, createdAt: -1 });
moodLogSchema.index({ userId: 1, mood: 1, createdAt: -1 });
// TTL index — auto-delete mood logs when retentionExpiresAt is reached (3 years)
moodLogSchema.index({ retentionExpiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('MoodLog', moodLogSchema);