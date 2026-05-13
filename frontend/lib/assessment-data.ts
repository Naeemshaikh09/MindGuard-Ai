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

// Additional assessment question sets
export const STRESS_QUESTIONS = [
  "How often have you felt unable to control important things in your life?",
  "How often have you felt confident about your ability to handle personal problems?",
  "How often have you felt that things were going your way?",
  "How often have you felt difficulties were piling up so high that you could not overcome them?",
  "How often have you been upset because of something that happened unexpectedly?",
  "How often have you felt nervous and stressed?",
  "How often have you been able to control irritations in your life?",
  "How often have you felt on top of things?",
  "How often have you been angered because of things that happened outside your control?",
  "How often have you felt that you were on top of things?",
];

export const SLEEP_QUESTIONS = [
  "How would you rate your sleep quality overall?",
  "How long does it usually take you to fall asleep?",
  "How often do you wake up during the night?",
  "How rested do you feel when you wake up in the morning?",
  "How often do you feel sleepy during the day?",
  "How often do you have trouble staying awake during the day?",
  "How satisfied are you with your current sleep pattern?",
];

export const BURNOUT_QUESTIONS = [
  "How often do you feel emotionally drained from your work?",
  "How often do you feel used up at the end of the workday?",
  "How often do you feel fatigued when you get up in the morning and have to face another day?",
  "How often do you feel that you can easily understand how your colleagues feel?",
  "How often do you feel that you treat some colleagues as if they were impersonal objects?",
  "How often do you feel that working with people all day is really a strain?",
  "How often do you feel that you deal very effectively with the problems of your colleagues?",
  "How often do you feel burned out from your work?",
  "How often do you feel that you are positively influencing other people's lives?",
];

export function getWellnessLabel(score: number): { label: string; description: string } {
  if (score >= 80) return { label: "Excellent", description: "Your mental wellness is in great shape. Keep up the positive habits!" };
  if (score >= 60) return { label: "Good", description: "You're doing well. Small improvements can take you even further." };
  if (score >= 40) return { label: "Fair", description: "There's room for improvement. Consider exploring our resources and tools." };
  if (score >= 20) return { label: "Poor", description: "Your wellness needs attention. We recommend speaking with a professional." };
  return { label: "Critical", description: "Please reach out for support. You don't have to face this alone." };
}
