/**
 * Input Validation Utilities using Joi
 * 
 * Centralized validation schemas for all API endpoints
 */

const Joi = require('joi');

// ─── Common Validation Patterns ─────────────────────────────────────────────

const patterns = {
  email: Joi.string().email().lowercase().trim().max(255),
  password: Joi.string().min(8).max(128).pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/),
  phone: Joi.string().pattern(/^\+?[1-9]\d{1,14}$/),
  mongoId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/),
  url: Joi.string().uri(),
  date: Joi.date().iso(),
  otp: Joi.string().length(6).pattern(/^\d{6}$/),
};

// ─── Auth Validation Schemas ────────────────────────────────────────────────

const authSchemas = {
  register: Joi.object({
    name: Joi.string().min(2).max(100).trim().required(),
    email: patterns.email.required(),
    password: patterns.password.required(),
    phone: patterns.phone.optional(),
    dateOfBirth: patterns.date.optional(),
    gender: Joi.string().valid('male', 'female', 'other', 'prefer-not-to-say').optional(),
  }),

  login: Joi.object({
    email: patterns.email.required(),
    password: Joi.string().required(),
  }),

  verifyOTP: Joi.object({
    phone: patterns.phone.required(),
    otp: patterns.otp.required(),
  }),

  resetPassword: Joi.object({
    email: patterns.email.required(),
  }),

  updatePassword: Joi.object({
    token: Joi.string().required(),
    password: patterns.password.required(),
  }),

  refreshToken: Joi.object({
    refreshToken: Joi.string().required(),
  }),
};

// ─── Doctor Validation Schemas ──────────────────────────────────────────────

const doctorSchemas = {
  register: Joi.object({
    name: Joi.string().min(2).max(100).trim().required(),
    email: patterns.email.required(),
    password: patterns.password.required(),
    phone: patterns.phone.required(),
    specialization: Joi.string().valid(
      'Psychiatrist',
      'Psychologist',
      'Counselor',
      'Therapist',
      'Social Worker'
    ).required(),
    licenseNumber: Joi.string().min(5).max(50).required(),
    experience: Joi.number().integer().min(0).max(70).required(),
    languages: Joi.array().items(Joi.string()).min(1).required(),
    bio: Joi.string().max(1000).optional(),
    education: Joi.string().max(500).optional(),
    consultationFee: Joi.number().min(0).max(100000).required(),
  }),

  update: Joi.object({
    name: Joi.string().min(2).max(100).trim().optional(),
    phone: patterns.phone.optional(),
    specialization: Joi.string().valid(
      'Psychiatrist',
      'Psychologist',
      'Counselor',
      'Therapist',
      'Social Worker'
    ).optional(),
    experience: Joi.number().integer().min(0).max(70).optional(),
    languages: Joi.array().items(Joi.string()).min(1).optional(),
    bio: Joi.string().max(1000).optional(),
    education: Joi.string().max(500).optional(),
    consultationFee: Joi.number().min(0).max(100000).optional(),
    availability: Joi.array().items(Joi.object({
      day: Joi.string().valid('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday').required(),
      slots: Joi.array().items(Joi.string()).required(),
    })).optional(),
  }),
};

// ─── Booking Validation Schemas ─────────────────────────────────────────────

const bookingSchemas = {
  create: Joi.object({
    doctorId: patterns.mongoId.required(),
    scheduledAt: patterns.date.required(),
    reason: Joi.string().max(500).optional(),
    couponCode: Joi.string().max(50).optional(),
  }),

  update: Joi.object({
    status: Joi.string().valid('pending', 'confirmed', 'completed', 'cancelled').required(),
    notes: Joi.string().max(1000).optional(),
  }),

  reschedule: Joi.object({
    scheduledAt: patterns.date.required(),
  }),
};

// ─── Assessment Validation Schemas ──────────────────────────────────────────

const assessmentSchemas = {
  submit: Joi.object({
    answers: Joi.array().items(Joi.object({
      questionId: Joi.string().required(),
      answer: Joi.alternatives().try(
        Joi.string(),
        Joi.number(),
        Joi.array().items(Joi.string())
      ).required(),
    })).min(1).required(),
  }),
};

// ─── Mood Log Validation Schemas ────────────────────────────────────────────

const moodSchemas = {
  create: Joi.object({
    mood: Joi.string().valid('very-bad', 'bad', 'neutral', 'good', 'very-good').required(),
    note: Joi.string().max(500).optional(),
    activities: Joi.array().items(Joi.string()).optional(),
    triggers: Joi.array().items(Joi.string()).optional(),
  }),
};

// ─── Journal Validation Schemas ─────────────────────────────────────────────

const journalSchemas = {
  create: Joi.object({
    title: Joi.string().max(200).optional(),
    content: Joi.string().max(10000).required(),
    mood: Joi.string().valid('very-bad', 'bad', 'neutral', 'good', 'very-good').optional(),
    tags: Joi.array().items(Joi.string()).optional(),
    isPrivate: Joi.boolean().optional(),
  }),

  update: Joi.object({
    title: Joi.string().max(200).optional(),
    content: Joi.string().max(10000).optional(),
    mood: Joi.string().valid('very-bad', 'bad', 'neutral', 'good', 'very-good').optional(),
    tags: Joi.array().items(Joi.string()).optional(),
    isPrivate: Joi.boolean().optional(),
  }),
};

// ─── Payment Validation Schemas ─────────────────────────────────────────────

const paymentSchemas = {
  createOrder: Joi.object({
    amount: Joi.number().min(1).max(1000000).required(),
    currency: Joi.string().valid('INR', 'USD').default('INR'),
    bookingId: patterns.mongoId.optional(),
  }),

  verifyPayment: Joi.object({
    razorpay_order_id: Joi.string().required(),
    razorpay_payment_id: Joi.string().required(),
    razorpay_signature: Joi.string().required(),
  }),
};

// ─── Coupon Validation Schemas ──────────────────────────────────────────────

const couponSchemas = {
  create: Joi.object({
    code: Joi.string().uppercase().min(3).max(50).required(),
    discountType: Joi.string().valid('percentage', 'fixed').required(),
    discountValue: Joi.number().min(0).required(),
    maxDiscount: Joi.number().min(0).optional(),
    minPurchase: Joi.number().min(0).optional(),
    validFrom: patterns.date.required(),
    validUntil: patterns.date.required(),
    usageLimit: Joi.number().integer().min(1).optional(),
    isActive: Joi.boolean().default(true),
  }),

  apply: Joi.object({
    code: Joi.string().required(),
    amount: Joi.number().min(0).required(),
  }),

  validate: Joi.object({
    code: Joi.string().required(),
  }),

  update: Joi.object({
    isActive: Joi.boolean().optional(),
    usageLimit: Joi.number().integer().min(1).optional(),
    validUntil: patterns.date.optional(),
  }),
};

// ─── Subscription Validation Schemas ────────────────────────────────────────

const subscriptionSchemas = {
  upgrade: Joi.object({
    planId: Joi.string().valid('free', 'plus', 'care').required(),
  }),

  cancel: Joi.object({
    reason: Joi.string().max(500).optional(),
  }),
};

// ─── Chat Validation Schemas ────────────────────────────────────────────────

const chatSchemas = {
  sendMessage: Joi.object({
    message: Joi.string().min(1).max(5000).required(),
    sessionId: patterns.mongoId.optional(),
  }),
};

// ─── Session Validation Schemas ─────────────────────────────────────────────

const sessionSchemas = {
  create: Joi.object({
    bookingId: patterns.mongoId.required(),
    scheduledAt: patterns.date.required(),
  }),
};

// ─── Message Validation Schemas ─────────────────────────────────────────────

const messageSchemas = {
  send: Joi.object({
    recipientId: patterns.mongoId.required(),
    content: Joi.string().min(1).max(2000).required(),
    bookingId: patterns.mongoId.optional(),
  }),
};

// ─── Notification Validation Schemas ────────────────────────────────────────

const notificationSchemas = {
  markRead: Joi.object({
    notificationIds: Joi.array().items(patterns.mongoId).min(1).required(),
  }),
};

// ─── Forum Validation Schemas ───────────────────────────────────────────────

const forumSchemas = {
  createPost: Joi.object({
    title: Joi.string().min(5).max(200).required(),
    content: Joi.string().min(10).max(5000).required(),
    category: Joi.string().valid('general', 'support', 'success-stories', 'resources', 'questions').optional(),
    tags: Joi.array().items(Joi.string().max(50)).max(5).optional(),
    isAnonymous: Joi.boolean().default(false),
  }),

  addComment: Joi.object({
    content: Joi.string().min(1).max(1000).required(),
  }),

  reportPost: Joi.object({
    reason: Joi.string().valid('spam', 'harassment', 'inappropriate', 'misinformation', 'other').required(),
    details: Joi.string().max(500).optional(),
  }),
};

// ─── Intake Form Validation Schemas ─────────────────────────────────────────

const intakeSchemas = {
  submit: Joi.object({
    medicalHistory: Joi.string().max(2000).optional(),
    currentMedications: Joi.string().max(1000).optional(),
    allergies: Joi.string().max(500).optional(),
    emergencyContact: Joi.object({
      name: Joi.string().max(100).required(),
      phone: patterns.phone.required(),
      relationship: Joi.string().max(50).required(),
    }).optional(),
    symptoms: Joi.array().items(Joi.string()).optional(),
    previousTherapy: Joi.boolean().optional(),
    concerns: Joi.string().max(2000).optional(),
  }),

  generateSummary: Joi.object({
    bookingId: patterns.mongoId.required(),
  }),
};

// ─── Two Factor Auth Validation Schemas ─────────────────────────────────────

const twoFactorSchemas = {
  verify: Joi.object({
    token: Joi.string().length(6).pattern(/^\d{6}$/).required(),
  }),

  disable: Joi.object({
    token: Joi.string().length(6).pattern(/^\d{6}$/).required(),
  }),
};

// ─── Admin Validation Schemas ───────────────────────────────────────────────

const adminSchemas = {
  moderatePost: Joi.object({
    action: Joi.string().valid('approve', 'remove', 'escalate').required(),
    reason: Joi.string().max(500).optional(),
  }),

  cancelBooking: Joi.object({
    reason: Joi.string().min(5).max(500).required(),
  }),

  markNoShow: Joi.object({
    party: Joi.string().valid('user', 'doctor').default('user'),
  }),

  forumBan: Joi.object({
    reason: Joi.string().min(5).max(500).required(),
  }),

  processRefund: Joi.object({
    reason: Joi.string().min(5).max(500).required(),
  }),

  addUserNote: Joi.object({
    note: Joi.string().min(1).max(2000).required(),
    category: Joi.string().valid('general', 'support', 'billing', 'technical', 'compliance').optional(),
  }),

  updateFeatureFlags: Joi.object({
    flags: Joi.object().pattern(Joi.string(), Joi.boolean()).required(),
  }),

  requestCorrection: Joi.object({
    reason: Joi.string().min(10).max(1000).required(),
    fields: Joi.array().items(Joi.string()).min(1).required(),
  }),

  rejectDoctor: Joi.object({
    reason: Joi.string().min(10).max(1000).required(),
  }),

  bulkAssign: Joi.object({
    doctorIds: Joi.array().items(patterns.mongoId).min(1).max(50).required(),
    adminId: patterns.mongoId.required(),
  }),
};

// ─── Export Validation Schemas ──────────────────────────────────────────────

const exportSchemas = {
  requestPDFReport: Joi.object({
    reportType: Joi.string().valid('wellness', 'assessment', 'mood', 'journal', 'complete').default('complete'),
    dateRange: Joi.object({
      startDate: patterns.date.optional(),
      endDate: patterns.date.optional(),
    }).optional(),
  }),
};

// ─── Care Path Validation Schemas ───────────────────────────────────────────

const carePathSchemas = {
  generate: Joi.object({
    assessmentId: patterns.mongoId.optional(),
    symptoms: Joi.array().items(Joi.string()).optional(),
    goals: Joi.array().items(Joi.string()).optional(),
  }),
};

// ─── Recovery Program Validation Schemas ────────────────────────────────────

const recoverySchemas = {
  startProgram: Joi.object({
    programId: patterns.mongoId.required(),
  }),

  completeDay: Joi.object({
    programId: patterns.mongoId.required(),
    day: Joi.number().integer().min(1).max(365).required(),
    notes: Joi.string().max(500).optional(),
  }),
};

// ─── Consent Validation Schemas ─────────────────────────────────────────────

const consentSchemas = {
  record: Joi.object({
    type: Joi.string().valid('terms', 'privacy', 'data_sharing', 'recording', 'emergency_contact').required(),
    version: Joi.string().max(20).required(),
    agreed: Joi.boolean().required(),
    metadata: Joi.object().optional(),
  }),

  triggerEmergency: Joi.object({
    reason: Joi.string().min(10).max(500).required(),
    severity: Joi.string().valid('low', 'medium', 'high', 'critical').default('high'),
  }),
};

// ─── Doctor Dashboard Validation Schemas ────────────────────────────────────

const doctorDashboardSchemas = {
  updateAvailability: Joi.object({
    availability: Joi.array().items(Joi.object({
      day: Joi.string().valid('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday').required(),
      slots: Joi.array().items(Joi.string()).required(),
    })).min(1).required(),
  }),

  updateBankDetails: Joi.object({
    accountNumber: Joi.string().min(8).max(20).optional(),
    ifscCode: Joi.string().length(11).uppercase().optional(),
    accountName: Joi.string().max(100).optional(),
    panNumber: Joi.string().length(10).uppercase().optional(),
    upiId: Joi.string().max(100).optional(),
    phonePeNumber: patterns.phone.optional(),
    paytmNumber: patterns.phone.optional(),
  }),

  createReport: Joi.object({
    type: Joi.string().valid('bug', 'feature', 'abuse', 'other').required(),
    title: Joi.string().min(5).max(200).required(),
    description: Joi.string().min(10).max(2000).required(),
    priority: Joi.string().valid('low', 'medium', 'high').default('medium'),
  }),

  updateProfile: Joi.object({
    name: Joi.string().min(2).max(100).optional(),
    bio: Joi.string().max(1000).optional(),
    approachStyle: Joi.string().max(500).optional(),
    sessionExpectations: Joi.string().max(500).optional(),
    languages: Joi.array().items(Joi.string()).optional(),
    specializations: Joi.array().items(Joi.string()).optional(),
    sessionModes: Joi.array().items(Joi.string().valid('video', 'audio', 'chat')).optional(),
    sessionFees: Joi.object({
      video: Joi.number().min(0).max(100000).optional(),
      audio: Joi.number().min(0).max(100000).optional(),
      chat: Joi.number().min(0).max(100000).optional(),
    }).optional(),
    availability: Joi.array().items(Joi.object({
      day: Joi.string().required(),
      slots: Joi.array().items(Joi.string()).required(),
    })).optional(),
    photo: Joi.string().uri().optional().allow(''),
  }),
};

// ─── Upload Validation Schemas ──────────────────────────────────────────────

const uploadSchemas = {
  doctorDocuments: Joi.object({
    doctorId: patterns.mongoId.required(),
  }),

  single: Joi.object({
    folder: Joi.string().valid('uploads', 'profile-photos', 'doctor-documents', 'reports').default('uploads'),
  }),
};

// ─── Query Parameter Validation ─────────────────────────────────────────────

const querySchemas = {
  pagination: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(10),
    sort: Joi.string().optional(),
    order: Joi.string().valid('asc', 'desc').default('desc'),
  }),

  dateRange: Joi.object({
    startDate: patterns.date.optional(),
    endDate: patterns.date.optional(),
  }),

  search: Joi.object({
    q: Joi.string().max(200).optional(),
    category: Joi.string().optional(),
    status: Joi.string().optional(),
  }),
};

// ─── Validation Middleware ──────────────────────────────────────────────────

/**
 * Create validation middleware for request body
 */
const validateBody = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const errors = error.details.map((detail) => ({
        field: detail.path.join('.'),
        message: detail.message,
      }));

      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors,
      });
    }

    req.body = value;
    next();
  };
};

/**
 * Create validation middleware for query parameters
 */
const validateQuery = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.query, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const errors = error.details.map((detail) => ({
        field: detail.path.join('.'),
        message: detail.message,
      }));

      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors,
      });
    }

    req.query = value;
    next();
  };
};

/**
 * Create validation middleware for route parameters
 */
const validateParams = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.params, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const errors = error.details.map((detail) => ({
        field: detail.path.join('.'),
        message: detail.message,
      }));

      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors,
      });
    }

    req.params = value;
    next();
  };
};

/**
 * Validate MongoDB ObjectId
 */
const validateMongoId = validateParams(Joi.object({
  id: patterns.mongoId.required(),
}));

module.exports = {
  // Patterns
  patterns,

  // Schemas
  authSchemas,
  doctorSchemas,
  bookingSchemas,
  assessmentSchemas,
  moodSchemas,
  journalSchemas,
  paymentSchemas,
  couponSchemas,
  subscriptionSchemas,
  chatSchemas,
  sessionSchemas,
  messageSchemas,
  notificationSchemas,
  forumSchemas,
  intakeSchemas,
  twoFactorSchemas,
  adminSchemas,
  exportSchemas,
  carePathSchemas,
  recoverySchemas,
  consentSchemas,
  doctorDashboardSchemas,
  uploadSchemas,
  querySchemas,

  // Middleware
  validateBody,
  validateQuery,
  validateParams,
  validateMongoId,
};
