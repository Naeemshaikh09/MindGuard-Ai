const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    displayName: {
      type: String,
      required: [true, 'Display name is required'],
      unique: true,
      trim: true,
      lowercase: true,
      minlength: 3,
      maxlength: 30,
    },
    avatar: {
      type: String,
      default: '🦉',
      enum: ['🦉', '🦊', '🐻', '🐱', '🐰', '🐼', '🐬', '🐢', '🦁', '🐨', '🐧', '🦌',
             '🦋', '🌟', '🌈', '🎭', '🌻', '🌙', '🔥', '💎', '🧠', '🩺'],
    },
    ageGroup: {
      type: String,
      enum: ['under18', '18-24', '25-34', '35-44', '45+'],
      default: '18-24',
    },
    gender: {
      type: String,
      enum: ['male', 'female', 'non-binary', 'prefer_not_to_say'],
      default: 'prefer_not_to_say',
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
    },
    wellnessScore: {
      type: Number,
      default: 50,
      min: 0,
      max: 100,
    },
    currentRiskLevel: {
      type: String,
      enum: ['low', 'moderate', 'high', 'critical'],
      default: 'low',
    },
    streakDays: {
      type: Number,
      default: 0,
    },
    lastCheckIn: {
      type: Date,
      default: Date.now,
    },
    isOnline: {
      type: Boolean,
      default: false,
    },
    lastActiveAt: {
      type: Date,
      default: Date.now,
    },
    sessionDuration: {
      type: Number, // Total seconds
      default: 0,
    },
    location: {
      country: String,
      city: String,
    },
    badges: [
      {
        type: String,
      },
    ],
    settings: {
      language: {
        type: String,
        default: 'en',
        enum: ['en', 'hi', 'mr'],
      },
      darkMode: {
        type: Boolean,
        default: false,
      },
      notifications: {
        type: Boolean,
        default: true,
      },
      weeklyReport: {
        type: Boolean,
        default: true,
      },
      // Feature 7 — Consent Dashboard (PDF Section 7)
      aiAnalysisEnabled: { type: Boolean, default: true },
      transcriptEnabled: { type: Boolean, default: true },
      whatsappEnabled: { type: Boolean, default: false },
      reportSharingEnabled: { type: Boolean, default: false },
      trustedContactEnabled: { type: Boolean, default: false },
    },
    
    // Reminder preferences for booking notifications
    reminderPreferences: {
      email: { type: Boolean, default: true },
      whatsapp: { type: Boolean, default: true },
      push: { type: Boolean, default: true },
    },
    emergencyContact: {
      name: {
        type: String,
        trim: true,
      },
      phone: {
        type: String,
        trim: true,
      },
    },
    isFirstLogin: {
      type: Boolean,
      default: true,
    },
    
    // Subscription fields
    subscriptionPlan: {
      type: String,
      enum: ['free', 'plus', 'care'],
      default: 'free',
    },
    subscriptionStatus: {
      type: String,
      enum: ['active', 'cancelled', 'expired', 'trial'],
      default: 'active',
    },
    
    // Usage limits for free plan
    dailyMessageCount: {
      type: Number,
      default: 0,
    },
    dailyMessageLimit: {
      type: Number,
      default: 20,
    },
    lastMessageDate: {
      type: Date,
      default: Date.now,
    },
    monthlyJournalCount: {
      type: Number,
      default: 0,
    },
    monthlyJournalLimit: {
      type: Number,
      default: 5,
    },
    lastJournalReset: {
      type: Date,
      default: Date.now,
    },
    // Email + Phone (optional — for notifications)
    email: { type: String, trim: true, lowercase: true },
    emailVerified: { type: Boolean, default: false },
    phone: { type: String, trim: true },
    phoneVerified: { type: Boolean, default: false },
    welcomeEmailSent: { type: Boolean, default: false },
    // Part 2 — Enhanced onboarding fields
    onboardingComplete: { type: Boolean, default: false },
    issueCategory: {
      type: [String],
      enum: ['anxiety', 'stress', 'depression', 'panic', 'relationship', 'academic_pressure', 'sleep_issues', 'work_stress', 'trauma', 'grief', 'other'],
      default: [],
    },
    urgencyLevel: { type: String, enum: ['low', 'moderate', 'high', 'crisis'], default: 'low' },
    sessionPreference: { type: String, enum: ['chat', 'audio', 'video'], default: 'video' },
    budgetRange: { type: String, enum: ['under_300', '300_500', '500_800', 'above_800'], default: '300_500' },
    doctorGenderPreference: { type: String, enum: ['male', 'female', 'no_preference'], default: 'no_preference' },
    priorTherapyHistory: { type: Boolean, default: false },
    workStatus: { type: String, enum: ['student', 'employed', 'self_employed', 'unemployed', 'other'], default: 'other' },
    city: { type: String, trim: true },
    role: {
      type: String,
      enum: [
        'patient', 'doctor',
        'admin',                  // existing — treated as super_admin for backward compat
        'developer',              // existing — treated as developer_ops for backward compat
        'super_admin',
        'verification_admin',
        'support_admin',
        'moderation_admin',
        'finance_admin',
        'developer_ops',
      ],
      default: 'patient',
    },
    linkedDoctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', default: null },
    // Social login
    googleId: { type: String },
    photo: { type: String },
    authMethod: { type: String, enum: ['email', 'google', 'phone'], default: 'email' },
    // 2FA (TOTP) — for admin accounts
    twoFactorSecret: { type: String, default: '' },
    twoFactorEnabled: { type: Boolean, default: false },
    // 2FA Backup Codes — 10 single-use codes (bcrypt hashed)
    backupCodes: [{
      code: { type: String }, // bcrypt hashed
      used: { type: Boolean, default: false },
      usedAt: { type: Date },
    }],
    // v2 arch: tokenVersion for cross-device logout invalidation
    tokenVersion: { type: Number, default: 0 },
    // v2 arch: last login tracking for account activity display
    lastLoginAt: { type: Date },
    lastLoginDevice: { type: String }, // user-agent hash
    lastLoginIP: { type: String },
    // Admin console: account suspension and inactivity deactivation (spec Req 4.6, 1.10)
    isSuspended: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    // Admin console: forum ban (spec Req 6.4)
    forumBannedUntil: { type: Date, default: null },
    // v2 arch: feature flags (runtime, no redeploy needed)
    featureFlags: {
      voiceAssistant: { type: Boolean, default: false },
      teleconsultation: { type: Boolean, default: false },
      corporateDashboard: { type: Boolean, default: false },
    },
  },
  {
    timestamps: true,
  }
);

// FIXED pre-save hook
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.updateStreak = function () {
  const now = new Date();

  if (!this.lastCheckIn) {
    this.streakDays = 1;
    this.lastCheckIn = now;
    return this.streakDays;
  }

  const last = new Date(this.lastCheckIn);
  const lastDay = new Date(last.getFullYear(), last.getMonth(), last.getDate());
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const diffDays = Math.floor((today - lastDay) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return this.streakDays;
  } else if (diffDays === 1) {
    this.streakDays += 1;
  } else {
    this.streakDays = 1;
  }

  this.lastCheckIn = now;
  return this.streakDays;
};

// Performance indexes
userSchema.index({ lastActiveAt: -1 });
userSchema.index({ currentRiskLevel: 1 });
userSchema.index({ 'settings.notifications': 1 });
userSchema.index({ onboardingComplete: 1 });
userSchema.index({ role: 1 });
userSchema.index({ linkedDoctorId: 1 }, { sparse: true });
userSchema.index({ createdAt: -1 });
// Uniqueness indexes — sparse so null values don't conflict
// (multiple users can have no email/phone, but two users can't share the same one)
userSchema.index({ email: 1 }, { unique: true, sparse: true });
userSchema.index({ phone: 1 }, { unique: true, sparse: true });
userSchema.index({ googleId: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model('User', userSchema);