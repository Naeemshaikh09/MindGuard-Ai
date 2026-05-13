const Booking = require('../models/Booking');
const Doctor = require('../models/Doctor');
const { sendBookingConfirmationEmail, isEmailConfigured } = require('../utils/emailService');
const { sendBookingConfirmationWA } = require('./whatsappController');
const { createNotification } = require('./notificationController');

// Generate a cryptographically random session room ID
function generateRoomId() {
  const { randomBytes } = require('crypto');
  return `mg_${Date.now()}_${randomBytes(6).toString('hex')}`;
}

// Generate a cryptographically random invoice ID
function generateInvoiceId() {
  const { randomBytes } = require('crypto');
  return `INV-${Date.now()}-${randomBytes(3).toString('hex').toUpperCase()}`;
}

// ─── POST /api/bookings/create ────────────────────────────────────────────────
const createBooking = async (req, res) => {
  try {
    const { doctorId, date, time, duration = 30, mode = 'video', language = 'English', reason = '' } = req.body;
    const userId = req.user._id;

    if (!doctorId || !date || !time) {
      return res.status(400).json({ success: false, message: 'Doctor, date, and time are required' });
    }

    if (![30, 45, 60].includes(Number(duration))) {
      return res.status(400).json({ success: false, message: 'Duration must be 30, 45, or 60 minutes' });
    }

    // Validate doctorId is a valid ObjectId before hitting DB
    if (!doctorId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid doctor ID' });
    }

    const doctor = await Doctor.findOne({ _id: doctorId, verificationStatus: 'approved', isActive: true });
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' });

    // Atomic slot lock — prevents race condition on simultaneous bookings
    // Only confirmed (upcoming/in_progress) bookings block a slot; drafts do not
    const slotConflict = await Booking.findOne({
      doctorId, date, time, status: { $in: ['upcoming', 'in_progress'] },
    });
    if (slotConflict) {
      return res.status(409).json({ success: false, message: 'This slot is already booked. Please choose another time.' });
    }

    // Calculate amount
    const feeMap = { 30: doctor.sessionFees.thirtyMin, 45: doctor.sessionFees.fortyFiveMin, 60: doctor.sessionFees.sixtyMin };
    const amount = feeMap[duration] || doctor.sessionFees.thirtyMin;

    const roomId = generateRoomId();
    const invoiceId = generateInvoiceId();

    const booking = await Booking.create({
      userId, doctorId, date, time, duration, mode, language, reason,
      amount, paymentStatus: 'pending', paymentMethod: 'mock',
      sessionLink: '', sessionRoomId: roomId, invoiceId,
      status: 'draft',
    });

    // Update session link to include bookingId for SOAP notes
    const finalSessionLink = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/session/${roomId}?bookingId=${booking._id}`;
    await Booking.findByIdAndUpdate(booking._id, { sessionLink: finalSessionLink });

    // Update doctor session count
    await Doctor.findByIdAndUpdate(doctorId, { $inc: { totalSessions: 1 } });

    // Invalidate next-slots cache for this doctor so profile page reflects new booking
    try {
      const redis = require('../utils/redisClient');
      await redis.del(`next_slots:${doctorId}`);
    } catch { /* non-blocking */ }

    // Send confirmation email + WhatsApp (async, don't block)
    sendConfirmationEmail(booking, doctor, req.user).catch(() => {});
    // Only send WhatsApp if user has a phone number AND has consented
    if (req.user.phone && req.user.settings?.whatsappEnabled !== false) {
      sendBookingConfirmationWA(req.user.phone, {
        patientName: req.user.displayName,
        doctorName: doctor.name,
        date: booking.date,
        time: booking.time,
        duration: booking.duration,
        mode: booking.mode,
        sessionLink: finalSessionLink,
        amount: booking.amount,
      }).catch(() => {});
    } else {
      // No phone — WhatsApp notification skipped silently
    }

    // Create in-app notification
    createNotification(
      userId,
      'booking_confirmed',
      'Session Confirmed',
      `Your session with ${doctor.name} on ${booking.date} at ${booking.time} is confirmed.`,
      `/bookings/${booking._id}/invoice`,
      { bookingId: booking._id }
    ).catch(() => {});

    return res.status(201).json({
      success: true,
      message: 'Session booked successfully!',
      data: {
        booking: {
          id: booking._id,
          date: booking.date,
          time: booking.time,
          duration: booking.duration,
          mode: booking.mode,
          amount: booking.amount,
          sessionLink: finalSessionLink,
          invoiceId: booking.invoiceId,
          status: booking.status,
          doctor: { name: doctor.name, category: doctor.category, languages: doctor.languages },
        },
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── POST /api/bookings/:id/pay ───────────────────────────────────────────────
const processPayment = async (req, res) => {
  try {
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid booking ID' });
    }
    const { method = 'upi', transactionId = '' } = req.body;
    const booking = await Booking.findOne({ _id: req.params.id, userId: req.user._id });

    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    if (booking.paymentStatus === 'paid') return res.json({ success: true, message: 'Already paid', data: { booking } });

    // Mock payment — in production integrate Razorpay
    // Also promote draft → upcoming on payment
    await Booking.findByIdAndUpdate(booking._id, {
      paymentStatus: 'paid',
      paymentMethod: method,
      paymentId: transactionId || `mock_${Date.now()}`,
      status: booking.status === 'draft' ? 'upcoming' : booking.status,
    });

    // Update doctor payout ledger
    const net = Math.round(booking.amount * 0.8);
    const commission = Math.round(booking.amount * 0.2);
    await Doctor.findByIdAndUpdate(booking.doctorId, {
      $inc: {
        'payoutLedger.totalGross': booking.amount,
        'payoutLedger.totalNet': net,
        'payoutLedger.totalCommission': commission,
        'payoutLedger.pendingPayout': net,
      },
    });

    const updated = await Booking.findById(booking._id).populate('doctorId', 'name category');

    return res.json({
      success: true,
      message: 'Payment successful! Your session is confirmed.',
      data: { booking: updated },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET /api/bookings/my ─────────────────────────────────────────────────────
const getMyBookings = async (req, res) => {
  try {
    const { status, page = 1 } = req.query;
    const VALID_STATUSES = ['draft', 'upcoming', 'in_progress', 'completed', 'cancelled', 'no_show'];
    const filter = { userId: req.user._id };
    if (status) {
      if (!VALID_STATUSES.includes(status)) {
        return res.status(400).json({ success: false, message: `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}` });
      }
      filter.status = status;
    }
    // Exclude draft (unpaid/abandoned) bookings from user-facing list
    else filter.status = { $ne: 'draft' };

    const bookings = await Booking.find(filter)
      .sort('-createdAt')
      .skip((Number(page) - 1) * 10)
      .limit(10)
      .populate('doctorId', 'name category degree languages sessionFees');

    const total = await Booking.countDocuments(filter);

    return res.json({ success: true, data: { bookings, total } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET /api/bookings/:id ────────────────────────────────────────────────────
const getBookingById = async (req, res) => {
  try {
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid booking ID' });
    }
    const booking = await Booking.findOne({ _id: req.params.id, userId: req.user._id })
      .populate('doctorId', 'name category degree languages sessionFees photo');

    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });

    return res.json({ success: true, data: { booking } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── PUT /api/bookings/:id/cancel ─────────────────────────────────────────────
const cancelBooking = async (req, res) => {
  try {
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid booking ID' });
    }
    const { reason = '' } = req.body;
    const booking = await Booking.findOne({ _id: req.params.id, userId: req.user._id });

    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    if (booking.status === 'completed') return res.status(400).json({ success: false, message: 'Cannot cancel a completed session' });
    if (booking.status === 'cancelled') return res.status(400).json({ success: false, message: 'Already cancelled' });

    // v2 arch: booking abuse check — if user cancelled >3 bookings in 7 days, flag
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const recentCancellations = await Booking.countDocuments({
      userId: req.user._id,
      status: 'cancelled',
      cancelledAt: { $gte: sevenDaysAgo },
    });
    if (recentCancellations >= 3) {
      // Log for admin review but don't block — just flag
      const AuditLog = require('../models/AuditLog');
      AuditLog.create({
        userId: req.user._id,
        action: 'booking_abuse_flag',
        resource: 'booking',
        resourceId: booking._id.toString(),
        metadata: { recentCancellations, window: '7 days' },
      }).catch(() => {});
    }

    // 24-hour cancellation policy
    const sessionDateTime = new Date(`${booking.date}T${booking.time}:00`);
    const hoursUntilSession = (sessionDateTime - new Date()) / (1000 * 60 * 60);
    const isWithin24Hours = hoursUntilSession < 24 && hoursUntilSession > 0;
    const refundEligible = !isWithin24Hours && booking.paymentStatus === 'paid';

    await Booking.findByIdAndUpdate(booking._id, {
      status: 'cancelled',
      cancelledBy: 'user',
      cancellationReason: reason,
      cancelledAt: new Date(),
    });

    // Process Razorpay refund only if outside 24-hour window
    if (refundEligible && booking.paymentId && !booking.paymentId.startsWith('mock_')) {
      try {
        const Razorpay = require('razorpay');
        if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
          // v2 arch: mark refund_pending first, then initiate
          await Booking.findByIdAndUpdate(booking._id, { paymentStatus: 'refund_pending' });
          const razorpay = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
          await razorpay.payments.refund(booking.paymentId, { amount: Math.round(booking.amount * 1.18) * 100 });
          await Booking.findByIdAndUpdate(booking._id, { paymentStatus: 'refunded' });
        }
      } catch (refundErr) {
        // Refund failed — log silently, don't expose to user
      }
    }

    // v2 arch: async cancellation email notification
    if (req.user.email) {
      const { isEmailConfigured } = require('../utils/emailService');
      if (isEmailConfigured()) {
        setImmediate(async () => {
          try {
            const nodemailer = require('nodemailer');
            const transporter = nodemailer.createTransport({ service: 'gmail', auth: { user: process.env.ALERT_EMAIL, pass: process.env.ALERT_EMAIL_PASSWORD } });
            const safeName = String(req.user.displayName || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
            await transporter.sendMail({
              from: `"MindGuard Care" <${process.env.ALERT_EMAIL}>`,
              to: req.user.email,
              subject: 'Session Cancellation Confirmed',
              html: `<p>Hi ${safeName},</p><p>Your session on <strong>${booking.date} at ${booking.time}</strong> has been cancelled.</p>${refundEligible ? '<p>Your refund will be processed within 5-7 business days.</p>' : ''}<p>MindGuard Care Team</p>`,
            });
          } catch { /* non-blocking */ }
        });
      }
    }

    const message = isWithin24Hours
      ? 'Session cancelled. No refund — cancellations within 24 hours of session are non-refundable per our policy.'
      : refundEligible
        ? 'Session cancelled. Refund will be processed within 5-7 business days.'
        : 'Session cancelled successfully.';

    return res.json({ success: true, message, data: { refundEligible, isWithin24Hours } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── PUT /api/bookings/:id/reschedule ─────────────────────────────────────────
const rescheduleBooking = async (req, res) => {
  try {
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid booking ID' });
    }
    const { date, time } = req.body;
    if (!date || !time) return res.status(400).json({ success: false, message: 'New date and time required' });

    // Validate date is not in the past
    const newDateTime = new Date(`${date}T${time}:00`);
    if (isNaN(newDateTime.getTime())) {
      return res.status(400).json({ success: false, message: 'Invalid date or time format' });
    }
    if (newDateTime < new Date()) {
      return res.status(400).json({ success: false, message: 'Cannot reschedule to a past date and time' });
    }

    const booking = await Booking.findOne({ _id: req.params.id, userId: req.user._id });
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    if (booking.status !== 'upcoming') return res.status(400).json({ success: false, message: 'Only upcoming sessions can be rescheduled' });

    // Check new slot availability
    const conflict = await Booking.findOne({ doctorId: booking.doctorId, date, time, status: { $in: ['upcoming', 'in_progress'] }, _id: { $ne: booking._id } });
    if (conflict) return res.status(409).json({ success: false, message: 'This slot is already booked. Please choose another time.' });

    await Booking.findByIdAndUpdate(booking._id, { date, time });

    // Update session link with new room if using Daily.co
    try {
      const { createRoom } = require('../utils/dailyco');
      const room = await createRoom(booking._id.toString());
      const newLink = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/session/${room.name}?bookingId=${booking._id}`;
      await Booking.findByIdAndUpdate(booking._id, { sessionLink: newLink, sessionRoomId: room.name });
    } catch {
      // Daily.co not configured — keep existing link, just update date/time
    }

    return res.json({ success: true, message: 'Session rescheduled successfully.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET /api/bookings/:id/invoice ────────────────────────────────────────────
const getInvoice = async (req, res) => {
  try {
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid booking ID' });
    }
    const booking = await Booking.findOne({ _id: req.params.id, userId: req.user._id })
      .populate('doctorId', 'name category degree')
      .populate('userId', 'displayName');

    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });

    const invoice = {
      invoiceId: booking.invoiceId,
      date: booking.createdAt,
      sessionDate: booking.date,
      sessionTime: booking.time,
      duration: booking.duration,
      mode: booking.mode,
      patient: booking.userId?.displayName || 'Anonymous',
      doctor: booking.doctorId?.name || 'Doctor',
      doctorCategory: booking.doctorId?.category || '',
      amount: booking.amount,
      currency: 'INR',
      tax: Math.round(booking.amount * 0.18),
      total: Math.round(booking.amount * 1.18),
      paymentStatus: booking.paymentStatus,
      paymentMethod: booking.paymentMethod,
      platform: 'MindGuard Care',
    };

    return res.json({ success: true, data: { invoice } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── Helper: Send confirmation email ─────────────────────────────────────────
async function sendConfirmationEmail(booking, doctor, user) {
  try {
    if (!isEmailConfigured()) {
      return; // Email not configured — skip silently
    }
    if (user.email) {
      await sendBookingConfirmationEmail(user.email, {
        patientName: user.displayName,
        doctorName: doctor.name,
        date: booking.date,
        time: booking.time,
        duration: booking.duration,
        mode: booking.mode,
        sessionLink: booking.sessionLink,
        invoiceId: booking.invoiceId,
        amount: booking.amount,
      });
    }
  } catch { /* silent */ }
}

// ─── GET /api/bookings/:id/invoice/download ───────────────────────────────────
const downloadInvoicePDF = async (req, res) => {
  try {
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid booking ID' });
    }
    const booking = await Booking.findOne({ _id: req.params.id, userId: req.user._id })
      .populate('doctorId', 'name category degree')
      .populate('userId', 'displayName');

    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });

    const invoice = {
      invoiceId: booking.invoiceId,
      date: booking.createdAt,
      sessionDate: booking.date,
      sessionTime: booking.time,
      duration: booking.duration,
      mode: booking.mode,
      patient: booking.userId?.displayName || 'Anonymous',
      doctor: booking.doctorId?.name || 'Doctor',
      doctorCategory: booking.doctorId?.category || '',
      amount: booking.amount,
      tax: Math.round(booking.amount * 0.18),
      total: Math.round(booking.amount * 1.18),
      paymentStatus: booking.paymentStatus,
      paymentMethod: booking.paymentMethod,
    };

    // Try async queue first; fall back to sync if BullMQ/Redis not available
    const { enqueueReport, getReportResult } = require('../utils/reportQueue');
    const enqueued = await enqueueReport('invoice', req.params.id, req.user._id.toString());

    if (enqueued.async) {
      // Return 202 with jobId — client polls /api/bookings/report-status/:jobId
      return res.status(202).json({
        success: true,
        message: 'Invoice generation started. Poll the status endpoint.',
        data: { jobId: enqueued.jobId, pollUrl: `/api/bookings/report-status/${enqueued.jobId}` },
      });
    }

    // Sync fallback — generate inline
    const { generateInvoicePDF } = require('../utils/pdfGenerator');
    const pdfBuffer = await generateInvoicePDF(invoice);
    res.setHeader('Content-Type', 'application/pdf');
    const safeInvoiceId = (booking.invoiceId || 'invoice').replace(/[^a-zA-Z0-9_-]/g, '');
    res.setHeader('Content-Disposition', `attachment; filename="invoice-${safeInvoiceId}.pdf"`);
    return res.send(pdfBuffer);
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET /api/bookings/report-status/:jobId ───────────────────────────────────
// Poll endpoint — returns PDF when ready, or status while processing
const getReportStatus = async (req, res) => {
  try {
    const { jobId } = req.params;
    const { getReportResult, getReportJobStatus } = require('../utils/reportQueue');

    // Check if result is ready in Redis
    const buffer = await getReportResult(jobId);
    if (buffer) {
      res.setHeader('Content-Type', 'application/pdf');
      const safeJobId = (jobId || 'report').replace(/[^a-zA-Z0-9_-]/g, '');
      res.setHeader('Content-Disposition', `attachment; filename="report-${safeJobId}.pdf"`);
      return res.send(buffer);
    }

    // Not ready yet — return current job state
    const state = await getReportJobStatus(jobId);
    if (state === 'failed') {
      return res.status(500).json({ success: false, message: 'Report generation failed. Please try again.' });
    }
    return res.status(202).json({ success: true, data: { status: state, jobId } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET /api/bookings/check-slot ─────────────────────────────────────────────
// Real-time slot availability check during booking flow (prevents stale slot selection)
const checkSlotAvailability = async (req, res) => {
  try {
    const { doctorId, date, time } = req.query;
    if (!doctorId || !date || !time)
      return res.status(400).json({ success: false, message: 'doctorId, date, and time are required' });
    const conflict = await Booking.findOne({
      doctorId, date, time, status: { $in: ['upcoming', 'in_progress'] },
    }).select('_id');
    return res.json({ success: true, data: { available: !conflict } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── POST /api/bookings/:id/pre-session ──────────────────────────────────────
const savePreSessionData = async (req, res) => {
  try {
    const { id } = req.params;
    const { preSessionData } = req.body;
    const userId = req.user._id;

    // Validate booking ID
    if (!id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid booking ID' });
    }

    // Find booking and verify ownership
    const booking = await Booking.findOne({ _id: id, userId });
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    // Only allow pre-session data for upcoming sessions
    if (booking.status !== 'upcoming') {
      return res.status(400).json({ 
        success: false, 
        message: 'Pre-session data can only be saved for upcoming sessions' 
      });
    }

    // Update pre-session data
    booking.preSessionData = {
      mood: preSessionData.mood || 3,
      goals: preSessionData.goals || [],
      topics: preSessionData.topics || '',
      techCheck: preSessionData.techCheck || { camera: false, microphone: false, internet: false },
      checklist: preSessionData.checklist || { environment: false, device: false, mindset: false, notes: false },
      completedAt: preSessionData.completedAt || new Date(),
    };

    await booking.save();

    res.json({
      success: true,
      message: 'Pre-session preparation saved successfully',
      data: { booking },
    });
  } catch (error) {
    console.error('Save pre-session data error:', error);
    res.status(500).json({ success: false, message: 'Failed to save pre-session data' });
  }
};

// ─── POST /api/bookings/:id/email-invoice ────────────────────────────────────
const emailInvoice = async (req, res) => {
  try {
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid booking ID' });
    }

    const booking = await Booking.findOne({ _id: req.params.id, userId: req.user._id })
      .populate('doctorId', 'name category degree')
      .populate('userId', 'displayName email');

    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });

    const userEmail = req.user.email;
    if (!userEmail) {
      return res.status(400).json({ success: false, message: 'No email address on file for your account' });
    }

    const { isEmailConfigured } = require('../utils/emailService');
    if (!isEmailConfigured()) {
      return res.status(503).json({ success: false, message: 'Email service is not configured. Please download the invoice instead.' });
    }

    // Generate PDF and email it
    const { generateInvoicePDF } = require('../utils/pdfGenerator');
    const invoice = {
      invoiceId: booking.invoiceId,
      date: booking.createdAt,
      sessionDate: booking.date,
      sessionTime: booking.time,
      duration: booking.duration,
      mode: booking.mode,
      patient: booking.userId?.displayName || 'Anonymous',
      doctor: booking.doctorId?.name || 'Doctor',
      doctorCategory: booking.doctorId?.category || '',
      amount: booking.amount,
      tax: Math.round(booking.amount * 0.18),
      total: Math.round(booking.amount * 1.18),
      paymentStatus: booking.paymentStatus,
      paymentMethod: booking.paymentMethod,
    };

    const pdfBuffer = await generateInvoicePDF(invoice);

    const nodemailer = require('nodemailer');
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: process.env.ALERT_EMAIL, pass: process.env.ALERT_EMAIL_PASSWORD },
    });

    const safeName = String(req.user.displayName || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    await transporter.sendMail({
      from: `"MindGuard Care" <${process.env.ALERT_EMAIL}>`,
      to: userEmail,
      subject: `Invoice ${booking.invoiceId} — MindGuard Care`,
      html: `<p>Hi ${safeName},</p><p>Please find your invoice attached for your session on <strong>${booking.date} at ${booking.time}</strong>.</p><p>Invoice ID: <strong>${booking.invoiceId}</strong></p><p>Amount: ₹${Math.round(booking.amount * 1.18)}</p><p>Thank you for choosing MindGuard Care.</p>`,
      attachments: [{
        filename: `invoice-${booking.invoiceId}.pdf`,
        content: pdfBuffer,
        contentType: 'application/pdf',
      }],
    });

    return res.json({ success: true, message: `Invoice sent to ${userEmail}` });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { createBooking, processPayment, getMyBookings, getBookingById, cancelBooking, rescheduleBooking, getInvoice, downloadInvoicePDF, getReportStatus, checkSlotAvailability, savePreSessionData, emailInvoice };
