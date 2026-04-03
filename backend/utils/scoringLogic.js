function scorePHQ9(answers) {
  const totalScore = answers.reduce((sum, a) => sum + a.answer, 0);

  let severity, riskLevel, recommendations;

  if (totalScore <= 4) {
    severity = 'minimal';
    riskLevel = 'low';
    recommendations = [
      'Continue maintaining your mental wellness',
      'Practice daily gratitude',
      'Stay connected with friends and family',
    ];
  } else if (totalScore <= 9) {
    severity = 'mild';
    riskLevel = 'moderate';
    recommendations = [
      'Consider regular exercise and mindfulness',
      'Talk to a trusted friend about how you feel',
      'Try daily mood tracking',
      'Practice breathing exercises regularly',
    ];
  } else if (totalScore <= 14) {
    severity = 'moderate';
    riskLevel = 'high';
    recommendations = [
      'We recommend speaking with a counselor',
      'Use AI chat for daily support',
      'Practice guided calming exercises',
      'Reach out to someone you trust',
      'Maintain a more regular sleep schedule',
    ];
  } else if (totalScore <= 19) {
    severity = 'moderately_severe';
    riskLevel = 'high';
    recommendations = [
      'Please consider professional mental health support',
      'Talk to a counselor or therapist soon',
      'Use support resources if you feel overwhelmed',
      'Reach out to someone you trust today',
    ];
  } else {
    severity = 'severe';
    riskLevel = 'critical';
    recommendations = [
      'Please seek immediate professional support',
      'Call iCall helpline: 9152987821',
      'Call Vandrevala Foundation: 1860-2662-345',
      'You are not alone — immediate help is available',
    ];
  }

  return { totalScore, severity, riskLevel, recommendations };
}

function scoreGAD7(answers) {
  const totalScore = answers.reduce((sum, a) => sum + a.answer, 0);

  let severity, riskLevel, recommendations;

  if (totalScore <= 4) {
    severity = 'minimal';
    riskLevel = 'low';
    recommendations = [
      'Your anxiety levels appear manageable',
      'Continue healthy calming routines',
      'Maintain balance and rest',
    ];
  } else if (totalScore <= 9) {
    severity = 'mild';
    riskLevel = 'moderate';
    recommendations = [
      'Try breathing exercises daily',
      'Limit screen overload before sleep',
      'Use journaling to process recurring thoughts',
      'Practice calming techniques regularly',
    ];
  } else if (totalScore <= 14) {
    severity = 'moderate';
    riskLevel = 'high';
    recommendations = [
      'Consider speaking with a therapist',
      'Practice grounding exercises',
      'Use the support resources regularly',
      'Reach out to a trusted person',
    ];
  } else {
    severity = 'severe';
    riskLevel = 'critical';
    recommendations = [
      'Please consult a mental health professional soon',
      'Use immediate support resources if symptoms feel unmanageable',
      'Call iCall: 9152987821 for support',
      'You deserve support — please reach out today',
    ];
  }

  return { totalScore, severity, riskLevel, recommendations };
}

function calculateWellnessScore(params) {
  const {
    phq9Score = 0,
    gad7Score = 0,
    moodAvg = 5,
    sleepAvg = 7,
    streakDays = 0,
    exerciseCount = 0,
  } = params;

  const phqNormalized = Math.max(0, 100 - (phq9Score / 27) * 100);
  const gadNormalized = Math.max(0, 100 - (gad7Score / 21) * 100);
  const moodNormalized = moodAvg * 10;

  let sleepNormalized;
  if (sleepAvg >= 7 && sleepAvg <= 9) {
    sleepNormalized = 100;
  } else if (sleepAvg >= 5 && sleepAvg < 7) {
    sleepNormalized = 60;
  } else if (sleepAvg > 9 && sleepAvg <= 11) {
    sleepNormalized = 70;
  } else {
    sleepNormalized = 30;
  }

  const streakBonus = Math.min(10, streakDays);
  const exerciseBonus = Math.min(10, exerciseCount * 2);

  const wellness =
    phqNormalized * 0.25 +
    gadNormalized * 0.2 +
    moodNormalized * 0.25 +
    sleepNormalized * 0.15 +
    streakBonus +
    exerciseBonus * 0.05;

  return Math.round(Math.min(100, Math.max(0, wellness)));
}

function getRiskLevel(wellnessScore) {
  if (wellnessScore >= 75) return 'low';
  if (wellnessScore >= 50) return 'moderate';
  if (wellnessScore >= 25) return 'high';
  return 'critical';
}

module.exports = {
  scorePHQ9,
  scoreGAD7,
  calculateWellnessScore,
  getRiskLevel,
};