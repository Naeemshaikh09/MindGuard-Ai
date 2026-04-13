const CRISIS_KEYWORDS = {
  critical: [
    'want to die',
    'kill myself',
    'end my life',
    'suicide',
    'no reason to live',
    'better off dead',
    'want to end it',
    'self harm',
    'hurt myself',
    'cut myself',
    'hang myself',
    'marna chahta',
    'marna chahti',
    'jeena nahi chahta',
    'jeena nahi chahti',
    'zindagi khatam',
    'mar jana chahta',
    'khud ko khatam',
    'aatmhatya',
  ],
  high: [
    'hopeless',
    'worthless',
    'nobody cares',
    'no one cares',
    'giving up',
    "can't go on",
    'cant go on',
    "can't take it",
    'cant take it',
    'trapped',
    'burden to everyone',
    'no way out',
    'want to disappear',
    'wish i was dead',
    'koi fayda nahi',
    'koi samajhta nahi',
    'akela hu',
    'akeli hu',
    'haar gaya',
    'haar gayi',
    'thak gaya',
    'thak gayi',
    'sab khatam',
  ],
  moderate: [
    'stressed',
    'anxious',
    'depressed',
    'lonely',
    'isolated',
    'overwhelmed',
    'exhausted',
    'burned out',
    'panic',
    'scared',
    'terrified',
    'crying',
    "can't sleep",
    'cant sleep',
    'not eating',
    'no appetite',
    'tension',
    'pareshan',
    'udaas',
    'dara hua',
    'dar lag raha',
    'neend nahi aati',
    'rona aa raha',
  ],
};

const CRISIS_RESPONSES = {
  critical: {
    message:
      "I can sense you're going through something really painful right now. You matter, and you deserve support. Please reach out to a professional who can help.",
    helplines: [
      { name: 'iCall', number: '9152987821', available: 'Mon-Sat 8am-10pm' },
      { name: 'Vandrevala Foundation', number: '1860-2662-345', available: '24/7' },
      { name: 'NIMHANS', number: '080-46110007', available: '24/7' },
      { name: 'Emergency', number: '112', available: '24/7' },
    ],
    showAlert: true,
    action: 'crisis_intervention',
  },
  high: {
    message:
      "It sounds like you're carrying a heavy weight right now. You don't have to face this alone. I'd encourage you to talk to someone who can truly help.",
    helplines: [
      { name: 'iCall', number: '9152987821', available: 'Mon-Sat 8am-10pm' },
      { name: 'Vandrevala Foundation', number: '1860-2662-345', available: '24/7' },
    ],
    showAlert: true,
    action: 'suggest_professional',
  },
  moderate: {
    message: "I hear you. What you're feeling is valid. Let's work through this together.",
    showAlert: false,
    action: 'continue_support',
  },
  none: {
    message: '',
    showAlert: false,
    action: 'normal_chat',
  },
};

function detectCrisis(text) {
  const lowerText = text.toLowerCase().trim();

  // Negation prefixes — if these appear before a keyword, skip it
  // e.g. "I don't want to die" should NOT trigger crisis detection
  const NEGATION_PREFIXES = /\b(don'?t|didn'?t|won'?t|wouldn'?t|can'?t|couldn'?t|shouldn'?t|never|not|no way|nahi|mat|na)\s+/i;

  function isNegated(keyword, text) {
    const idx = text.indexOf(keyword);
    if (idx === -1) return false;
    // Check the 30 chars before the keyword for negation
    const before = text.slice(Math.max(0, idx - 30), idx);
    return NEGATION_PREFIXES.test(before);
  }

  // Sarcasm/humor context — phrases that indicate non-literal use
  const SARCASM_CONTEXT = /\b(laughing|lol|lmao|haha|joke|kidding|jk|funny|hilarious|dying of|bored to|so bored)\b/i;
  const hasSarcasmContext = SARCASM_CONTEXT.test(lowerText);

  let detectedLevel = 'none';
  let matchedKeywords = [];

  for (const keyword of CRISIS_KEYWORDS.critical) {
    if (lowerText.includes(keyword)) {
      // Skip if negated or in obvious sarcasm context
      if (isNegated(keyword, lowerText)) continue;
      if (hasSarcasmContext && ['want to die', 'kill myself', 'end my life'].includes(keyword)) continue;
      detectedLevel = 'critical';
      matchedKeywords.push(keyword);
    }
  }

  if (detectedLevel === 'none') {
    for (const keyword of CRISIS_KEYWORDS.high) {
      if (lowerText.includes(keyword)) {
        if (isNegated(keyword, lowerText)) continue;
        detectedLevel = 'high';
        matchedKeywords.push(keyword);
      }
    }
  }

  if (detectedLevel === 'none') {
    for (const keyword of CRISIS_KEYWORDS.moderate) {
      if (lowerText.includes(keyword)) {
        detectedLevel = 'moderate';
        matchedKeywords.push(keyword);
      }
    }
  }

  return {
    level: detectedLevel,
    matchedKeywords,
    response: CRISIS_RESPONSES[detectedLevel],
    requiresIntervention: ['critical', 'high'].includes(detectedLevel),
    timestamp: new Date(),
  };
}

module.exports = { detectCrisis, CRISIS_KEYWORDS, CRISIS_RESPONSES };