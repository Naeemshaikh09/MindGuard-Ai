const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },

    // Session details
    date: { type: String, required: true }, // YYYY-MM-DD
    time: { type: String, required: true }, // HH:MM
    duration: { type: Number, enum: [30, 45, 60], default: 30 }, // minutes
    mode: { type: String, enum: ['video', 'audio', 'chat'], default: 'video' },
    language: { type: String, default: 'English' },
    reason: { type: String, maxlength: 500, default: '' },

    // Pricing
    amount: { type: Number, required: true },
    currency: { type: String, default: 'INR' },

    // Payment
    paymentStatus: { type: String, enum: ['pending', 'paid', 'failed', 'refunded', 'refund_pending'], default: 'pending' },
    paymentMethod: { type: String, default: '' },
    paymentId: { type: String, default: '' },
    invoiceId: { type: String, default: '' },

    // Session
    // 'draft' = created but payment not yet completed; transitions to 'upcoming' after payment verify
    status: { type: String, enum: ['draft', 'upcoming', 'in_progress', 'completed', 'cancelled', 'no_show'], default: 'draft' },
    sessionLink: { type: String, default: '' },
    sessionRoomId: { type: String, default: '' },

    // Post-session
    sessionSummary: { type: String, default: '' },
    doctorNotes: { type: String, default: '' },
    followUpDate: { type: Date },

    // Notifications
    reminderSent: { type: Boolean, default: false }, // Legacy field
    confirmationSent: { type: Boolean, default: false },
    
    // Enhanced reminder tracking
    remindersSent: {
      twentyFourHour: { type: Boolean, default: false },
      oneHour: { type: Boolean, default: false },
      fifteenMinute: { type: Boolean, default: false },
    },

    // Pre-session preparation data
    preSessionData: {
      mood: { type: Number, min: 1, max: 5 },
      goals: [{ type: String }],
      topics: { type: String, maxlength: 1000 },
      techCheck: {
        camera: { type: Boolean, default: false },
        microphone: { type: Boolean, default: false },
        internet: { type: Boolean, default: false },
      },
      checklist: {
        environment: { type: Boolean, default: false },
        device: { type: Boolean, default: false },
        mindset: { type: Boolean, default: false },
        notes: { type: Boolean, default: false },
      },
      completedAt: { type: Date },
    },

    // Cancellation
    cancelledBy: { type: String, enum: ['user', 'doctor', 'admin', ''], default: '' },
    cancellationReason: { type: String, default: '' },
    cancelledAt: { type: Date },
    // v2 arch: anonymization (account deletion) + retention (7yr for financial records)
    anonymizedAt: { type: Date },
    retentionExpiresAt: { type: Date, default: () => new Date(Date.now() + 7 * 365 * 24 * 60 * 60 * 1000) },

    // v2 arch: payment trust fields (spec task 25.2)
    razorpayOrderId: { type: String, default: '' },
    couponCode: { type: String, default: '' },
    discountAmount: { type: Number, default: 0 },
    gstAmount: { type: Number, default: 0 },
    totalAmount: { type: Number, default: 0 },
    paymentFailureCount: { type: Number, default: 0 },
    paymentAbuseFlagged: { type: Boolean, default: false },
  },
  { timestamps: true }
);

bookingSchema.index({ userId: 1, status: 1 });
bookingSchema.index({ doctorId: 1, date: 1 });
bookingSchema.index({ doctorId: 1, date: 1, status: 1 }); // for doctor dashboard queries
bookingSchema.index({ date: 1, time: 1, doctorId: 1 });
bookingSchema.index({ createdAt: -1 }); // for pagination
// Cron job index — session reminder queries this every 30 min
bookingSchema.index({ status: 1, date: 1, reminderSent: 1 });
// Follow-up reminder cron
bookingSchema.index({ userId: 1, createdAt: -1, status: 1 });
// Payment queries
bookingSchema.index({ paymentStatus: 1, createdAt: -1 });

module.exports = mongoose.model('Booking', bookingSchema);
