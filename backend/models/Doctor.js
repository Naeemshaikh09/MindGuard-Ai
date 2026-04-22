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
    
    // Enhanced Profile Fields (Phase 4 Task 2)
    videoIntroUrl: { type: String, default: '' }, // YouTube/Vimeo URL or Cloudinary video
    certifications: [{
      name: { type: String },
      issuingOrganization: { type: String },
      issueDate: { type: Date },
      expiryDate: { type: Date },
      credentialId: { type: String },
      credentialUrl: { type: String },
    }],
    awards: [{
      title: { type: String },
      issuingOrganization: { type: String },
      date: { type: Date },
      description: { type: String },
    }],
    successStories: { type: String, maxlength: 2000 }, // Anonymized patient success stories
    approachMethodology: { type: String, maxlength: 1500 }, // Detailed treatment approach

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

    // Availability Exceptions (holidays, breaks, custom schedules)
    availabilityExceptions: [
      {
        date: { type: Date, required: true },
        type: { type: String, enum: ['unavailable', 'custom_slots'], default: 'unavailable' },
        reason: { type: String, default: '' },
        customSlots: [{ type: String }], // For custom_slots type
      },
    ],

    // Availability Settings
    timezone: { type: String, default: 'Asia/Kolkata' },
    bufferTime: { type: Number, default: 15 }, // Minutes between sessions

    // Verification — 3-layer model (PDF Part 2, Section 11)
    verificationStatus: {
      type: String,
      enum: ['pending', 'under_review', 'approved', 'rejected', 'needs_correction'],
      default: 'pending',
    },
    verificationNotes: { type: String, default: '' },
    verifiedAt: { type: Date },
    isVerified: { type: Boolean, default: false },

    // Layer 1 — Identity Verification
    identityVerification: {
      aadhaarSubmitted: { type: Boolean, default: false },
      panSubmitted: { type: Boolean, default: false },
      selfieSubmitted: { type: Boolean, default: false },
      phoneVerified: { type: Boolean, default: false },
      emailVerified: { type: Boolean, default: false },
      identityStatus: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending' },
      identityNotes: { type: String, default: '' },
    },

    // Layer 2 — Credential Verification
    credentialVerification: {
      degreeVerified: { type: Boolean, default: false },
      registrationVerified: { type: Boolean, default: false },
      institutionVerified: { type: Boolean, default: false },
      credentialStatus: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending' },
      credentialNotes: { type: String, default: '' },
    },

    // Layer 3 — Platform Approval
    platformApproval: {
      profileComplete: { type: Boolean, default: false },
      adminReviewed: { type: Boolean, default: false },
      approvedBy: { type: String, default: '' },
      approvalNotes: { type: String, default: '' },
    },

    // Documents (file paths or URLs — stored privately via Cloudinary)
    documents: {
      degreeCertificate: { type: String, default: '' },
      registrationProof: { type: String, default: '' },
      governmentId: { type: String, default: '' },
      panCard: { type: String, default: '' },
      selfiePhoto: { type: String, default: '' },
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

    // Payout ledger (PDF Part 4, Section 22 + 84)
    payoutLedger: {
      totalGross: { type: Number, default: 0 },       // total collected from patients
      totalNet: { type: Number, default: 0 },          // 80% after platform commission
      totalCommission: { type: Number, default: 0 },   // 20% platform fee
      pendingPayout: { type: Number, default: 0 },     // not yet paid out
      completedPayout: { type: Number, default: 0 },   // already paid out
      lastPayoutDate: { type: Date },
      lastPayoutAmount: { type: Number, default: 0 },
    },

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

    // v2 arch: verification history (spec task 8.1) — append-only audit trail
    verificationHistory: [
      {
        status: { type: String },
        adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        timestamp: { type: Date, default: Date.now },
        notes: { type: String, default: '' },
      },
    ],

    // v2 arch: registration expiry monitoring (spec task 8.1)
    registrationExpiryDate: { type: Date, default: null },

    // v2 arch: DigiLocker integration flag (future — spec task 8.1)
    digilockerVerified: { type: Boolean, default: false },

    // v2 arch: bank details encryption flag (spec task 8.1)
    bankDetailsEncrypted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

doctorSchema.index({ verificationStatus: 1, isVerified: 1, isActive: 1 }); // public listing query
doctorSchema.index({ category: 1, languages: 1 });
doctorSchema.index({ rating: -1 });

// ─── Pre-save: encrypt sensitive bank details ─────────────────────────────────
// accountNumber and ifscCode are encrypted with AES-256-GCM before storage.
// The bankDetailsEncrypted flag is set to true after encryption.
// On read, decrypt before returning (handled in doctorController/doctorDashboardController).
doctorSchema.pre('save', async function () {
  try {
    const { encrypt } = require('../utils/encrypt');
    const bank = this.bankDetails;
    if (!bank) return;

    // Only encrypt if not already encrypted and values are present
    if (!this.bankDetailsEncrypted) {
      if (bank.accountNumber && !bank.accountNumber.includes(':')) {
        bank.accountNumber = encrypt(bank.accountNumber);
      }
      if (bank.ifscCode && !bank.ifscCode.includes(':')) {
        bank.ifscCode = encrypt(bank.ifscCode);
      }
      if (bank.panNumber && !bank.panNumber.includes(':')) {
        bank.panNumber = encrypt(bank.panNumber);
      }
      this.bankDetailsEncrypted = true;
    }
  } catch (err) {
    // Encryption failure must not silently pass — reject the save
    throw err;
  }
});

// ─── Post-find: decrypt sensitive bank details ────────────────────────────────
// Automatically decrypt bank details after reading from database
doctorSchema.post('find', function (docs) {
  if (!docs || !Array.isArray(docs)) return;
  const { decrypt } = require('../utils/encrypt');
  
  docs.forEach(doc => {
    if (doc.bankDetails && doc.bankDetailsEncrypted) {
      if (doc.bankDetails.accountNumber) {
        doc.bankDetails.accountNumber = decrypt(doc.bankDetails.accountNumber);
      }
      if (doc.bankDetails.ifscCode) {
        doc.bankDetails.ifscCode = decrypt(doc.bankDetails.ifscCode);
      }
      if (doc.bankDetails.panNumber) {
        doc.bankDetails.panNumber = decrypt(doc.bankDetails.panNumber);
      }
    }
  });
});

doctorSchema.post('findOne', function (doc) {
  if (!doc) return;
  const { decrypt } = require('../utils/encrypt');
  
  if (doc.bankDetails && doc.bankDetailsEncrypted) {
    if (doc.bankDetails.accountNumber) {
      doc.bankDetails.accountNumber = decrypt(doc.bankDetails.accountNumber);
    }
    if (doc.bankDetails.ifscCode) {
      doc.bankDetails.ifscCode = decrypt(doc.bankDetails.ifscCode);
    }
    if (doc.bankDetails.panNumber) {
      doc.bankDetails.panNumber = decrypt(doc.bankDetails.panNumber);
    }
  }
});

doctorSchema.post('findOneAndUpdate', function (doc) {
  if (!doc) return;
  const { decrypt } = require('../utils/encrypt');
  
  if (doc.bankDetails && doc.bankDetailsEncrypted) {
    if (doc.bankDetails.accountNumber) {
      doc.bankDetails.accountNumber = decrypt(doc.bankDetails.accountNumber);
    }
    if (doc.bankDetails.ifscCode) {
      doc.bankDetails.ifscCode = decrypt(doc.bankDetails.ifscCode);
    }
    if (doc.bankDetails.panNumber) {
      doc.bankDetails.panNumber = decrypt(doc.bankDetails.panNumber);
    }
  }
});

// ─── Encryption Hooks ─────────────────────────────────────────────────────────
// Encrypt sensitive bank details before saving (DPDP Act 2023 compliance)
const { encrypt, decrypt } = require('../utils/encrypt');

doctorSchema.pre('save', async function() {
  // Encrypt accountNumber if modified and not already encrypted
  if (this.isModified('bankDetails.accountNumber') && this.bankDetails.accountNumber) {
    // Check if already encrypted (contains colons from iv:tag:ciphertext format)
    if (!this.bankDetails.accountNumber.includes(':')) {
      try {
        this.bankDetails.accountNumber = encrypt(this.bankDetails.accountNumber);
      } catch (error) {
        throw error;
      }
    }
  }
  
  // Encrypt IFSC code if modified and not already encrypted
  if (this.isModified('bankDetails.ifscCode') && this.bankDetails.ifscCode) {
    if (!this.bankDetails.ifscCode.includes(':')) {
      try {
        this.bankDetails.ifscCode = encrypt(this.bankDetails.ifscCode);
      } catch (error) {
        throw error;
      }
    }
  }
});

// Helper method to get decrypted bank details
doctorSchema.methods.getDecryptedBankDetails = function() {
  try {
    return {
      accountNumber: this.bankDetails.accountNumber ? decrypt(this.bankDetails.accountNumber) : '',
      ifscCode: this.bankDetails.ifscCode ? decrypt(this.bankDetails.ifscCode) : '',
      accountName: this.bankDetails.accountName || '',
      panNumber: this.bankDetails.panNumber || '',
      upiId: this.bankDetails.upiId || '',
      phonePeNumber: this.bankDetails.phonePeNumber || '',
    };
  } catch (error) {
    throw new Error('Failed to decrypt bank details');
  }
};

module.exports = mongoose.model('Doctor', doctorSchema);
