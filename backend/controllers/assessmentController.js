const Assessment = require('../models/Assessment');
const User = require('../models/User');
const {
  scorePHQ9,
  scoreGAD7,
  calculateWellnessScore,
  getRiskLevel,
} = require('../utils/scoringLogic');

const PHQ9_QUESTIONS = [
  'Little interest or pleasure in doing things?',
  'Feeling down, depressed, or hopeless?',
  'Trouble falling/staying asleep, or sleeping too much?',
  'Feeling tired or having little energy?',
  'Poor appetite or overeating?',
  'Feeling bad about yourself — or that you are a failure?',
  'Trouble concentrating on things?',
  'Moving or speaking slowly, or being fidgety/restless?',
  'Thoughts that you would be better off dead, or of hurting yourself?',
];

const GAD7_QUESTIONS = [
  'Feeling nervous, anxious, or on edge?',
  'Not being able to stop or control worrying?',
  'Worrying too much about different things?',
  'Trouble relaxing?',
  "Being so restless that it's hard to sit still?",
  'Becoming easily annoyed or irritable?',
  'Feeling afraid, as if something awful might happen?',
];

// @route   GET /api/assessment/questions/:type
const getQuestions = async (req, res, next) => {
  try {
    const { type } = req.params;

    if (type === 'PHQ9') {
      return res.json({
        success: true,
        data: {
          type: 'PHQ9',
          title: 'Patient Health Questionnaire (PHQ-9)',
          description:
            'Over the last 2 weeks, how often have you been bothered by the following problems?',
          questions: PHQ9_QUESTIONS.map((q, i) => ({
            index: i,
            question: q,
            options: [
              { value: 0, label: 'Not at all' },
              { value: 1, label: 'Several days' },
              { value: 2, label: 'More than half the days' },
              { value: 3, label: 'Nearly every day' },
            ],
          })),
          totalQuestions: 9,
        },
      });
    }

    if (type === 'GAD7') {
      return res.json({
        success: true,
        data: {
          type: 'GAD7',
          title: 'Generalized Anxiety Disorder (GAD-7)',
          description:
            'Over the last 2 weeks, how often have you been bothered by the following problems?',
          questions: GAD7_QUESTIONS.map((q, i) => ({
            index: i,
            question: q,
            options: [
              { value: 0, label: 'Not at all' },
              { value: 1, label: 'Several days' },
              { value: 2, label: 'More than half the days' },
              { value: 3, label: 'Nearly every day' },
            ],
          })),
          totalQuestions: 7,
        },
      });
    }

    return res.status(400).json({
      success: false,
      message: 'Invalid assessment type. Use PHQ9 or GAD7.',
    });
  } catch (error) {
    next(error);
  }
};

// @route   POST /api/assessment/submit
const submitAssessment = async (req, res, next) => {
  try {
    const { type, answers } = req.body;
    const userId = req.user._id;

    if (!type || !answers || !Array.isArray(answers)) {
      return res.status(400).json({
        success: false,
        message: 'Assessment type and answers are required',
      });
    }

    if (type === 'PHQ9' && answers.length !== 9) {
      return res.status(400).json({
        success: false,
        message: 'PHQ9 requires exactly 9 answers',
      });
    }

    if (type === 'GAD7' && answers.length !== 7) {
      return res.status(400).json({
        success: false,
        message: 'GAD7 requires exactly 7 answers',
      });
    }

    const invalidAnswer = answers.some(
      (a) =>
        typeof a.answer !== 'number' ||
        a.answer < 0 ||
        a.answer > 3 ||
        typeof a.questionIndex !== 'number'
    );

    if (invalidAnswer) {
      return res.status(400).json({
        success: false,
        message: 'Each answer must contain valid questionIndex and answer (0-3)',
      });
    }

    // Validate questionIndex is within the valid range for the assessment type
    const maxIndex = type === 'PHQ9' ? 8 : 6; // 0-based: PHQ9 has 9 questions (0-8), GAD7 has 7 (0-6)
    const outOfRange = answers.some(a => a.questionIndex < 0 || a.questionIndex > maxIndex);
    if (outOfRange) {
      return res.status(400).json({
        success: false,
        message: `questionIndex must be between 0 and ${maxIndex} for ${type}`,
      });
    }

    let result;
    if (type === 'PHQ9') {
      result = scorePHQ9(answers);
    } else if (type === 'GAD7') {
      result = scoreGAD7(answers);
    } else {
      return res.status(400).json({
        success: false,
        message: 'Invalid assessment type',
      });
    }

    await Assessment.create({
      userId,
      type,
      answers,
      totalScore: result.totalScore,
      severity: result.severity,
      riskLevel: result.riskLevel,
      recommendations: result.recommendations,
    });

    const latestPHQ9 =
      type === 'PHQ9'
        ? result.totalScore
        : (await Assessment.findOne({ userId, type: 'PHQ9' }).sort('-createdAt'))?.totalScore || 0;

    const latestGAD7 =
      type === 'GAD7'
        ? result.totalScore
        : (await Assessment.findOne({ userId, type: 'GAD7' }).sort('-createdAt'))?.totalScore || 0;

    const wellnessScore = calculateWellnessScore({
      phq9Score: latestPHQ9,
      gad7Score: latestGAD7,
      moodAvg: 5,
      sleepAvg: 7,
      streakDays: req.user.streakDays,
    });

    const wellnessRisk = getRiskLevel(wellnessScore);
    const riskPriority = ['low', 'moderate', 'high', 'critical'];
    const finalRisk =
      riskPriority.indexOf(result.riskLevel) > riskPriority.indexOf(wellnessRisk)
        ? result.riskLevel
        : wellnessRisk;

    await User.findByIdAndUpdate(userId, {
      wellnessScore,
      currentRiskLevel: finalRisk,
      isFirstLogin: false,
    });

    let newBadge = null;
    if (!req.user.badges.includes('assessment_complete')) {
      await User.findByIdAndUpdate(userId, {
        $push: { badges: 'assessment_complete' },
      });
      newBadge = 'assessment_complete';
    }

    res.status(201).json({
      success: true,
      message: 'Assessment completed successfully',
      data: {
        assessment: {
          type,
          totalScore: result.totalScore,
          severity: result.severity,
          riskLevel: result.riskLevel,
          recommendations: result.recommendations,
        },
        wellnessScore,
        finalRiskLevel: finalRisk,
        newBadge,
      },
    });

    // v2 arch: async slow-path jobs — fire after response is sent
    // Care path recommendation (Gemini call, non-blocking)
    setImmediate(async () => {
      try {
        const CareRecommendation = require('../models/CareRecommendation');
        const { GoogleGenerativeAI } = require('@google/generative-ai');
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash-lite' });

        const prompt = `Based on these mental health assessment scores, recommend a care path.
PHQ-9 score: ${latestPHQ9} (${type === 'PHQ9' ? result.severity : 'previous'})
GAD-7 score: ${latestGAD7} (${type === 'GAD7' ? result.severity : 'previous'})
Risk level: ${finalRisk}

Return ONLY valid JSON:
{"severityBand":"minimal|mild|moderate|severe|critical","urgencyBand":"low|medium|high|urgent","recommendationType":"ai_support|self_help|counselor|psychologist|clinical","doctorCategorySuggested":"counselor|psychologist|clinical_psychologist|psychiatrist","aiReason":"1 sentence","nextStep":"action text","nextStepUrl":"/doctors"}`;

        const raw = await model.generateContent(prompt);
        const text = raw.response.text().replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
        const match = text.match(/\{[\s\S]*\}/);
        if (match) {
          const rec = JSON.parse(match[0]);
          await CareRecommendation.findOneAndUpdate(
            { userId },
            { userId, ...rec, inputScores: { phq9: latestPHQ9, gad7: latestGAD7, riskLevel: finalRisk } },
            { upsert: true }
          );
        }
      } catch { /* non-blocking */ }
    });

    // Async relapse check — compare with previous PHQ-9 score
    if (type === 'PHQ9') {
      setImmediate(async () => {
        try {
          const prev = await Assessment.findOne({ userId, type: 'PHQ9' }).sort('-createdAt').skip(1);
          if (prev && result.totalScore - prev.totalScore >= 5) {
            const { createNotification } = require('./notificationController');
            await createNotification(
              userId, 'system',
              'Your PHQ-9 score has increased',
              'We noticed your mood score has worsened. Consider booking a session with a therapist. 💙',
              '/doctors'
            );
            await User.findByIdAndUpdate(userId, { currentRiskLevel: finalRisk === 'low' ? 'moderate' : finalRisk });
          }
        } catch { /* non-blocking */ }
      });
    }
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/assessment/history
const getAssessmentHistory = async (req, res, next) => {
  try {
    const assessments = await Assessment.find({ userId: req.user._id })
      .sort('-createdAt')
      .limit(20);

    res.json({
      success: true,
      data: { assessments },
    });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/assessment/latest
const getLatestAssessment = async (req, res, next) => {
  try {
    const latestPHQ9 = await Assessment.findOne({
      userId: req.user._id,
      type: 'PHQ9',
    }).sort('-createdAt');

    const latestGAD7 = await Assessment.findOne({
      userId: req.user._id,
      type: 'GAD7',
    }).sort('-createdAt');

    res.json({
      success: true,
      data: {
        PHQ9: latestPHQ9 || null,
        GAD7: latestGAD7 || null,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getQuestions,
  submitAssessment,
  getAssessmentHistory,
  getLatestAssessment,
};