/**
 * Mandatory 2FA Enforcement for Verified Doctors
 * 
 * Part of: Phase 2 - Doctor Verification Pipeline
 * 
 * Requirements:
 * - All verified doctors must have 2FA enabled
 * - Grace period: 7 days after verification
 * - Email reminders after 3 days if not set up
 * - Blocks access to patient data routes if 2FA not enabled after grace period
 */

const Doctor = require('../models/Doctor');
const logger = require('../utils/logger');

/**
 * Middleware to enforce 2FA for verified doctors
 * Allows 7-day grace period after verification
 */
const require2FAForDoctor = async (req, res, next) => {
  try {
    // Only apply to doctors
    if (!req.user || req.user.role !== 'doctor') {
      return next();
    }

    // Check if 2FA is already enabled
    if (req.user.twoFactorEnabled) {
      return next();
    }

    // Get doctor profile to check verification status
    const doctor = await Doctor.findOne({ userId: req.user._id }).select('isVerified verifiedAt').lean();

    if (!doctor) {
      return res.status(404).json({ 
        success: false, 
        message: 'Doctor profile not found' 
      });
    }

    // Only enforce for verified doctors
    if (!doctor.isVerified || !doctor.verifiedAt) {
      return next();
    }

    // Calculate grace period end (7 days after verification)
    const gracePeriodEnd = new Date(doctor.verifiedAt);
    gracePeriodEnd.setDate(gracePeriodEnd.getDate() + 7);

    const now = new Date();

    // If still within grace period, allow access but warn
    if (now <= gracePeriodEnd) {
      const daysRemaining = Math.ceil((gracePeriodEnd - now) / (24 * 60 * 60 * 1000));
      
      // Log warning
      logger.warn(`Doctor ${doctor._id} accessing without 2FA - ${daysRemaining} days remaining in grace period`);
      
      // Add warning to response headers
      res.set('X-2FA-Warning', `2FA setup required. ${daysRemaining} days remaining.`);
      res.set('X-2FA-Grace-Period-End', gracePeriodEnd.toISOString());
      
      return next();
    }

    // Grace period expired - block access
    logger.warn(`Doctor ${doctor._id} blocked from access - 2FA not enabled after grace period`);

    return res.status(403).json({
      success: false,
      message: '2FA is mandatory for verified doctors. Please set up 2FA to continue accessing patient data.',
      requires2FA: true,
      gracePeriodExpired: true,
      verifiedAt: doctor.verifiedAt,
      gracePeriodEnd: gracePeriodEnd.toISOString()
    });
  } catch (error) {
    logger.error('require2FAForDoctor middleware error:', error);
    return res.status(500).json({ 
      success: false, 
      message: 'Server error during 2FA check' 
    });
  }
};

/**
 * Check if doctor needs 2FA reminder email
 * Called by cron job to send reminders
 * 
 * @returns {Promise<Array>} Array of doctors needing reminders
 */
async function getDoctorsNeedingReminder() {
  try {
    const User = require('../models/User');
    
    // Find verified doctors without 2FA
    const doctors = await Doctor.find({
      isVerified: true,
      verifiedAt: { $exists: true }
    }).select('_id userId verifiedAt email name').lean();

    const needsReminder = [];

    for (const doctor of doctors) {
      // Get user to check 2FA status
      const user = await User.findById(doctor.userId).select('twoFactorEnabled').lean();
      
      if (!user || user.twoFactorEnabled) {
        continue; // Skip if 2FA already enabled
      }

      const verifiedAt = new Date(doctor.verifiedAt);
      const now = new Date();
      const daysSinceVerification = Math.floor((now - verifiedAt) / (24 * 60 * 60 * 1000));

      // Send reminder at day 3 and day 6
      if (daysSinceVerification === 3 || daysSinceVerification === 6) {
        const daysRemaining = 7 - daysSinceVerification;
        needsReminder.push({
          doctorId: doctor._id,
          userId: doctor.userId,
          email: doctor.email,
          name: doctor.name,
          verifiedAt: doctor.verifiedAt,
          daysSinceVerification,
          daysRemaining
        });
      }
    }

    return needsReminder;
  } catch (error) {
    logger.error('Error getting doctors needing 2FA reminder:', error);
    return [];
  }
}

/**
 * Send 2FA reminder email to doctor
 * 
 * @param {Object} doctor - Doctor object with email, name, daysRemaining
 */
async function send2FAReminderEmail(doctor) {
  try {
    const { isEmailConfigured } = require('../utils/emailService');
    
    if (!isEmailConfigured()) {
      logger.warn('Email not configured - skipping 2FA reminder');
      return;
    }

    const nodemailer = require('nodemailer');
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.ALERT_EMAIL,
        pass: process.env.ALERT_EMAIL_PASSWORD
      }
    });

    const safeName = String(doctor.name || 'Doctor').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const daysText = doctor.daysRemaining === 1 ? '1 day' : `${doctor.daysRemaining} days`;

    await transporter.sendMail({
      from: `"MindGuard Care" <${process.env.ALERT_EMAIL}>`,
      to: doctor.email,
      subject: '🔒 Action Required: Enable 2FA for Your MindGuard Account',
      html: `
        <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:32px;background:#f8fafc;border-radius:16px;">
          <h2 style="color:#6c63ff;">🔒 Two-Factor Authentication Required</h2>
          <p style="color:#475569;">Hi Dr. ${safeName},</p>
          <p style="color:#475569;">
            As a verified healthcare provider on MindGuard Care, you are required to enable 
            Two-Factor Authentication (2FA) to access patient data.
          </p>
          <div style="background:#fff3cd;border-left:4px solid #ffc107;padding:16px;margin:16px 0;border-radius:8px;">
            <strong style="color:#856404;">⏰ ${daysText} remaining</strong>
            <p style="color:#856404;margin:8px 0 0 0;font-size:14px;">
              After this period, you will not be able to access patient data until 2FA is enabled.
            </p>
          </div>
          <p style="color:#475569;">
            Setting up 2FA takes less than 2 minutes and significantly improves the security 
            of your account and patient data.
          </p>
          <a href="${process.env.FRONTEND_URL}/settings?tab=security" 
             style="display:inline-block;background:linear-gradient(135deg,#6c63ff,#8b5cf6);color:white;padding:12px 24px;border-radius:10px;text-decoration:none;font-weight:700;margin-top:16px;">
            Enable 2FA Now →
          </a>
          <p style="color:#94a3b8;font-size:12px;margin-top:24px;">
            MindGuard Care · DPDP Act 2023 Compliant
          </p>
        </div>
      `
    });

    logger.info(`Sent 2FA reminder to doctor ${doctor.doctorId}: ${daysText} remaining`);
  } catch (error) {
    logger.error(`Error sending 2FA reminder to doctor ${doctor.doctorId}:`, error);
  }
}

module.exports = {
  require2FAForDoctor,
  getDoctorsNeedingReminder,
  send2FAReminderEmail
};
