const mongoose = require('mongoose');

// Template programs (seeded, not user-specific)
const recoveryProgramSchema = new mongoose.Schema({
  title: { type: String, required: true },
  category: {
    type: String,
    enum: ['exam_stress', 'sleep_recovery', 'anxiety_stabilizer', 'burnout_recovery', 'breakup_healing', 'daily_calm'],
    required: true,
  },
  description: { type: String, default: '' },
  emoji: { type: String, default: '🌱' },
  durationDays: { type: Number, default: 7 },
  targetSeverity: [{ type: String }], // which severity bands this suits
  days: [
    {
      dayNumber: { type: Number },
      title: { type: String },
      tasks: [{ type: String }],
      affirmation: { type: String },
      exercise: { type: String },
    },
  ],
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

// User's progress in a program
const userProgramProgressSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  programId: { type: mongoose.Schema.Types.ObjectId, ref: 'RecoveryProgram', required: true },
  currentDay: { type: Number, default: 1 },
  status: { type: String, enum: ['active', 'completed', 'paused', 'abandoned'], default: 'active' },
  completedDays: [{ type: Number }],
  startedAt: { type: Date, default: Date.now },
  completedAt: { type: Date },
  notes: { type: String, default: '' },
  progressScore: { type: Number, default: 0 }, // 0-100
}, { timestamps: true });

userProgramProgressSchema.index({ userId: 1, status: 1 });

module.exports = {
  RecoveryProgram: mongoose.model('RecoveryProgram', recoveryProgramSchema),
  UserProgramProgress: mongoose.model('UserProgramProgress', userProgramProgressSchema),
};
