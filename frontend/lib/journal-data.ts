export function analyzeJournal(text: string) {
  const lower = text.toLowerCase();

  let dominantEmotion = "neutral";
  let themes: string[] = [];
  let suggestion =
    "Thank you for taking the time to reflect. Writing things down can make emotional patterns easier to notice with gentleness and clarity.";

  const emotions = {
    joy: 0.08,
    sadness: 0.12,
    anger: 0.06,
    fear: 0.1,
    neutral: 0.64,
  };

  if (
    lower.includes("overwhelmed") ||
    lower.includes("stress") ||
    lower.includes("anxious") ||
    lower.includes("pressure") ||
    lower.includes("exams")
  ) {
    dominantEmotion = "fear";
    themes = ["academic stress", "pressure", "mental fatigue"];
    suggestion =
      "It sounds like stress may be taking up a lot of mental space right now. A calmer next step might be to break one concern into something smaller and more manageable.";
    return {
      dominantEmotion,
      themes,
      suggestion,
      emotions: {
        joy: 0.04,
        sadness: 0.18,
        anger: 0.07,
        fear: 0.51,
        neutral: 0.2,
      },
    };
  }

  if (
    lower.includes("lonely") ||
    lower.includes("alone") ||
    lower.includes("nobody") ||
    lower.includes("isolated") ||
    lower.includes("miss")
  ) {
    dominantEmotion = "sadness";
    themes = ["loneliness", "disconnection", "emotional need"];
    suggestion =
      "Your writing suggests a sense of emotional distance or isolation. It may help to identify one trusted person, place, or routine that makes you feel a little less alone.";
    return {
      dominantEmotion,
      themes,
      suggestion,
      emotions: {
        joy: 0.03,
        sadness: 0.58,
        anger: 0.08,
        fear: 0.14,
        neutral: 0.17,
      },
    };
  }

  if (
    lower.includes("angry") ||
    lower.includes("frustrated") ||
    lower.includes("annoyed") ||
    lower.includes("irritated")
  ) {
    dominantEmotion = "anger";
    themes = ["frustration", "emotional tension", "reaction"];
    suggestion =
      "It seems there is built-up frustration in what you wrote. Before reacting further, you may find it helpful to slow down and name what felt most unfair or difficult.";
    return {
      dominantEmotion,
      themes,
      suggestion,
      emotions: {
        joy: 0.03,
        sadness: 0.15,
        anger: 0.57,
        fear: 0.1,
        neutral: 0.15,
      },
    };
  }

  if (
    lower.includes("better") ||
    lower.includes("grateful") ||
    lower.includes("peaceful") ||
    lower.includes("calm") ||
    lower.includes("happy")
  ) {
    dominantEmotion = "joy";
    themes = ["stability", "gratitude", "relief"];
    suggestion =
      "Your reflection suggests moments of steadiness or relief. Holding onto what helped today may support you on days that feel heavier.";
    return {
      dominantEmotion,
      themes,
      suggestion,
      emotions: {
        joy: 0.58,
        sadness: 0.08,
        anger: 0.04,
        fear: 0.06,
        neutral: 0.24,
      },
    };
  }

  themes = ["self-reflection", "daily processing", "emotional awareness"];

  return {
    dominantEmotion,
    themes,
    suggestion,
    emotions,
  };
}