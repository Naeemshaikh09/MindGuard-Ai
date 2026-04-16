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
  querySchemas,

  // Middleware
  validateBody,
  validateQuery,
  validateParams,
  validateMongoId,
};
