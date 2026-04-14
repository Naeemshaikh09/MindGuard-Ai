// monthlyReconciliationJob.js — emails admin a monthly revenue reconciliation report
const Booking = require('../../models/Booking');
const Doctor = require('../../models/Doctor');
const nodemailer = require('nodemailer');
const logger = require('../logger');

async function monthlyReconciliationJob() {
  const { isEmailConfigured } = require('../../utils/emailService');
  if (!isEmailConfigured()) return;

  const lastMonth = new Date();
  lastMonth.setMonth(lastMonth.getMonth() - 1);
  const monthStr = lastMonth.toISOString().slice(0, 7);

  const result = await Booking.aggregate([
    { $match: { paymentStatus: 'paid', date: { $regex: `^${monthStr}` } } },
    { $group: { _id: null, totalGross: { $sum: '$amount' }, count: { $sum: 1 } } },
  ]);

  const gross = result[0]?.totalGross || 0;
  const count = result[0]?.count || 0;
  const platformRevenue = Math.round(gross * 0.2);
  const doctorPayouts = Math.round(gross * 0.8);

  const pendingPayouts = await Doctor.find({ 'payoutLedger.pendingPayout': { $gt: 0 } })
    .select('name email payoutLedger').lean();

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: process.env.ALERT_EMAIL, pass: process.env.ALERT_EMAIL_PASSWORD },
  });

  await transporter.sendMail({
    from: `"MindGuard AI" <${process.env.ALERT_EMAIL}>`,
    to: process.env.ALERT_EMAIL,
    subject: `Monthly Reconciliation Report — ${monthStr}`,
    html: `
      <h2>MindGuard Monthly Reconciliation — ${monthStr}</h2>
      <p><strong>Total Bookings Paid:</strong> ${count}</p>
      <p><strong>Total Gross:</strong> ₹${gross.toLocaleString()}</p>
      <p><strong>Platform Revenue (20%):</strong> ₹${platformRevenue.toLocaleString()}</p>
      <p><strong>Doctor Payouts (80%):</strong> ₹${doctorPayouts.toLocaleString()}</p>
      <hr/>
      <h3>Pending Payouts (${pendingPayouts.length} doctors)</h3>
      ${pendingPayouts.map(d => {
        const safeName = String(d.name || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
        return `<p>${safeName} — ₹${d.payoutLedger?.pendingPayout || 0}</p>`;
      }).join('')}
      <p><em>Please verify against Razorpay dashboard and process pending payouts.</em></p>
    `,
  });

  logger.info(`Monthly reconciliation: ${count} bookings, ₹${gross} gross, ${pendingPayouts.length} pending payouts`, { job: 'monthlyReconciliation' });
}

module.exports = monthlyReconciliationJob;
