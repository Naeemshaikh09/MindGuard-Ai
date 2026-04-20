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