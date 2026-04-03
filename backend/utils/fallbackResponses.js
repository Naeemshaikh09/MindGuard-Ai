const FALLBACK_RESPONSES = {
  happy: [
    "That's wonderful to hear! 😊 What's been making you feel good today?",
    "I'm so glad you're feeling positive! Keep nurturing that energy. 🌟",
    "Your happiness is meaningful. Tell me more about your day. 💛",
  ],
  calm: [
    "It's great that you're feeling calm. That inner peace is valuable. 🧘",
    "Enjoy this moment of steadiness. You deserve it. 🌿",
    "A calm mind can be a gentle place to begin from. ☮️",
  ],
  neutral: [
    "Thanks for sharing how you feel. I'm here if you want to talk more. 💙",
    "Sometimes neutral is completely okay. There’s no pressure to feel differently. 🤗",
    "I’m here with you. Want to explore what’s been on your mind? 💜",
  ],
  sad: [
    "I hear you, and it's okay to feel sad. Your feelings are valid. 💙 Would you like to talk about what feels most present right now?",
    "Sadness can feel heavy, and you don’t have to sit with it alone. 🤗",
    "I’m sorry it’s been feeling this way. If you want, we can move through it one thought at a time. 💜",
  ],
  anxious: [
    "I understand anxiety can feel overwhelming. Let's take this one step at a time. Would you like to try a breathing exercise? 😮‍💨",
    "Anxiety can make everything feel louder. Try taking 3 slow breaths right now. 🌊",
    "I hear you. This may feel intense, but you don’t have to figure it all out at once. 💙",
  ],
  angry: [
    "It’s completely valid to feel angry. Your emotions matter. Want to talk about what triggered this? 🔥",
    "Anger often carries something deeper underneath it. I’m here to listen without judgment. 💜",
    "I hear your frustration. If you’d like, we can slow down and identify what felt most difficult. 📝",
  ],
  stressed: [
    "Stress can feel heavy. Let’s break things down together — what feels like the biggest pressure right now? 🌟",
    "You may be carrying a lot right now. Be kind to yourself. Would a calming exercise help? 🧘",
    "I understand the pressure you're feeling. What’s one part of it we can make smaller together? 💙",
  ],
  crisis: [
    "I can sense you're going through something very difficult right now. You are not alone, and you matter deeply. Please reach out to: iCall: 9152987821 | Vandrevala Foundation: 1860-2662-345 | Emergency: 112. You deserve immediate support. 💙",
  ],
  default: [
    "Thank you for sharing with me. I’m here to listen. Tell me more about how you're feeling. 💜",
    "I appreciate you opening up. Whatever you're going through, you don’t have to face it alone. 🤗",
    "I’m here for you. Share as much or as little as feels right. 💙",
  ],
};

function normalizeEmotion(emotion = 'default') {
  const map = {
    joy: 'happy',
    happiness: 'happy',
    sadness: 'sad',
    fear: 'anxious',
    anxiety: 'anxious',
    anger: 'angry',
    neutral: 'neutral',
    calm: 'calm',
    stressed: 'stressed',
  };

  return map[emotion] || emotion || 'default';
}

function getFallbackResponse(emotion = 'default') {
  const normalized = normalizeEmotion(emotion);
  const responses = FALLBACK_RESPONSES[normalized] || FALLBACK_RESPONSES.default;
  return responses[Math.floor(Math.random() * responses.length)];
}

module.exports = { getFallbackResponse, FALLBACK_RESPONSES, normalizeEmotion };