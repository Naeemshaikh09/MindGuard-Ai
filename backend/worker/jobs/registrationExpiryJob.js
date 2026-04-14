// registrationExpiryJob.js — spec task 22.1
// Daily at 02:00 IST: expire doctors whose registrationExpiryDate has passed
// Also sends advance warnings at 30 days and 7 days before expiry
const logger = require('../logger');

module.exports = async function registrationExpiryJob() {
  const Doctor = require('../../models/Doctor');
  const AuditLog = require('../../models/AuditLog');
  const { isEmailConfigured } = require('../../utils/emailService');

  const now = new Date();
  
  // Find doctors with expired registrations
  const expiredDoctors = await Doctor.find({
    registrationExpiryDate: { $lte: now },
    isVerified: true,
  }).select('_id name email registrationExpiryDate');

  // Find doctors expiring in 30 days
  const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const thirtyOneDaysFromNow = new Date(now.getTime() + 31 * 24 * 60 * 60 * 1000);
  const expiring30Days = await Doctor.find({
    registrationExpiryDate: { $gte: thirtyDaysFromNow, $lt: thirtyOneDaysFromNow },
    isVerified: true,
  }).select('_id name email registrationExpiryDate');

  // Find doctors expiring in 7 days
  const sevenDaysFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const eightDaysFromNow = new Date(now.getTime() + 8 * 24 * 60 * 60 * 1000);
  const expiring7Days = await Doctor.find({
    registrationExpiryDate: { $gte: sevenDaysFromNow, $lt: eightDaysFromNow },
    isVerified: true,
  }).select('_id name email registrationExpiryDate');

  logger.info(`registrationExpiryJob: ${expiredDoctors.length} expired, ${expiring30Days.length} expiring in 30 days, ${expiring7Days.length} expiring in 7 days`);

  if (!expiredDoctors.length && !expiring30Days.length && !expiring7Days.length) {
    logger.info('registrationExpiryJob: no action needed');
    return;
  }

  // Create transporter once for all emails in this run
  let transporter = null;
  if (isEmailConfigured()) {
    const nodemailer = require('nodemailer');
    transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: process.env.ALERT_EMAIL, pass: process.env.ALERT_EMAIL_PASSWORD },
    });
  }

  // Process expired registrations
  for (const doctor of expiredDoctors) {
    try {
      await Doctor.findByIdAndUpdate(doctor._id, {
        isVerified: false,
        $push: {
          verificationHistory: {
            status: 'rejected',
            adminId: null,
            timestamp: now,
            notes: 'Registration expired automatically',
          },
        },
      });

      await AuditLog.create({
        action: 'doctor_registration_expired',
        resource: 'doctor',
        resourceId: doctor._id.toString(),
        metadata: { name: doctor.name, expiredAt: doctor.registrationExpiryDate },
      }).catch(() => {});

      if (transporter) {
        const esc = (s) => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
        const safeName = esc(doctor.name);
        const safeDate = esc(doctor.registrationExpiryDate?.toDateString());

        // Notify doctor
        if (doctor.email) {
          await transporter.sendMail({
            from: `"MindGuard Care" <${process.env.ALERT_EMAIL}>`,
            to: doctor.email,
            subject: 'Your MindGuard Care registration has expired',
            html: `<p>Hi Dr. ${safeName},</p><p>Your professional registration expired on <strong>${safeDate}</strong>. Your profile has been temporarily suspended.</p><p>Please renew your registration and contact us to restore your account.</p><p>MindGuard Care Team</p>`,
          }).catch(() => {});
        }

        // Notify admin
        await transporter.sendMail({
          from: `"MindGuard Care" <${process.env.ALERT_EMAIL}>`,
          to: process.env.ALERT_EMAIL,
          subject: `Doctor registration expired: Dr. ${safeName}`,
          html: `<p>Dr. ${safeName}'s registration expired on ${safeDate}. Their profile has been suspended. Review in admin panel.</p>`,
        }).catch(() => {});
      }

      logger.info(`registrationExpiryJob: suspended Dr. ${doctor.name} (${doctor._id})`);
    } catch (err) {
      logger.error(`registrationExpiryJob: error processing ${doctor._id}: ${err.message}`);
    }
  }

  // Send 30-day advance warnings
  for (const doctor of expiring30Days) {
    if (transporter && doctor.email) {
      try {
        const esc = (s) => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
        const safeName = esc(doctor.name);
        const safeDate = esc(doctor.registrationExpiryDate?.toDateString());

        await transporter.sendMail({
          from: `"MindGuard Care" <${process.env.ALERT_EMAIL}>`,
          to: doctor.email,
          subject: '⚠️ Registration Renewal Required - 30 Days Remaining',
          html: `
            <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:32px;background:#f8fafc;border-radius:16px;">
              <h2 style="color:#f59e0b;">⚠️ Registration Renewal Required</h2>
              <p style="color:#475569;">Hi Dr. ${safeName},</p>
              <p style="color:#475569;">
                Your professional registration will expire on <strong>${safeDate}</strong> (30 days from now).
              </p>
              <div style="background:#fef3c7;border-left:4px solid #f59e0b;padding:16px;margin:16px 0;border-radius:8px;">
                <strong style="color:#92400e;">Action Required</strong>
                <p style="color:#92400e;margin:8px 0 0 0;font-size:14px;">
                  Please renew your registration and update your documents to avoid profile suspension.
                </p>
              </div>
              <a href="${process.env.FRONTEND_URL}/doctor-profile?tab=documents" 
                 style="display:inline-block;background:linear-gradient(135deg,#6c63ff,#8b5cf6);color:white;padding:12px 24px;border-radius:10px;text-decoration:none;font-weight:700;margin-top:16px;">
                Update Registration →
              </a>
              <p style="color:#94a3b8;font-size:12px;margin-top:24px;">
                MindGuard Care · DPDP Act 2023 Compliant
              </p>
            </div>
          `,
        }).catch(() => {});
        logger.info(`registrationExpiryJob: sent 30-day warning to Dr. ${doctor.name}`);
      } catch (err) {
        logger.error(`registrationExpiryJob: error sending 30-day warning to ${doctor._id}: ${err.message}`);
      }
    }
  }

  // Send 7-day advance warnings
  for (const doctor of expiring7Days) {
    if (transporter && doctor.email) {
      try {
        const esc = (s) => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
        const safeName = esc(doctor.name);
        const safeDate = esc(doctor.registrationExpiryDate?.toDateString());

        await transporter.sendMail({
          from: `"MindGuard Care" <${process.env.ALERT_EMAIL}>`,
          to: doctor.email,
          subject: '🚨 URGENT: Registration Expires in 7 Days',
          html: `
            <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:32px;background:#f8fafc;border-radius:16px;">
              <h2 style="color:#dc2626;">🚨 URGENT: Registration Expiring Soon</h2>
              <p style="color:#475569;">Hi Dr. ${safeName},</p>
              <p style="color:#475569;">
                Your professional registration will expire on <strong>${safeDate}</strong> (7 days from now).
              </p>
              <div style="background:#fee2e2;border-left:4px solid #dc2626;padding:16px;margin:16px 0;border-radius:8px;">
                <strong style="color:#991b1b;">Immediate Action Required</strong>
                <p style="color:#991b1b;margin:8px 0 0 0;font-size:14px;">
                  Your profile will be automatically suspended if not renewed. Please update your registration immediately.
                </p>
              </div>
              <a href="${process.env.FRONTEND_URL}/doctor-profile?tab=documents" 
                 style="display:inline-block;background:#dc2626;color:white;padding:12px 24px;border-radius:10px;text-decoration:none;font-weight:700;margin-top:16px;">
                Renew Now →
              </a>
              <p style="color:#94a3b8;font-size:12px;margin-top:24px;">
                MindGuard Care · DPDP Act 2023 Compliant
              </p>
            </div>
          `,
        }).catch(() => {});
        logger.info(`registrationExpiryJob: sent 7-day warning to Dr. ${doctor.name}`);
      } catch (err) {
        logger.error(`registrationExpiryJob: error sending 7-day warning to ${doctor._id}: ${err.message}`);
      }
    }
  }

  logger.info(`registrationExpiryJob: complete - ${expiredDoctors.length} suspended, ${expiring30Days.length} 30-day warnings, ${expiring7Days.length} 7-day warnings`);
};
