const logger = require('../utils/logger');
const Booking = require('../models/Booking');
const SessionSummary = require('../models/SessionSummary');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const { sendSessionSummaryEmail, isEmailConfigured } = require('../utils/emailService');
const { createNotification } = require('./notificationController');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const MODELS = ['gemini-2.5-flash-lite', 'gemini-1.5-flash', 'gemini-1.5-flash-8b'];

async function callGemini(prompt) {
  for (const model of MODELS) {
    try {
      const m = genAI.getGenerativeModel({ model });
      const timeout = new Promise((_, r) => setTimeout(() => r(new Error('timeout')), 10000));
      const result = await Promise.race([m.generateContent(prompt), timeout]);
      return result.response.text().trim();
    } catch (err) {
      if (err.message?.includes('429') || err.message?.includes('503') || err.message?.includes('Service Unavailable') || err.message === 'timeout') continue;
      throw err;
    }
  }
  throw new Error('all_models_exhausted');
}

// ─── POST /api/sessions/:bookingId/complete ───────────────────────────────────
const completeSession = async (req, res) => {
  try {
    const { bookingId } = req.params;
    if (!bookingId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid booking ID' });
    }
    const booking = await Booking.findById(bookingId)
      .populate('doctorId', 'name category')
      .populate('userId', 'displayName');

    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });

    await Booking.findByIdAndUpdate(bookingId, { status: 'completed' });

    // Generate AI summary in background
    generateAISummary(booking).catch(err => logger.error('Summary generation error:', err.message));

    return res.json({ success: true, message: 'Session marked as completed. Summary will be generated shortly.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── POST /api/sessions/:bookingId/generate-summary ──────────────────────────
const generateSummary = async (req, res) => {
  try {
    const { bookingId } = req.params;
    if (!bookingId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid booking ID' });
    }
    const { notes = '' } = req.body;

    const booking = await Booking.findById(bookingId)
      .populate('doctorId', 'name category')
      .populate('userId', 'displayName');

    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });

    const summary = await generateAISummary(booking, notes);

    return res.json({ success: true, data: { summary } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET /api/sessions/:bookingId/summary ────────────────────────────────────
const getSummary = async (req, res) => {
  try {
    const { bookingId } = req.params;
    if (!bookingId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid booking ID' });
    }
    const userId = req.user._id;

    // Ownership check: only the patient or the assigned doctor can view
    const booking = await Booking.findById(bookingId).select('userId doctorId');
    if (!booking) return res.status(404).json({ success: false, message: 'Summary not found.' });

    const isPatient = booking.userId.toString() === userId.toString();
    const Doctor = require('../models/Doctor');
    const doctorProfile = await Doctor.findOne({ _id: booking.doctorId });
    const isDoctorOwner = doctorProfile && req.user.linkedDoctorId &&
      doctorProfile._id.toString() === req.user.linkedDoctorId.toString();

    if (!isPatient && !isDoctorOwner && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const summary = await SessionSummary.findOne({ bookingId })
      .populate('doctorId', 'name category');

    if (!summary) return res.status(404).json({ success: false, message: 'Summary not found. It may still be generating.' });

    // v2 arch: log to AuditLog when admin accesses clinical summary
    if (req.user.role === 'admin' || req.user.role === 'developer') {
      const AuditLog = require('../models/AuditLog');
      AuditLog.create({
        userId: req.user._id,
        action: 'admin_session_summary_access',
        resource: 'session_summary',
        resourceId: bookingId,
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
      }).catch(() => {});
    }

    // v2 arch: reportSharingEnabled consent gate
    // If doctor is requesting and patient has not consented to report sharing,
    // return summary header only (no clinical content)
    if (isDoctorOwner && !isPatient) {
      const User = require('../models/User');
      const patient = await User.findById(booking.userId).select('settings').lean();
      const reportSharingEnabled = patient?.settings?.reportSharingEnabled !== false;
      if (!reportSharingEnabled) {
        return res.json({
          success: true,
          data: {
            summary: {
              _id: summary._id,
              bookingId: summary.bookingId,
              createdAt: summary.createdAt,
              summary: 'Patient has not consented to report sharing.',
              emotionalThemes: [],
              keyPoints: [],
              copingRecommendations: [],
              riskFlags: [],
              nextGoals: [],
              followUpInterval: summary.followUpInterval,
              overallSentiment: 'neutral',
              riskLevel: summary.riskLevel,
              doctorNotes: summary.doctorNotes, // doctor can still see their own notes
              isReviewedByDoctor: summary.isReviewedByDoctor,
              _consentBlocked: true,
            },
          },
        });
      }
    }

    return res.json({ success: true, data: { summary } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── PUT /api/sessions/:bookingId/doctor-notes ───────────────────────────────
const saveDoctorNotes = async (req, res) => {
  try {
    const { bookingId } = req.params;
    if (!bookingId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid booking ID' });
    }
    const { subjective, objective, assessment, plan, transcript = '' } = req.body;

    const booking = await Booking.findById(bookingId);
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });

    // Only the assigned doctor (or admin) can save notes — patients cannot
    const Doctor = require('../models/Doctor');
    const doctorProfile = await Doctor.findOne({ _id: booking.doctorId });
    const isDoctorOwner = doctorProfile && req.user.linkedDoctorId &&
      doctorProfile._id.toString() === req.user.linkedDoctorId.toString();

    if (!isDoctorOwner && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only the assigned doctor can save SOAP notes' });
    }

    const summary = await SessionSummary.findOneAndUpdate(
      { bookingId },
      {
        doctorNotes: { subjective, objective, assessment, plan },
        ...(transcript ? { transcript } : {}),
        isReviewedByDoctor: true,
        reviewedAt: new Date(),
      },
      { upsert: true, returnDocument: 'after' }
    );

    await Booking.findByIdAndUpdate(bookingId, {
      doctorNotes: `S: ${subjective}\nO: ${objective}\nA: ${assessment}\nP: ${plan}`,
    });

    return res.json({ success: true, message: 'Notes saved', data: { summary } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET /api/sessions/my-history ────────────────────────────────────────────
const getSessionHistory = async (req, res) => {
  try {
    const userId = req.user._id;
    const summaries = await SessionSummary.find({ userId })
      .sort('-createdAt')
      .limit(20)
      .populate('doctorId', 'name category')
      .populate('bookingId', 'date time duration mode amount');

    return res.json({ success: true, data: { summaries } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── POST /api/sessions/create-room ──────────────────────────────────────────
const createDailyRoom = async (req, res) => {
  try {
    const { bookingId } = req.body;
    if (!bookingId) return res.status(400).json({ success: false, message: 'bookingId required' });
    if (!bookingId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid booking ID' });
    }

    const booking = await Booking.findById(bookingId)
      .populate('userId', 'displayName settings')
      .populate('doctorId', 'name');
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });

    // v2 arch: session recording consent gate — check transcriptEnabled before creating room
    // If patient has disabled transcript, warn but allow (recording is optional feature)
    const transcriptEnabled = booking.userId?.settings?.transcriptEnabled !== false;
    const consentWarning = !transcriptEnabled ? 'Patient has disabled session transcript storage.' : null;

    // Validate session is not in the past (allow 30 min grace period)
    const sessionDateTime = new Date(`${booking.date}T${booking.time}:00`);
    const now = new Date();
    const hoursAfterSession = (now.getTime() - sessionDateTime.getTime()) / (1000 * 60 * 60);
    if (hoursAfterSession > 2) {
      return res.status(400).json({ success: false, message: 'Session has already ended. Cannot create room for past sessions.' });
    }

    // Validate session is not too far in the future (allow joining 15 min early)
    const minutesUntilSession = (sessionDateTime.getTime() - now.getTime()) / (1000 * 60);
    if (minutesUntilSession > 15) {
      return res.status(400).json({
        success: false,
        message: `Session starts in ${Math.round(minutesUntilSession)} minutes. You can join 15 minutes before the session.`,
        minutesUntil: Math.round(minutesUntilSession),
      });
    }

    const { createRoom, createToken } = require('../utils/dailyco');

    // Create Daily.co room
    const room = await createRoom(bookingId);

    // Generate tokens for patient and doctor
    const patientToken = await createToken(room.name, booking.userId?.displayName || 'Patient', false);
    const doctorToken  = await createToken(room.name, booking.doctorId?.name || 'Doctor', true);

    // Update booking with Daily.co room URL
    const sessionLink = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/session/${room.name}?bookingId=${bookingId}`;
    await Booking.findByIdAndUpdate(bookingId, { sessionLink, sessionRoomId: room.name });

    return res.json({
      success: true,
      data: {
        roomName: room.name,
        roomUrl: room.url,
        sessionLink,
        patientToken,
        doctorToken,
        expiresAt: room.config?.exp,
        transcriptEnabled,
      },
      ...(consentWarning && { warning: consentWarning }),
    });
  } catch (err) {
    // Fallback if Daily.co not configured
    if (err.message?.includes('DAILY_API_KEY')) {
      return res.json({
        success: true,
        data: { roomName: `mock_${bookingId}`, roomUrl: null, sessionLink: null, patientToken: null, doctorToken: null },
        warning: 'Daily.co not configured. Add DAILY_API_KEY to .env',
      });
    }
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── Helper: Generate AI summary ─────────────────────────────────────────────
async function generateAISummary(booking, additionalNotes = '') {
  // Pull transcript from existing SessionSummary if saved by doctor notes
  let transcript = '';
  try {
    const existing = await SessionSummary.findOne({ bookingId: booking._id }).select('transcript');
    if (existing?.transcript) transcript = existing.transcript;
  } catch { /* non-blocking */ }

  // Sanitize user-controlled fields before inserting into AI prompt
  // Prevents prompt injection via booking reason or doctor notes
  function sanitizeForPrompt(str) {
    return String(str || '').replace(/[<>]/g, '').slice(0, 500);
  }
  const safeReason = sanitizeForPrompt(booking.reason);
  const safeNotes = sanitizeForPrompt(additionalNotes);
  const safeTranscript = transcript ? transcript.slice(0, 3000).replace(/[<>]/g, '') : '';

  const prompt = `You are an AI clinical assistant for MindGuard Care, a mental health platform.

Generate a structured post-session summary for a therapy session.

Session Details:
- Patient: ${booking.userId?.displayName || 'Anonymous'}
- Therapist: ${booking.doctorId?.name || 'Therapist'} (${booking.doctorId?.category || 'counselor'})
- Date: ${booking.date} at ${booking.time}
- Duration: ${booking.duration} minutes
- Mode: ${booking.mode}
- Reason given: ${safeReason}
- Additional notes: ${safeNotes || 'None'}
${safeTranscript ? `- Session transcript:\n${safeTranscript}` : ''}

Generate a JSON response with this exact structure:
{
  "summary": "2-3 sentence overview of the session",
  "emotionalThemes": ["theme1", "theme2", "theme3"],
  "keyPoints": ["point1", "point2", "point3"],
  "copingRecommendations": ["recommendation1", "recommendation2", "recommendation3"],
  "riskFlags": [],
  "nextGoals": ["goal1", "goal2"],
  "followUpInterval": "1-2 weeks",
  "overallSentiment": "neutral",
  "riskLevel": "low"
}

Rules:
- Be warm, professional, and non-judgmental
- Keep recommendations practical and actionable
- riskLevel must be: low, moderate, high, or critical
- overallSentiment must be: positive, negative, neutral, or mixed
${safeTranscript ? '- Use the transcript to generate a more accurate, specific summary' : ''}
- Return ONLY valid JSON, no markdown`;

  let summaryData = {
    summary: `Session completed with ${booking.doctorId?.name || 'therapist'} on ${booking.date}. The patient engaged in a ${booking.duration}-minute ${booking.mode} session.`,
    emotionalThemes: ['self-reflection', 'emotional processing'],
    keyPoints: ['Session completed successfully', 'Patient engaged actively'],
    copingRecommendations: ['Continue daily mood tracking', 'Practice breathing exercises', 'Journal your thoughts'],
    riskFlags: [],
    nextGoals: ['Schedule follow-up session', 'Practice coping strategies'],
    followUpInterval: '2 weeks',
    overallSentiment: 'neutral',
    riskLevel: 'low',
  };

  try {
    const raw = await callGemini(prompt);
    const match = raw.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim().match(/\{[\s\S]*\}/);
    if (match) {
      const parsed = JSON.parse(match[0]);
      summaryData = { ...summaryData, ...parsed };
    }
  } catch { /* use fallback */ }

  const saved = await SessionSummary.findOneAndUpdate(
    { bookingId: booking._id },
    {
      bookingId: booking._id,
      userId: booking.userId?._id || booking.userId,
      doctorId: booking.doctorId?._id || booking.doctorId,
      ...summaryData,
      isGeneratedByAI: true,
    },
    { upsert: true, returnDocument: 'after' }
  );

  // Update booking with summary
  await Booking.findByIdAndUpdate(booking._id, {
    sessionSummary: summaryData.summary,
    status: 'completed',
  });

  // Send summary email (async, non-blocking)
  try {
    const user = await require('../models/User').findById(saved.userId).select('displayName');
    if (user) {
      sendSessionSummaryEmail(process.env.ALERT_EMAIL, {
        patientName: user.displayName,
        doctorName: booking.doctorId?.name || 'Therapist',
        date: booking.date,
        summary: summaryData.summary,
        recommendations: summaryData.copingRecommendations,
        followUpInterval: summaryData.followUpInterval,
        bookingId: booking._id.toString(),
      }).catch(() => {});

      // In-app notification
      createNotification(
        saved.userId,
        'session_summary',
        'Session Summary Ready',
        `Your session summary from ${booking.date} is now available.`,
        `/bookings/${booking._id}/summary`,
        { bookingId: booking._id }
      ).catch(() => {});
    }
  } catch { /* non-blocking */ }

  return saved;
}

// ─── GET /api/sessions/:bookingId/report/download ────────────────────────────
const downloadSessionReport = async (req, res) => {
  try {
    const { bookingId } = req.params;
    if (!bookingId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid booking ID' });
    }
    const userId = req.user._id;

    // Ownership check: only patient or assigned doctor can download
    const booking = await Booking.findById(bookingId).select('userId doctorId');
    if (!booking) return res.status(404).json({ success: false, message: 'Summary not found' });

    const isPatient = booking.userId.toString() === userId.toString();
    if (!isPatient && req.user.role !== 'admin') {
      const Doctor = require('../models/Doctor');
      const doctorProfile = await Doctor.findOne({ _id: booking.doctorId });
      const isDoctorOwner = doctorProfile && req.user.linkedDoctorId &&
        doctorProfile._id.toString() === req.user.linkedDoctorId.toString();
      if (!isDoctorOwner) {
        return res.status(403).json({ success: false, message: 'Access denied' });
      }
    }

    // Confirm summary exists before enqueuing
    const summary = await require('../models/SessionSummary').findOne({ bookingId }).select('_id');
    if (!summary) return res.status(404).json({ success: false, message: 'Summary not found. It may still be generating.' });

    // Audit log
    const AuditLog = require('../models/AuditLog');
    AuditLog.create({
      userId,
      action: 'session_report_download',
      resource: 'session_summary',
      resourceId: bookingId,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    }).catch(() => {});

    // Try async queue first; fall back to sync if BullMQ/Redis not available
    const { enqueueReport, getReportResult } = require('../utils/reportQueue');
    const enqueued = await enqueueReport('session_report', bookingId, userId.toString());

    if (enqueued.async) {
      return res.status(202).json({
        success: true,
        message: 'Report generation started. Poll the status endpoint.',
        data: { jobId: enqueued.jobId, pollUrl: `/api/bookings/report-status/${enqueued.jobId}` },
      });
    }

    // Sync fallback
    const fullSummary = await require('../models/SessionSummary').findOne({ bookingId }).populate('doctorId', 'name category');
    const { generateSessionReportPDF } = require('../utils/pdfGenerator');
    const pdfBuffer = await generateSessionReportPDF(fullSummary, booking);

    res.setHeader('Content-Type', 'application/pdf');
    const safeBookingId = (bookingId || 'report').replace(/[^a-zA-Z0-9_-]/g, '');
    res.setHeader('Content-Disposition', `attachment; filename="session-report-${safeBookingId}.pdf"`);
    return res.send(pdfBuffer);
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── POST /api/sessions/create-room ──────────────────────────────────────────
const createVideoRoom = async (req, res) => {
  try {
    const { bookingId } = req.body;
    if (!bookingId) return res.status(400).json({ success: false, message: 'bookingId required' });

    const booking = await Booking.findOne({ _id: bookingId, userId: req.user._id });
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });

    // If Daily.co is configured, create a real room
    if (process.env.DAILY_API_KEY) {
      const { createRoom, createToken } = require('../utils/dailyco');
      const room = await createRoom(bookingId);
      const patientToken = await createToken(room.name, req.user.displayName, false);

      // Update booking with Daily.co room URL
      const sessionLink = `${room.url}?t=${patientToken}`;
      await Booking.findByIdAndUpdate(bookingId, {
        sessionLink,
        sessionRoomId: room.name,
        dailyRoomName: room.name,
      });

      return res.json({
        success: true,
        data: {
          roomUrl: room.url,
          roomName: room.name,
          token: patientToken,
          sessionLink,
          provider: 'daily.co',
        },
      });
    }

    // Fallback: return existing session link
    return res.json({
      success: true,
      data: {
        roomUrl: booking.sessionLink,
        roomName: booking.sessionRoomId,
        token: null,
        sessionLink: booking.sessionLink,
        provider: 'mock',
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { completeSession, generateSummary, getSummary, saveDoctorNotes, getSessionHistory, downloadSessionReport, createDailyRoom };

