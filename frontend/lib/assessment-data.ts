export const PHQ9_QUESTIONS = [
  "Little interest or pleasure in doing things",
  "Feeling down, depressed, or hopeless",
  "Trouble falling asleep, staying asleep, or sleeping too much",
  "Feeling tired or having little energy",
  "Poor appetite or overeating",
  "Feeling bad about yourself — or feeling like you have let yourself or others down",
  "Trouble concentrating on things, such as reading or studying",
  "Moving or speaking so slowly that others may notice, or feeling unusually restless",
  "Thoughts that you would be better off dead or of hurting yourself in some way",
];

export const GAD7_QUESTIONS = [
  "Feeling nervous, anxious, or on edge",
  "Not being able to stop or control worrying",
  "Worrying too much about different things",
  "Trouble relaxing",
  "Being so restless that it is hard to sit still",
  "Becoming easily annoyed or irritable",
  "Feeling afraid as if something awful might happen",
];

// Stress scale (PSS-4 adapted)
export const STRESS_QUESTIONS = [
  "Felt that you were unable to control the important things in your life?",
  "Felt difficulties were piling up so high that you could not overcome them?",
  "Felt nervous and stressed?",
  "Been upset because of something that happened unexpectedly?",
];

// Sleep quality (PSQI adapted)
export const SLEEP_QUESTIONS = [
  "How often have you had trouble falling asleep within 30 minutes?",
  "How often have you woken up in the middle of the night or early morning?",
  "How often have you felt too hot, too cold, or had bad dreams disrupting sleep?",
  "How often have you felt sleepy during the day?",
];

// Burnout scale (MBI adapted)
export const BURNOUT_QUESTIONS = [
  "I feel emotionally drained from my work/studies",
  "I feel used up at the end of the day",
  "I feel burned out from my work/studies",
  "I feel frustrated by my work/studies",
];

export const ASSESSMENT_OPTIONS = [
  { value: 0, label: "Not at all" },
  { value: 1, label: "Several days" },
  { value: 2, label: "More than half the days" },
  { value: 3, label: "Nearly every day" },
];

export function getPHQSeverity(score: number) {
  if (score <= 4) return { label: "Minimal", risk: "low" };
  if (score <= 9) return { label: "Mild", risk: "moderate" };
  if (score <= 14) return { label: "Moderate", risk: "high" };
  if (score <= 19) return { label: "Moderately Severe", risk: "high" };
  return { label: "Severe", risk: "critical" };
}

export function getGADSeverity(score: number) {
  if (score <= 4) return { label: "Minimal", risk: "low" };
  if (score <= 9) return { label: "Mild", risk: "moderate" };
  if (score <= 14) return { label: "Moderate", risk: "high" };
  return { label: "Severe", risk: "critical" };
}

export function calculateWellnessScore(phqScore: number, gadScore: number) {
  const phqNormalized = Math.max(0, 100 - (phqScore / 27) * 100);
  const gadNormalized = Math.max(0, 100 - (gadScore / 21) * 100);
  return Math.round(phqNormalized * 0.55 + gadNormalized * 0.45);
}

export function getWellnessLabel(score: number) {
  if (score >= 80) {
    return {
      label: "Excellent",
      description: "You're showing strong emotional resilience and balance. Keep maintaining these healthy patterns.",
    };
  }
  if (score >= 60) {
    return {
      label: "Good",
      description: "You're doing well, though there may be small areas for reflection. Your current state is stable.",
    };
  }
  if (score >= 40) {
    return {
      label: "Moderate",
      description: "You're navigating some challenges. This is a good time to prioritize self-care and gentle reflection.",
    };
  }
  return {
    label: "Needs Attention",
    description: "Things feel heavy right now. Please consider reaching out for support and being extra kind to yourself.",
  };
}

export function getStressSeverity(score: number) {
  if (score <= 4) return { label: "Low", risk: "low" };
  if (score <= 8) return { label: "Moderate", risk: "moderate" };
  return { label: "High", risk: "high" };
}

export function getSleepSeverity(score: number) {
  if (score <= 3) return { label: "Good", risk: "low" };
  if (score <= 7) return { label: "Fair", risk: "moderate" };
  return { label: "Poor", risk: "high" };
}

export function getBurnoutSeverity(score: number) {
  if (score <= 4) return { label: "Low", risk: "low" };
  if (score <= 8) return { label: "Moderate", risk: "moderate" };
  return { label: "High", risk: "high" };
}
