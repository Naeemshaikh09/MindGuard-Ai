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

// @route   GET /api/assessment/progress
const getAssessmentProgress = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { months = 6 } = req.query;

    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - parseInt(months));

    const assessments = await Assessment.find({
      userId,
      createdAt: { $gte: startDate },
    }).sort('createdAt');

    const phq9Data = assessments
      .filter(a => a.type === 'PHQ9')
      .map(a => ({
        date: a.createdAt,
        score: a.totalScore,
        severity: a.severity,
        riskLevel: a.riskLevel,
      }));

    const gad7Data = assessments
      .filter(a => a.type === 'GAD7')
      .map(a => ({
        date: a.createdAt,
        score: a.totalScore,
        severity: a.severity,
        riskLevel: a.riskLevel,
      }));

    const trend = {
      phq9: {
        current: phq9Data[phq9Data.length - 1]?.score || 0,
        previous: phq9Data[phq9Data.length - 2]?.score || 0,
        change: phq9Data.length >= 2 
          ? phq9Data[phq9Data.length - 1].score - phq9Data[phq9Data.length - 2].score 
          : 0,
        improving: phq9Data.length >= 2 
          ? phq9Data[phq9Data.length - 1].score < phq9Data[phq9Data.length - 2].score 
          : null,
      },
      gad7: {
        current: gad7Data[gad7Data.length - 1]?.score || 0,
        previous: gad7Data[gad7Data.length - 2]?.score || 0,
        change: gad7Data.length >= 2 
          ? gad7Data[gad7Data.length - 1].score - gad7Data[gad7Data.length - 2].score 
          : 0,
        improving: gad7Data.length >= 2 
          ? gad7Data[gad7Data.length - 1].score < gad7Data[gad7Data.length - 2].score 
          : null,
      },
    };

    res.json({
      success: true,
      data: {
        phq9: phq9Data,
        gad7: gad7Data,
        trend,
        totalAssessments: assessments.length,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/assessment/report/pdf
const generateAssessmentReport = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const user = await require('../models/User').findById(userId);

    const latestPHQ9 = await Assessment.findOne({ userId, type: 'PHQ9' }).sort('-createdAt');
    const latestGAD7 = await Assessment.findOne({ userId, type: 'GAD7' }).sort('-createdAt');

    if (!latestPHQ9 && !latestGAD7) {
      return res.status(404).json({
        success: false,
        message: 'No assessment results found',
      });
    }

    const PDFDocument = require('pdfkit');
    const doc = new PDFDocument({ margin: 50 });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=mindguard-assessment-${Date.now()}.pdf`
    );

    doc.pipe(res);

    // Header
    doc.fontSize(24).fillColor('#7C3AED').text('MindGuard AI', { align: 'center' });
    doc.moveDown(0.5);
    doc.fontSize(18).fillColor('#1E293B').text('Mental Health Assessment Report', { align: 'center' });
    doc.moveDown(0.3);
    doc.fontSize(10).fillColor('#64748B').text(
      `Generated on ${new Date().toLocaleDateString('en-IN', { 
        day: 'numeric', 
        month: 'long', 
        year: 'numeric' 
      })}`,
      { align: 'center' }
    );
    doc.moveDown(2);

    // Patient Information
    doc.fontSize(14).fillColor('#1E293B').text('Patient Information', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(11).fillColor('#475569');
    doc.text(`Name: ${user.displayName || 'Anonymous'}`);
    doc.text(`Age Group: ${user.ageGroup || 'Not specified'}`);
    doc.text(`Assessment Date: ${new Date().toLocaleDateString('en-IN')}`);
    doc.moveDown(1.5);

    // PHQ-9 Results
    if (latestPHQ9) {
      doc.fontSize(14).fillColor('#1E293B').text('PHQ-9: Depression Screening', { underline: true });
      doc.moveDown(0.5);
      doc.fontSize(11).fillColor('#475569');
      doc.text(`Total Score: ${latestPHQ9.totalScore}/27`);
      doc.text(`Severity: ${latestPHQ9.severity.replace('_', ' ').toUpperCase()}`);
      doc.text(`Risk Level: ${latestPHQ9.riskLevel.toUpperCase()}`);
      doc.text(`Date Taken: ${latestPHQ9.createdAt.toLocaleDateString('en-IN')}`);
      doc.moveDown(1);

      if (latestPHQ9.recommendations && latestPHQ9.recommendations.length > 0) {
        doc.fontSize(12).fillColor('#1E293B').text('Recommendations:');
        doc.moveDown(0.3);
        doc.fontSize(10).fillColor('#475569');
        latestPHQ9.recommendations.forEach((rec, i) => {
          doc.text(`${i + 1}. ${rec}`, { indent: 20 });
        });
      }
      doc.moveDown(1.5);
    }

    // GAD-7 Results
    if (latestGAD7) {
      doc.fontSize(14).fillColor('#1E293B').text('GAD-7: Anxiety Screening', { underline: true });
      doc.moveDown(0.5);
      doc.fontSize(11).fillColor('#475569');
      doc.text(`Total Score: ${latestGAD7.totalScore}/21`);
      doc.text(`Severity: ${latestGAD7.severity.replace('_', ' ').toUpperCase()}`);
      doc.text(`Risk Level: ${latestGAD7.riskLevel.toUpperCase()}`);
      doc.text(`Date Taken: ${latestGAD7.createdAt.toLocaleDateString('en-IN')}`);
      doc.moveDown(1);

      if (latestGAD7.recommendations && latestGAD7.recommendations.length > 0) {
        doc.fontSize(12).fillColor('#1E293B').text('Recommendations:');
        doc.moveDown(0.3);
        doc.fontSize(10).fillColor('#475569');
        latestGAD7.recommendations.forEach((rec, i) => {
          doc.text(`${i + 1}. ${rec}`, { indent: 20 });
        });
      }
      doc.moveDown(1.5);
    }

    // Overall Wellness Score
    const phqScore = latestPHQ9?.totalScore || 0;
    const gadScore = latestGAD7?.totalScore || 0;
    const wellnessScore = Math.round(100 - (phqScore / 27) * 50 - (gadScore / 21) * 50);

    doc.fontSize(14).fillColor('#1E293B').text('Overall Wellness Score', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(20).fillColor('#7C3AED').text(`${wellnessScore}/100`, { align: 'center' });
    doc.moveDown(1.5);

    // Disclaimer
    doc.fontSize(9).fillColor('#94A3B8').text(
      'DISCLAIMER: This assessment is for informational purposes only and does not constitute a medical diagnosis. ' +
      'Please consult with a qualified mental health professional for proper evaluation and treatment.',
      { align: 'justify' }
    );
    doc.moveDown(1);
    doc.fontSize(8).fillColor('#CBD5E1').text(
      'This report is confidential and intended solely for the patient and their healthcare provider. ' +
      'MindGuard AI | www.mindguard.ai | support@mindguard.ai',
      { align: 'center' }
    );

    doc.end();
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getQuestions,
  submitAssessment,
  getAssessmentHistory,
  getLatestAssessment,
  getAssessmentProgress,
  generateAssessmentReport,
};