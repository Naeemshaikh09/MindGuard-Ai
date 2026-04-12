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

      // Notify doctor
      if (doctor.email && isEmailConfigured()) {
        const nodemailer = require('nodemailer');
        const transporter = nodemailer.createTransport({
          service: 'gmail',
          auth: { user: process.env.ALERT_EMAIL, pass: process.env.ALERT_EMAIL_PASSWORD },
        });
        await transporter.sendMail({
          from: `"MindGuard Care" <${process.env.ALERT_EMAIL}>`,
          to: doctor.email,
          subject: 'Your MindGuard Care registration has expired',
          html: `<p>Hi Dr. ${doctor.name},</p><p>Your professional registration expired on <strong>${doctor.registrationExpiryDate?.toDateString()}</strong>. Your profile has been temporarily suspended.</p><p>Please renew your registration and contact us to restore your account.</p><p>MindGuard Care Team</p>`,
        }).catch(() => {});
      }

      // Notify admin
      if (process.env.ALERT_EMAIL && isEmailConfigured()) {
        const nodemailer = require('nodemailer');
        const transporter = nodemailer.createTransport({
          service: 'gmail',
          auth: { user: process.env.ALERT_EMAIL, pass: process.env.ALERT_EMAIL_PASSWORD },
        });
        await transporter.sendMail({
          from: `"MindGuard Care" <${process.env.ALERT_EMAIL}>`,
          to: process.env.ALERT_EMAIL,
          subject: `Doctor registration expired: Dr. ${doctor.name}`,
          html: `<p>Dr. ${doctor.name}'s registration expired on ${doctor.registrationExpiryDate?.toDateString()}. Their profile has been suspended. Review in admin panel.</p>`,
        }).catch(() => {});
      }

      logger.info(`registrationExpiryJob: suspended Dr. ${doctor.name} (${doctor._id})`);
    } catch (err) {
      logger.error(`registrationExpiryJob: error processing ${doctor._id}: ${err.message}`);
    }
  }
};
