// registrationExpiryJob.js — spec task 22.1
// Daily at 02:00 IST: expire doctors whose registrationExpiryDate has passed
const logger = require('../logger');

module.exports = async function registrationExpiryJob() {
  const Doctor = require('../../models/Doctor');
  const AuditLog = require('../../models/AuditLog');
  const { isEmailConfigured } = require('../../utils/emailService');

  const now = new Date();
  const expiredDoctors = await Doctor.find({
    registrationExpiryDate: { $lte: now },
    isVerified: true,
  }).select('_id name email registrationExpiryDate');

  if (!expiredDoctors.length) {
    logger.info('registrationExpiryJob: no expired registrations found');
    return;
  }

  logger.info(`registrationExpiryJob: processing ${expiredDoctors.length} expired doctor(s)`);

  // Create transporter once for all emails in this run
  let transporter = null;
  if (isEmailConfigured()) {
    const nodemailer = require('nodemailer');
    transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: process.env.ALERT_EMAIL, pass: process.env.ALERT_EMAIL_PASSWORD },
    });
  }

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
};
