const CareRecommendation = require('../models/CareRecommendation');
const Assessment = require('../models/Assessment');
const MoodLog = require('../models/MoodLog');
const User = require('../models/User');
const ChatMessage = require('../models/ChatMessage');

// ─── Rule-based triage engine ─────────────────────────────────────────────────
function computeCarePath({ phq9 = 0, gad7 = 0, stress = 0, sleep = 0, burnout = 0, moodAvg = 5, riskLevel = 'low' }) {
  // Determine severity band
  let severityBand = 'minimal';
  const maxScore = Math.max(phq9 / 27, gad7 / 21, stress / 16, burnout / 16);

  if (riskLevel === 'critical' || phq9 >= 20 || gad7 >= 15) {
    severityBand = 'critical';
  } else if (riskLevel === 'high' || phq9 >= 15 || gad7 >= 10) {
    severityBand = 'severe';
  } else if (phq9 >= 10 || gad7 >= 8 || maxScore >= 0.5) {
    severityBand = 'moderate';
  } else if (phq9 >= 5 || gad7 >= 5 || maxScore >= 0.3) {
    severityBand = 'mild';
  }

  // Determine urgency
  let urgencyBand = 'routine';
  if (severityBand === 'critical') urgencyBand = 'emergency';
  else if (severityBand === 'severe') urgencyBand = 'urgent';
  else if (severityBand === 'moderate') urgencyBand = 'soon';

  // Determine recommendation type
  let recommendationType = 'ai_self_help';
  let doctorCategorySuggested = null;

  if (severityBand === 'critical') {
    recommendationType = 'urgent_support';
  } else if (severityBand === 'severe') {
    recommendationType = 'clinical_psychologist';
    doctorCategorySuggested = 'clinical_psychologist';
  } else if (severityBand === 'moderate') {
    recommendationType = 'psychologist';
    doctorCategorySuggested = 'psychologist';
  } else if (severityBand === 'mild') {
    recommendationType = 'counselor';
    doctorCategorySuggested = 'counselor';
  }

  // Generate plain-language reason (no diagnosis wording)
  const reasons = {
    minimal: 'Your responses suggest you are managing well. AI support and self-care tools are a great fit right now.',
    mild: 'Your responses suggest some emotional strain. A counselor can provide helpful support and coping strategies.',
    moderate: 'Your responses indicate moderate emotional difficulty. Speaking with a psychologist could be very beneficial.',
    severe: 'Your responses suggest significant emotional challenges. We recommend connecting with a clinical psychologist soon.',
    critical: 'Your responses indicate you may need immediate support. Please reach out to a crisis helpline or emergency services.',
  };

  const nextSteps = {
    minimal: { text: 'Continue with AI chat and mood tracking', url: '/chat' },
    mild: { text: 'Book a session with a counselor', url: '/doctors?category=counselor' },
    moderate: { text: 'Book a session with a psychologist', url: '/doctors?category=psychologist' },
    severe: { text: 'Book a session with a clinical psychologist', url: '/doctors?category=clinical_psychologist' },
    critical: { text: 'Contact a crisis helpline immediately', url: '/therapist' },
  };

  return {
    severityBand,
    urgencyBand,
    recommendationType,
    doctorCategorySuggested,
    aiReason: reasons[severityBand],
    nextStep: nextSteps[severityBand].text,
    nextStepUrl: nextSteps[severityBand].url,
  };
}

// ─── POST /api/care-path/generate ─────────────────────────────────────────────
const generateCarePath = async (req, res) => {
  try {
    const userId = req.user._id;

    // Fetch latest assessments
    const [latestPHQ9, latestGAD7, latestStress, latestSleep, latestBurnout] = await Promise.all([
      Assessment.findOne({ userId, type: 'PHQ9' }).sort('-createdAt').lean(),
      Assessment.findOne({ userId, type: 'GAD7' }).sort('-createdAt').lean(),
      Assessment.findOne({ userId, type: 'Stress' }).sort('-createdAt').lean(),
      Assessment.findOne({ userId, type: 'Sleep' }).sort('-createdAt').lean(),
      Assessment.findOne({ userId, type: 'Burnout' }).sort('-createdAt').lean(),
    ]);

    // Fetch recent mood average
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const recentMoods = await MoodLog.find({ userId, createdAt: { $gte: weekAgo } }).lean();
    const moodAvg = recentMoods.length > 0
      ? recentMoods.reduce((s, m) => s + m.moodScore, 0) / recentMoods.length
      : 5;

    // Get user risk level
    const user = await User.findById(userId).select('currentRiskLevel').lean();

    const inputScores = {
      phq9: latestPHQ9?.totalScore || 0,
      gad7: latestGAD7?.totalScore || 0,
      stress: latestStress?.totalScore || 0,
      sleep: latestSleep?.totalScore || 0,
      burnout: latestBurnout?.totalScore || 0,
      moodAvg: Math.round(moodAvg * 10) / 10,
      riskLevel: user?.currentRiskLevel || 'low',
    };

    const result = computeCarePath(inputScores);

    // Save recommendation
    const rec = await CareRecommendation.create({
      userId,
      assessmentId: latestPHQ9?._id || latestGAD7?._id,
      ...result,
      inputScores,
    });

    return res.status(201).json({ success: true, data: { recommendation: rec } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET /api/care-path/latest ────────────────────────────────────────────────
const getLatestCarePath = async (req, res) => {
  try {
    const rec = await CareRecommendation.findOne({ userId: req.user._id }).sort('-createdAt').lean();
    return res.json({ success: true, data: { recommendation: rec || null } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET /api/care-path/history ───────────────────────────────────────────────
const getCarePathHistory = async (req, res) => {
  try {
    const recs = await CareRecommendation.find({ userId: req.user._id })
      .sort('-createdAt').limit(10).lean();
    return res.json({ success: true, data: { recommendations: recs } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── POST /api/care-path/progress ─────────────────────────────────────────────
const trackCarePathProgress = async (req, res) => {
  try {
    const userId = req.user._id;
    const { action, notes } = req.body;

    // Get latest recommendation
    const rec = await CareRecommendation.findOne({ userId }).sort('-createdAt');
    
    if (!rec) {
      return res.status(404).json({
        success: false,
        message: 'No care path recommendation found',
      });
    }

    // Initialize progress array if not exists
    if (!rec.progress) {
      rec.progress = [];
    }

    // Add progress entry
    rec.progress.push({
      action,
      notes: notes || '',
      completedAt: new Date(),
    });

    await rec.save();

    return res.json({
      success: true,
      message: 'Progress tracked successfully',
      data: { recommendation: rec },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET /api/care-path/insights ──────────────────────────────────────────────
const getCarePathInsights = async (req, res) => {
  try {
    const userId = req.user._id;

    // Get all recommendations
    const recs = await CareRecommendation.find({ userId }).sort('-createdAt').lean();
    
    if (recs.length === 0) {
      return res.json({
        success: true,
        data: {
          insights: [],
          summary: 'No care path history yet',
        },
      });
    }

    const insights = [];
    const latest = recs[0];
    const previous = recs[1];

    // Check if severity is improving
    if (previous) {
      const severityLevels = ['minimal', 'mild', 'moderate', 'severe', 'critical'];
      const latestLevel = severityLevels.indexOf(latest.severityBand);
      const previousLevel = severityLevels.indexOf(previous.severityBand);

      if (latestLevel < previousLevel) {
        insights.push({
          type: 'improvement',
          message: `Your severity level has improved from ${previous.severityBand} to ${latest.severityBand}`,
          icon: 'trending_down',
        });
      } else if (latestLevel > previousLevel) {
        insights.push({
          type: 'concern',
          message: `Your severity level has increased from ${previous.severityBand} to ${latest.severityBand}. Consider seeking additional support.`,
          icon: 'trending_up',
        });
      }
    }

    // Check consistency of recommendations
    const recTypes = recs.slice(0, 3).map(r => r.recommendationType);
    const allSame = recTypes.every(t => t === recTypes[0]);
    
    if (allSame && recTypes.length >= 3) {
      insights.push({
        type: 'consistency',
        message: `Your care needs have been consistent. Consider following through with ${REC_LABEL[recTypes[0]]} for best results.`,
        icon: 'check_circle',
      });
    }

    // Check if urgent support was ever recommended
    const hasUrgent = recs.some(r => r.recommendationType === 'urgent_support');
    if (hasUrgent && latest.recommendationType !== 'urgent_support') {
      insights.push({
        type: 'recovery',
        message: 'Great progress! You\'ve moved past the urgent support phase.',
        icon: 'celebration',
      });
    }

    // Generate summary
    const summary = `Based on ${recs.length} care path ${recs.length === 1 ? 'assessment' : 'assessments'}, your current recommendation is ${REC_LABEL[latest.recommendationType]}.`;

    return res.json({
      success: true,
      data: {
        insights,
        summary,
        totalRecommendations: recs.length,
        currentRecommendation: latest,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { 
  generateCarePath, 
  getLatestCarePath, 
  getCarePathHistory,
  trackCarePathProgress,
  getCarePathInsights,
};
