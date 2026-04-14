const IntakeForm = require('../models/IntakeForm');
const Booking = require('../models/Booking');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// ─── POST /api/intake/:bookingId ──────────────────────────────────────────────
const submitIntake = async (req, res) => {
  try {
    const { bookingId } = req.params;
    if (!bookingId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid booking ID' });
    }
    const booking = await Booking.findOne({ _id: bookingId, userId: req.user._id });
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });

    // Allowlist only safe patient-submitted fields — prevents mass assignment
    const {
      primaryConcern, therapyGoals, currentMedications, previousDiagnoses,
      previousTherapy, previousTherapyDetails, sleepPattern, exerciseFrequency,
      substanceUse, emergencyContactName, emergencyContactPhone,
      consentToRecord, additionalNotes,
    } = req.body;

    const form = await IntakeForm.findOneAndUpdate(
      { bookingId },
      {
        primaryConcern, therapyGoals, currentMedications, previousDiagnoses,
        previousTherapy, previousTherapyDetails, sleepPattern, exerciseFrequency,
        substanceUse, emergencyContactName, emergencyContactPhone,
        consentToRecord, additionalNotes,
        bookingId, userId: req.user._id, doctorId: booking.doctorId,
      },
      { upsert: true, returnDocument: 'after' }
    );

    return res.json({ success: true, message: 'Intake form saved', data: { form } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET /api/intake/:bookingId ───────────────────────────────────────────────
const getIntake = async (req, res) => {
  try {
    const { bookingId } = req.params;
    if (!bookingId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: 'Invalid booking ID' });
    }

    // Ownership check — patient, assigned doctor, or admin only
    const booking = await Booking.findById(bookingId).select('userId doctorId');
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });

    const isPatient = booking.userId.toString() === req.user._id.toString();
    const Doctor = require('../models/Doctor');
    const doctorProfile = req.user.linkedDoctorId
      ? await Doctor.findOne({ _id: booking.doctorId }).select('_id').lean()
      : null;
    const isDoctorOwner = doctorProfile && req.user.linkedDoctorId &&
      doctorProfile._id.toString() === req.user.linkedDoctorId.toString();

    if (!isPatient && !isDoctorOwner && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const form = await IntakeForm.findOne({ bookingId });
    return res.json({ success: true, data: { form } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── POST /api/intake/generate (Feature 4 — AI-to-Doctor Handoff Summary) ────
// Generates an AI summary of patient context for the doctor before the session
const generateIntakeSummary = async (req, res) => {
  try {
    const { bookingId } = req.body;
    const userId = req.user._id;

    // Fetch all context
    const Assessment = require('../models/Assessment');
    const MoodLog = require('../models/MoodLog');
    const ChatMessage = require('../models/ChatMessage');
    const User = require('../models/User');
    const SessionSummary = require('../models/SessionSummary');

    const [user, latestPHQ9, latestGAD7, recentMoods, recentChats, priorSessions, intakeForm] = await Promise.all([
      User.findById(userId).select('displayName ageGroup issueCategory urgencyLevel currentRiskLevel wellnessScore settings').lean(),
      Assessment.findOne({ userId, type: 'PHQ9' }).sort('-createdAt').lean(),
      Assessment.findOne({ userId, type: 'GAD7' }).sort('-createdAt').lean(),
      MoodLog.find({ userId }).sort('-createdAt').limit(7).lean(),
      ChatMessage.find({ userId, role: 'user' }).sort('-createdAt').limit(10).lean(),
      SessionSummary.find({ userId }).sort('-createdAt').limit(3).lean(),
      IntakeForm.findOne({ bookingId }).lean(),
    ]);

    // Build context for AI
    const moodAvg = recentMoods.length > 0
      ? (recentMoods.reduce((s, m) => s + m.moodScore, 0) / recentMoods.length).toFixed(1)
      : 'N/A';

    const recentThemes = recentChats.map(c => c.dominantEmotion).filter(Boolean);
    const topEmotion = recentThemes.length > 0
      ? Object.entries(recentThemes.reduce((acc, e) => { acc[e] = (acc[e] || 0) + 1; return acc; }, {}))
          .sort((a, b) => b[1] - a[1])[0][0]
      : 'neutral';

    const prompt = `You are a clinical intake assistant. Generate a concise, professional patient intake summary for a therapist.

Patient context:
- Age group: ${user?.ageGroup || 'unknown'}
- Primary concern: ${user?.issueCategory || intakeForm?.primaryConcern || 'not specified'}
- Urgency level: ${user?.urgencyLevel || 'routine'}
- Current risk level: ${user?.currentRiskLevel || 'low'}
- Wellness score: ${user?.wellnessScore || 50}/100
- PHQ-9 score: ${latestPHQ9?.totalScore ?? 'not taken'} (${latestPHQ9?.severity || 'N/A'})
- GAD-7 score: ${latestGAD7?.totalScore ?? 'not taken'} (${latestGAD7?.severity || 'N/A'})
- Average mood (last 7 days): ${moodAvg}/10
- Dominant emotional theme: ${topEmotion}
- Prior sessions: ${priorSessions.length}
- Language preference: ${user?.settings?.language || 'en'}
${intakeForm ? `- Patient's stated goals: ${intakeForm.therapyGoals || 'not specified'}
- Previous therapy: ${intakeForm.previousTherapy ? 'Yes' : 'No'}
- Current medications: ${intakeForm.currentMedications || 'none'}` : ''}

Write a 3-4 sentence professional intake summary. Include: main presenting concern, emotional state, severity indicators, and suggested focus areas. Do NOT use diagnostic language. Use supportive clinical language only.`;

    let summaryText = '';
    try {
      const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
      const result = await model.generateContent(prompt);
      summaryText = result.response.text().trim();
    } catch {
      // Fallback summary
      summaryText = `Patient presents with ${user?.issueCategory || 'general mental health concerns'} at ${user?.currentRiskLevel || 'low'} risk level. PHQ-9: ${latestPHQ9?.totalScore ?? 'N/A'}, GAD-7: ${latestGAD7?.totalScore ?? 'N/A'}. Average mood score ${moodAvg}/10 over the past week. Suggested focus: emotional regulation and coping strategies.`;
    }

    // Save to intake form
    await IntakeForm.findOneAndUpdate(
      { bookingId },
      {
        bookingId, userId, doctorId: (await Booking.findById(bookingId).lean())?.doctorId,
        aiHandoffSummary: summaryText,
        issueCategory: user?.issueCategory,
        severityBand: latestPHQ9?.severity || 'minimal',
        emotionalThemes: [...new Set(recentThemes)].slice(0, 5),
        languagePreference: user?.settings?.language || 'en',
        recentAssessmentScores: {
          phq9: latestPHQ9?.totalScore,
          gad7: latestGAD7?.totalScore,
          moodAvg: parseFloat(moodAvg) || 5,
        },
        priorSessionCount: priorSessions.length,
        suggestedFocusAreas: [user?.issueCategory, topEmotion].filter(Boolean),
      },
      { upsert: true, returnDocument: 'after' }
    );

    return res.json({
      success: true,
      message: 'Intake summary generated',
      data: { summary: summaryText },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { submitIntake, getIntake, generateIntakeSummary };
