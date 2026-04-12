export const demoMessages = [
  {
    id: 1,
    role: "assistant",
    content:
      "Hi. I'm here with you. You can share whatever feels important right now, and we can take it one step at a time.",
    emotion: "neutral",
    timestamp: "09:40 AM",
  },
  {
    id: 2,
    role: "user",
    content:
      "I’ve been feeling very overwhelmed lately. I’m struggling with exams and I can’t sleep properly.",
    emotion: "anxious",
    timestamp: "09:41 AM",
  },
  {
    id: 3,
    role: "assistant",
    content:
      "That sounds really heavy, especially when stress starts affecting sleep. It makes sense that your mind feels overloaded right now. Would you like to slow things down together and focus on what feels most difficult at this moment?",
    emotion: "supportive",
    timestamp: "09:41 AM",
  },
];

export const quickPrompts = [
  "I feel stressed about my future",
  "I’ve been feeling lonely",
  "Help me calm down",
  "I can’t sleep because of anxiety",
];

export function getEmotionMeta(emotion: string) {
  switch (emotion) {
    // Controller-emitted values (chatController.js detectEmotions)
    case "fear":
    case "anxious":
      return { label: "Anxiety detected", color: "bg-amber-100 text-amber-700 border-amber-200" };
    case "sadness":
    case "sad":
      return { label: "Sadness detected", color: "bg-sky-100 text-sky-700 border-sky-200" };
    case "anger":
      return { label: "Frustration detected", color: "bg-orange-100 text-orange-700 border-orange-200" };
    case "joy":
      return { label: "Positive mood", color: "bg-emerald-100 text-emerald-700 border-emerald-200" };
    case "supportive":
      return { label: "Supportive response", color: "bg-primary/10 text-primary border-primary/15" };
    case "critical":
      return { label: "High-risk language detected", color: "bg-rose-100 text-rose-700 border-rose-200" };
    default:
      return { label: "Emotionally neutral", color: "bg-muted text-muted-foreground border-border" };
  }
}