const mongoose = require('mongoose');

const doctorSchema = new mongoose.Schema(
  {
    // Basic info
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    photo: { type: String, default: '' },
    gender: { type: String, enum: ['male', 'female', 'other', 'prefer_not_to_say'], default: 'prefer_not_to_say' },

    // Professional
    category: {
      type: String,
      required: true,
      enum: ['counselor', 'psychologist', 'clinical_psychologist', 'psychiatrist'],
    },
    specializations: [{ type: String }],
    degree: { type: String, required: true },
    university: { type: String },
    registrationNumber: { type: String, required: true },
    issuingAuthority: { type: String },
    yearsOfExperience: { type: Number, default: 0 },
    bio: { type: String, maxlength: 1000 },

    // Languages
    languages: [{ type: String }],

    // Session info
    sessionFees: {
      thirtyMin: { type: Number, default: 299 },
      fortyFiveMin: { type: Number, default: 499 },
      sixtyMin: { type: Number, default: 799 },
    },
    sessionModes: [{ type: String, enum: ['video', 'audio', 'chat'] }],

    // Availability — array of { day: 'monday', slots: ['09:00', '10:00'] }
    availability: [
      {
        day: { type: String, enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] },
        slots: [{ type: String }],
      },
    ],

    // Verification
    verificationStatus: {
      type: String,
      enum: ['pending', 'under_review', 'approved', 'rejected'],
      default: 'pending',
    },
    verificationNotes: { type: String, default: '' },
    verifiedAt: { type: Date },
    isVerified: { type: Boolean, default: false },

    // Documents (file paths or URLs)
    documents: {
      degreeCertificate: { type: String, default: '' },
      registrationProof: { type: String, default: '' },
      governmentId: { type: String, default: '' },
    },

    // Bank/payout
    bankDetails: {
      accountNumber: { type: String, default: '' },
      ifscCode: { type: String, default: '' },
      accountName: { type: String, default: '' },
      panNumber: { type: String, default: '' },
      upiId: { type: String, default: '' },
      phonePeNumber: { type: String, default: '' },
      paytmNumber: { type: String, default: '' },
    },

    // Stats
    totalSessions: { type: Number, default: 0 },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0 },

    // Status
    isActive: { type: Boolean, default: true },
    isOnline: { type: Boolean, default: false },
    lastActiveAt: { type: Date, default: Date.now },
    payoutStatus: { type: String, enum: ['pending', 'requested', 'paid'], default: 'pending' },
    timezone: { type: String, default: 'Asia/Kolkata' },

    // Approach
    approachStyle: { type: String, default: '' },
    sessionExpectations: { type: String, default: '' },

    // 2FA (TOTP) — Section 2 of security PDF
    twoFactorSecret: { type: String, default: '' },
    twoFactorEnabled: { type: Boolean, default: false },
    twoFactorVerified: { type: Boolean, default: false }, // true after first successful verify
  },
  { timestamps: true }
);

doctorSchema.index({ verificationStatus: 1, isActive: 1 });
doctorSchema.index({ category: 1, languages: 1 });
doctorSchema.index({ rating: -1 });

module.exports = mongoose.model('Doctor', doctorSchema);
