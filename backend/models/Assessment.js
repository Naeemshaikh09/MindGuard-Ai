const mongoose = require('mongoose');

const assessmentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      required: true,
      enum: ['PHQ9', 'GAD7'],
    },
    answers: [
      {
        questionIndex: Number,
        answer: {
          type: Number,
          min: 0,
          max: 3,
        },
      },
    ],
    totalScore: {
      type: Number,
      required: true,
    },
    severity: {
      type: String,
      required: true,
      enum: ['minimal', 'mild', 'moderate', 'moderately_severe', 'severe'],
    },
    riskLevel: {
      type: String,
      required: true,
      enum: ['low', 'moderate', 'high', 'critical'],
    },
    recommendations: [
      {
        type: String,
      },
    ],
    // v2 arch: data retention — 5 years for assessments (clinical continuity)
    retentionExpiresAt: { type: Date, default: () => new Date(Date.now() + 5 * 365 * 24 * 60 * 60 * 1000) },
  },
  {
    timestamps: true,
  }
);

assessmentSchema.index({ userId: 1, createdAt: -1 });
assessmentSchema.index({ userId: 1, type: 1, createdAt: -1 }); // latest assessment by type query

module.exports = mongoose.model('Assessment', assessmentSchema);