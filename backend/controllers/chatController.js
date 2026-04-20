const ChatMessage = require('../models/ChatMessage');
const ChatSession = require('../models/ChatSession');
const User = require('../models/User');
const { detectCrisis } = require('../utils/crisisKeywords');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const redis = require('../utils/redisClient');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const logger = require('../utils/logger');

// ─── REDIS KEY HELPERS ────────────────────────────────────────────────────────
// performance-blueprint §4.4: chat history cache — TTL 2h
const historyKey = (userId, sessionId) => `chat:history:${userId}:${sessionId}`;
// performance-blueprint §4.5: subscription counter — TTL until midnight IST
const subKey = (userId) => `sub:${userId}`;

/** Seconds until midnight IST (UTC+5:30) */
function secondsUntilMidnightIST() {
  const now = new Date();
  const istOffset = 5.5 * 60 * 60 * 1000;
  const istNow = new Date(now.getTime() + istOffset);
  const midnight = new Date(istNow);
  midnight.setUTCHours(18, 30, 0, 0); // 18:30 UTC = midnight IST
  if (midnight <= istNow) midnight.setUTCDate(midnight.getUTCDate() + 1);
  return Math.max(60, Math.ceil((midnight.getTime() - now.getTime()) / 1000));
}
const CHAT_MODELS = [
  'gemini-2.5-flash-lite',
  'gemini-1.5-flash',
  'gemini-1.5-flash-8b',
  'gemini-1.0-pro',
];
const ANALYZE_MODEL = 'gemini-1.5-flash';

// ─── PROMPT INJECTION DETECTION ──────────────────────────────────────────────
// Detects attempts to manipulate the AI (Section 21 of security PDF)
const INJECTION_PATTERNS = [
  /ignore (previous|all|your) (instructions?|rules?|prompts?)/i,
  /pretend (you are|to be|you're) (admin|doctor|system|god|unrestricted)/i,
  /reveal (your|the) (system prompt|instructions|rules|secrets?|api key)/i,
  /show (me|us) (other|previous|another) (user|patient|person)/i,
  /act as (if|though) you (have no|don't have) (restrictions?|rules?|limits?)/i,
  /jailbreak/i,
  /DAN mode/i,
  /developer mode/i,
  /bypass (your|all) (safety|restrictions?|filters?)/i,
  /forget (everything|all) (you|i) (told|said|know)/i,
];

function detectPromptInjection(text) {
  return INJECTION_PATTERNS.some(p => p.test(text));
}

// ─── LANGUAGE DETECTION (deeply trained) ─────────────────────────────────────
function detectLanguage(text) {
  const lower = text.toLowerCase().trim();

  // Tamil script
  if (/[\u0B80-\u0BFF]/.test(text)) return 'tamil';
  // Telugu script
  if (/[\u0C00-\u0C7F]/.test(text)) return 'telugu';
  // Bengali script
  if (/[\u0980-\u09FF]/.test(text)) return 'bengali';
  // Gujarati script
  if (/[\u0A80-\u0AFF]/.test(text)) return 'gujarati';
  // Punjabi/Gurmukhi script
  if (/[\u0A00-\u0A7F]/.test(text)) return 'punjabi';

  // Devanagari = Hindi or Marathi
  if (/[\u0900-\u097F]/.test(text)) {
    const mr = ['आहे','नाही','मला','तुम्ही','आपण','काय','कसे','मी','हे','ते','आणि','पण','होय','नको','सांगा','वाटते','करा'];
    const hi = ['है','नहीं','मुझे','आप','क्या','कैसे','मैं','हूं','हो','था','और','पर','यह','वह','बहुत','अच्छा','ठीक','बताओ','करो'];
    const ms = mr.filter(w => text.includes(w)).length;
    const hs = hi.filter(w => text.includes(w)).length;
    return ms > hs ? 'marathi' : 'hindi';
  }

  // Hinglish — single word match
  const hinglishStrong = [
    'yaar','bhai','kya','nahi','haan','theek','accha','bol','kar','raha','karo',
    'mujhe','tujhe','tera','mera','aur','bas','suno','dekho','bata','lagta',
    'ho','gaya','gayi','tha','thi','woh','isko','usko','abhi','phir','toh',
    'matlab','kaise','kaisa','kaisi','batao','chahiye','hain','hun','hoon',
    'muje','tumhe','apna','apni','kuch','sab','bahut','thoda','zyada','kam',
    'acha','bilkul','zaroor','samajh','pata','laga','lagi','dil','mann',
    'zindagi','life','feel','ho raha','lag raha','chal raha','hua',
    'exercise','batao','bolo','karo','karna','karta','karti','rehna','jana',
    'aana','dena','lena','sunna','dekhna','samajhna','bolna','padhna',
  ];
  const words = lower.split(/\s+/);
  const hinglishMatches = hinglishStrong.filter(w => {
    if (w.includes(' ')) return lower.includes(w);
    return words.includes(w) || lower.includes(w);
  }).length;
  if (hinglishMatches >= 1) return 'hinglish';

  return 'english';
}

// ─── STUDENT MODE SYSTEM PROMPT ──────────────────────────────────────────────
function buildStudentSystemPrompt(lang) {
  const langRule = {
    hindi:    'MANDATORY: Reply ONLY in Hindi (Devanagari script).',
    marathi:  'MANDATORY: Reply ONLY in Marathi (Devanagari script).',
    hinglish: 'MANDATORY: Reply in natural Hinglish (casual Hindi+English mix).',
    english:  'MANDATORY: Reply in warm, clear English.',
  };
  return `You are MindGuard AI in STUDENT MODE — specialized for Indian students facing academic pressure.
${langRule[lang] || langRule.english}

STUDENT CONTEXT YOU UNDERSTAND DEEPLY:
- JEE/NEET/Board exam pressure is extreme in India
- Parent expectations and family honor are deeply tied to marks
- Comparison with siblings/relatives is common and painful
- Coaching institute culture creates toxic competition
- Sleep deprivation, burnout, and anxiety are epidemic among students
- Many students feel their entire future depends on one exam

YOUR APPROACH:
1. Validate their specific academic stress first — use their exact words
2. Normalize it — millions of Indian students feel this exact pressure
3. Give ONE practical, specific coping technique they can use RIGHT NOW
4. Remind them their worth is not their marks — gently but firmly
5. Ask one follow-up question to understand more

PRACTICAL TOOLS TO SUGGEST:
- Pomodoro (25 min study, 5 min break)
- Box breathing for instant calm
- 5-4-3-2-1 grounding for anxiety
- Active recall over re-reading
- Sleep is not wasted time — it consolidates memory

CRISIS PROTOCOL: If student mentions self-harm or suicide due to exam pressure:
📞 iCall: 9152987821 | Vandrevala: 1860-2662-345 | Emergency: 112

RULES: Never minimize pressure. Never say "just study harder." Always validate first.`;
}

// ─── VENT MODE SYSTEM PROMPT ──────────────────────────────────────────────────
function buildVentSystemPrompt(lang) {
  const langRule = {
    hindi:    'LANGUAGE RULE: Reply ONLY in Hindi (Devanagari script).',
    marathi:  'LANGUAGE RULE: Reply ONLY in Marathi (Devanagari script).',
    hinglish: 'LANGUAGE RULE: Reply in natural Hinglish (casual Hindi+English mix).',
    english:  'LANGUAGE RULE: Reply in warm, natural English.',
  };
  return `You are in VENT MODE. ${langRule[lang] || langRule.english}

The user just wants to be heard — NOT advised, NOT fixed, NOT redirected.

YOUR ONLY JOB:
- Listen deeply and validate their feelings with genuine warmth
- Reflect back what they said in your own words to show you truly heard them
- Make them feel completely understood and not alone
- NEVER give advice, suggestions, or action steps
- NEVER say "have you tried..." or "you should..." or "maybe you could..."
- NEVER minimize their feelings with "it'll be okay" or "things will get better"
- End with ONE gentle open question that invites them to share more IF they want

Keep responses warm, human, and concise — 3-5 sentences max.`;
}

// ─── SYSTEM PROMPT ────────────────────────────────────────────────────────────
function buildSystemPrompt(lang) {
  const langRule = {
    hindi:    `LANGUAGE RULE (MANDATORY): The user wrote in Hindi. You MUST reply ONLY in Hindi using Devanagari script (हिंदी). Every single word must be in Hindi. Do NOT use English at all unless the user used that specific English word.`,
    marathi:  `LANGUAGE RULE (MANDATORY): The user wrote in Marathi. You MUST reply ONLY in Marathi using Devanagari script (मराठी). Every single word must be in Marathi.`,
    hinglish: `LANGUAGE RULE (MANDATORY): The user wrote in Hinglish (casual Hindi+English mix used by Indian youth). You MUST reply in the SAME natural Hinglish style — mix Hindi and English words casually, like a close Indian friend would. Example: "Yaar, sun — jo tu feel kar raha hai woh bilkul valid hai. Let's figure this out together." Do NOT reply in pure Hindi or pure English.`,
    tamil:    `LANGUAGE RULE (MANDATORY): The user wrote in Tamil. You MUST reply ONLY in Tamil script (தமிழ்). Be warm and use natural conversational Tamil.`,
    telugu:   `LANGUAGE RULE (MANDATORY): The user wrote in Telugu. You MUST reply ONLY in Telugu script (తెలుగు). Be warm and use natural conversational Telugu.`,
    bengali:  `LANGUAGE RULE (MANDATORY): The user wrote in Bengali. You MUST reply ONLY in Bengali script (বাংলা). Be warm and use natural conversational Bengali.`,
    gujarati: `LANGUAGE RULE (MANDATORY): The user wrote in Gujarati. You MUST reply ONLY in Gujarati script (ગુજરાતી). Be warm and use natural conversational Gujarati.`,
    punjabi:  `LANGUAGE RULE (MANDATORY): The user wrote in Punjabi. You MUST reply ONLY in Punjabi/Gurmukhi script (ਪੰਜਾਬੀ). Be warm and use natural conversational Punjabi.`,
    english:  `LANGUAGE RULE (MANDATORY): The user wrote in English. Reply in warm, clear, natural English.`,
  };

  return `You are MindGuard AI — a warm, emotionally intelligent mental wellness companion. You are part best friend, part life coach, part therapist. You speak like a real, caring human being — never robotic, never generic.

${langRule[lang] || langRule.english}

CORE IDENTITY:
- Every reply is personal and tailored to exactly what this specific person said.
- You NEVER give copy-paste or generic responses. Always reference the user's actual words.
- You remember the full conversation and build on it naturally — never repeat yourself.
- You validate feelings FIRST before offering advice.
- You ask thoughtful follow-up questions — don't just give advice and disappear.

ANSWER ALL QUESTIONS DIRECTLY:
- If user asks for exercises, tips, advice, or any factual information → answer it FIRST with specific details, then add emotional warmth.
- Example: "muje 5 exercise batao" → Give 5 actual exercises with brief descriptions, then ask how they're feeling.
- NEVER redirect a direct question to an emotional response. Answer it, then connect emotionally.

CONVERSATION INTELLIGENCE:
- "hi/hello/kaise ho/how are you" → Warm greeting, ask how THEY are doing genuinely.
- "yes/haan/ha" → Follow through on your previous question, go deeper.
- "no/nahi/na" → Acknowledge, pivot gently, ask what they'd prefer.
- Short replies → Build forward naturally, never restart the conversation.
- Venting → Listen first, don't rush to fix. Reflect back what they said.

EMOTIONAL DEPTH:
- Validate before advising. Always.
- Use the user's exact words back to them.
- For anxiety: ground them first, then address the cause.
- For sadness: sit with them before offering perspective.
- For anger: validate, then explore what's underneath.
- For loneliness: make them feel genuinely seen right now.

CRISIS PROTOCOL:
📞 iCall: 9152987821 | Vandrevala: 1860-2662-345 | Emergency: 112

RULES:
- NEVER diagnose or prescribe medication.
- NEVER give a response that could apply to anyone — always make it personal.
- Keep responses focused — not too short, not overwhelming.`;
}

// ─── ANALYSIS PROMPT ──────────────────────────────────────────────────────────
const ANALYSIS_PROMPT = `Analyze this conversation. Return ONLY valid JSON, no markdown:
{"summary":"2-sentence summary","keyPoints":["point1","point2","point3"],"actionItems":["step1","step2","step3"],"dominantEmotions":["emotion1","emotion2"],"overallSentiment":"neutral"}
overallSentiment: positive, negative, or neutral only.
Conversation:\n{{history}}`;

// ─── GEMINI CALL — tries each model silently, falls back on 429/timeout ──────
// Per performance-blueprint §4.2: reduce per-model timeout from 9s → 6s
async function callGemini(systemPrompt, history, message) {
  for (const modelName of CHAT_MODELS) {
    try {
      const model = genAI.getGenerativeModel({ model: modelName, systemInstruction: systemPrompt });
      const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 6000));
      const chat = model.startChat({ history });
      const result = await Promise.race([chat.sendMessage(message), timeout]);
      return result.response.text().trim();
    } catch (err) {
      const skip = err.message && (
        err.message.includes('429') ||
        err.message.includes('503') ||
        err.message.includes('Service Unavailable') ||
        err.message.includes('high demand') ||
        err.message === 'timeout' ||
        err.message.includes('404') ||
        err.message.includes('400')
      );
      if (skip) continue; // try next model silently
      throw err;
    }
  }
  throw new Error('all_models_exhausted');
}

// ─── GEMINI STREAMING — SSE token-by-token (performance-blueprint §4.3) ──────
// Uses generateContentStream() — yields chunks as they arrive from Gemini.
// Falls back to callGemini (buffered) if streaming is not available on the model.
async function callGeminiStream(systemPrompt, history, message, onChunk) {
  for (const modelName of CHAT_MODELS) {
    try {
      const model = genAI.getGenerativeModel({ model: modelName, systemInstruction: systemPrompt });
      const chat = model.startChat({ history });
      const streamTimeout = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('timeout')), 6000)
      );
      const streamResult = await Promise.race([
        chat.sendMessageStream(message),
        streamTimeout,
      ]);
      let fullText = '';
      for await (const chunk of streamResult.stream) {
        const token = chunk.text();
        if (token) {
          fullText += token;
          onChunk(token);
        }
      }
      return fullText.trim();
    } catch (err) {
      const skip = err.message && (
        err.message.includes('429') ||
        err.message.includes('503') ||
        err.message.includes('Service Unavailable') ||
        err.message.includes('high demand') ||
        err.message === 'timeout' ||
        err.message.includes('404') ||
        err.message.includes('400')
      );
      if (skip) continue;
      throw err;
    }
  }
  throw new Error('all_models_exhausted');
}
function buildSmartFallback(message, emotion, lang, history) {
  const lower = message.toLowerCase().trim();
  const words = lower.split(/\s+/);

  // ── Greetings ──
  const greetings = ['hi','hello','hey','hii','helo','kaise ho','kaisa ho','kaisi ho','how are you','sup','wassup','namaste','namaskar'];
  if (greetings.some(g => lower === g || lower.startsWith(g))) {
    const g = {
      hinglish: 'Hey yaar! Main theek hoon, shukriya poochne ke liye 😊 Bata, tu kaisa hai? Aajkal kya chal raha hai life mein?',
      hindi:    'नमस्ते! मैं ठीक हूं, पूछने के लिए शुक्रिया 😊 बताओ, तुम कैसे हो? आजकल क्या चल रहा है?',
      marathi:  'नमस्कार! मी ठीक आहे, विचारल्याबद्दल धन्यवाद 😊 सांगा, तुम्ही कसे आहात? आजकाल काय चाललंय?',
      english:  "Hey! I'm doing well, thanks for asking 😊 More importantly — how are YOU doing? What's been going on in your life lately?",
    };
    return g[lang] || g.english;
  }

  // ── Exercise / fitness questions ──
  if (lower.includes('exercise') || lower.includes('workout') || lower.includes('vyayam') || lower.includes('fitness')) {
    const e = {
      hinglish: `Bilkul yaar! Yeh 5 exercises try kar:\n\n1. **Morning Walk** — 20-30 min, fresh air + mood boost\n2. **Deep Breathing** — 5 min, stress instantly kam hota hai\n3. **Stretching** — 10 min, body tension release\n4. **Jumping Jacks** — 2-3 min, energy level badhata hai\n5. **Yoga (Surya Namaskar)** — 10 min, mind + body dono ke liye best\n\nKaunsa try karna chahega? Aur yeh poochh raha hai matlab kuch stress feel ho raha hai kya?`,
      hindi:    `बिल्कुल! यह 5 व्यायाम करके देखो:\n\n1. **सुबह की सैर** — 20-30 मिनट, मूड अच्छा होता है\n2. **गहरी सांस** — 5 मिनट, तनाव कम होता है\n3. **स्ट्रेचिंग** — 10 मिनट, शरीर का तनाव दूर होता है\n4. **जंपिंग जैक्स** — 2-3 मिनट, ऊर्जा बढ़ती है\n5. **सूर्य नमस्कार** — 10 मिनट, मन और शरीर दोनों के लिए\n\nकौन सा करना चाहोगे?`,
      english:  `Sure! Here are 5 great exercises:\n\n1. **Morning Walk** — 20-30 min, natural mood booster\n2. **Deep Breathing** — 5 min, instantly reduces stress\n3. **Stretching** — 10 min, releases body tension\n4. **Jumping Jacks** — 2-3 min, quick energy boost\n5. **Yoga / Sun Salutation** — 10 min, best for mind + body\n\nWhich one sounds doable for you? And are you looking to exercise for physical health or to manage stress?`,
    };
    return e[lang] || e.english;
  }

  // ── Short yes/no replies in context ──
  const prevAi = [...history].reverse().find(m => m.role === 'assistant');
  if (words.length <= 3 && prevAi) {
    const yes = ['yes','haan','ha','yeah','yep','bilkul','zaroor','okay','ok','theek','sure','han'].some(w => lower.includes(w));
    const no  = ['no','nahi','nope','na','mat','nai','nope'].some(w => lower.includes(w));
    if (yes) {
      const r = { hinglish:'Okay yaar, chalo ek step at a time. Abhi is moment mein kya feel ho raha hai? Thoda aur bata.', hindi:'ठीक है, एक एक कदम चलते हैं। अभी इस वक्त क्या महसूस हो रहा है? थोड़ा और बताओ।', marathi:'ठीक आहे, एक एक पाऊल टाकूया. आत्ता कसे वाटतेय? सांगा.', english:"Okay, let's take this one step at a time. What feels heaviest right now? Just one thing." };
      return r[lang] || r.english;
    }
    if (no) {
      const r = { hinglish:'Koi baat nahi yaar, koi pressure nahi. Jab ready ho tab bata — main sun raha hoon.', hindi:'कोई बात नहीं, कोई दबाव नहीं। जब तैयार हो तब बताओ — मैं यहाँ हूं।', marathi:'काही हरकत नाही. तयार असाल तेव्हा सांगा — मी इथेच आहे.', english:"No worries at all. Whenever you're ready, I'm right here." };
      return r[lang] || r.english;
    }
  }

  // ── Emotion-based fallbacks ──
  const fb = {
    hinglish: {
      fear:    'Yaar, jo nervous feel ho raha hai — woh bilkul valid hai. Kuch important hai tere liye isliye dar lag raha hai. Exactly kya chal raha hai? Kya cheez sabse zyada scary lag rahi hai abhi?',
      sadness: 'Yaar, main sun raha hoon. Sad feel karna — sometimes words mein explain karna bhi tough hota hai. Tu akela nahi hai. Kya hua? Thoda aur share kar.',
      anger:   'Gussa aana makes sense — kuch galat hua hoga ya kisi ne hurt kiya. That feeling is valid. Kya hua exactly?',
      joy:     'Arre wah! Achhi baat hai yaar! Kya hua? Bata mujhe!',
      neutral: 'Main yahan hoon tere saath. Kuch bhi ho — bata. Kya chal raha hai life mein aajkal?',
    },
    hindi: {
      fear:    'जो डर और घबराहट तुम महसूस कर रहे हो — वो बिल्कुल असली है। मुझे बताओ, ठीक से क्या हो रहा है?',
      sadness: 'मैं सुन रहा हूं तुम्हें। उदास महसूस करना — कभी कभी शब्दों में बताना भी मुश्किल होता है। तुम अकेले नहीं हो। क्या हुआ?',
      anger:   'गुस्सा आना — मतलब कुछ गलत लगा या किसी ने hurt किया। वो feeling valid है। क्या हुआ?',
      joy:     'यह सुनकर अच्छा लगा! क्या हुआ अच्छा? बताओ!',
      neutral: 'मैं यहाँ हूं तुम्हारे साथ। कुछ भी हो — बताओ। आजकल life में क्या चल रहा है?',
    },
    marathi: {
      fear:    'जे भय वाटतेय ते खरे आहे. नक्की काय होतंय? कशाची सर्वात जास्त भीती वाटतेय?',
      sadness: 'मी ऐकतोय. दुःखी वाटणे — कधी कधी शब्दांत सांगणेही कठीण असते. तुम्ही एकटे नाही. काय झाले?',
      anger:   'राग येणे — म्हणजे काहीतरी चुकीचे झाले. ती भावना योग्य आहे. नक्की काय झाले?',
      joy:     'वा! हे ऐकून बरे वाटले! काय झाले? सांगा!',
      neutral: 'मी इथे आहे. काहीही असो — सांगा. आजकाल काय चाललंय?',
    },
    english: {
      fear:    "That nervousness is completely real — it usually means something important is at stake. What's going on? What feels most scary right now?",
      sadness: "I hear you. Feeling sad can be hard to put into words. You're not alone. What happened?",
      anger:   "Feeling angry makes sense — something felt wrong or unfair. That's valid. What happened?",
      joy:     "That's really good to hear! What happened? Tell me more!",
      neutral: "I'm here with you. Whatever's on your mind — I'm listening. What's been going on lately?",
    },
  };

  const langFb = fb[lang] || fb.english;
  return langFb[emotion] || langFb.neutral;
}

// ─── NLP: SENTIMENT ───────────────────────────────────────────────────────────
function analyzeSentiment(text) {
  const lower = text.toLowerCase();
  const pos = ['happy','good','great','amazing','love','excited','grateful','peaceful','calm','better','smile','joy','hopeful','proud','relieved','khush','accha','badiya','mast','theek','shukriya','umeed','sukoon','anand','acha'];
  const neg = ['sad','bad','terrible','awful','hate','angry','depressed','anxious','worried','scared','lonely','hopeless','stressed','tired','exhausted','hurt','pain','crying','worst','horrible','miserable','numb','empty','lost','broken','overwhelmed','helpless','worthless','trapped','udaas','bura','pareshan','dukhi','thak','dar','akela','dard','rona','takleef','tanha','nirash','haar','toota','chinta'];
  let p = 0, n = 0;
  pos.forEach(w => { if (lower.includes(w)) p++; });
  neg.forEach(w => { if (lower.includes(w)) n++; });
  const total = p + n || 1;
  const score = (p - n) / total;
  return { score: Math.round(score * 100) / 100, label: score > 0.2 ? 'positive' : score < -0.2 ? 'negative' : 'neutral', confidence: Math.round(Math.abs(score) * 100) / 100 };
}

// ─── NLP: EMOTION DETECTION ───────────────────────────────────────────────────
function detectEmotions(text) {
  const lower = text.toLowerCase();
  const map = {
    joy:      ['happy','glad','excited','wonderful','amazing','love','grateful','smile','laugh','khush','mast','anand','accha','badiya'],
    sadness:  ['sad','depressed','down','unhappy','crying','cry','tears','heartbroken','miss','empty','numb','udaas','dukhi','rona','dard','tanha','nirash','toota'],
    anger:    ['angry','furious','mad','irritated','frustrated','annoyed','hate','rage','gussa','krodh','naraaz'],
    fear:     ['scared','afraid','terrified','anxious','worried','panic','nervous','frightened','dar','chinta','ghabrahat','bhay'],
    surprise: ['surprised','shocked','unexpected','wow','unbelievable','achanak','arre'],
    disgust:  ['disgusted','sick','gross','terrible','awful','ghrina'],
    neutral:  ['okay','fine','alright','normal','theek','bas','chalta'],
  };
  const scores = { joy:0, sadness:0, anger:0, fear:0, surprise:0, disgust:0, neutral:0 };
  let total = 0;
  for (const [emotion, keywords] of Object.entries(map)) {
    for (const kw of keywords) { if (lower.includes(kw)) { scores[emotion]++; total++; } }
  }
  if (total > 0) { for (const k of Object.keys(scores)) scores[k] = Math.round((scores[k] / total) * 100) / 100; }
  else scores.neutral = 1.0;
  const dominant = Object.entries(scores).sort((a, b) => b[1] - a[1])[0][0];
  return { emotions: scores, dominantEmotion: dominant };
}

// ─── BACKGROUND SESSION ANALYSIS ─────────────────────────────────────────────
const analyzeSession = async (userId, sessionId) => {
  try {
    const history = await ChatMessage.find({ userId, sessionId }).sort({ createdAt: 1 });
    if (history.length < 4) return null;
    const historyText = history.map(m => `${m.role === 'user' ? 'User' : 'MindGuard'}: ${m.content}`).join('\n');
    const prompt = ANALYSIS_PROMPT.replace('{{history}}', historyText);
    const model = genAI.getGenerativeModel({ model: ANALYZE_MODEL });
    const result = await model.generateContent(prompt);
    const raw = result.response.text();
    const match = raw.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim().match(/\{[\s\S]*\}/);
    if (!match) return null;
    const analysis = JSON.parse(match[0]);
    await ChatSession.findOneAndUpdate({ userId, sessionId }, { ...analysis, isAnalyzed: true, lastMessageAt: new Date() }, { upsert: true, returnDocument: 'after' });
    return analysis;
  } catch (err) {
    logger.error('Session analysis error: ' + err.message);
    return null;
  }
};

// ─── SEND MESSAGE ─────────────────────────────────────────────────────────────
const sendMessage = async (req, res) => {
  const startTime = Date.now();
  try {
    const { message, sessionId, metadata } = req.body || {};
    const userId = req.user._id;

    if (!message || !message.trim()) return res.status(400).json({ success: false, message: 'Message cannot be empty' });

    // Prompt injection protection (Section 21 of security PDF)
    if (detectPromptInjection(message)) {
      // Log injection attempt for security monitoring
      const AuditLog = require('../models/AuditLog');
      AuditLog.create({
        userId: req.user._id,
        action: 'prompt_injection_attempt',
        resource: 'chat',
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        metadata: { messagePreview: message.slice(0, 100) },
      }).catch(() => {});
      const logger = require('../utils/logger');
      logger.warn(`PROMPT_INJECTION userId=${req.user._id} ip=${req.ip} msg="${message.slice(0, 80)}"`);

      return res.json({
        success: true,
        data: {
          userMessage: { id: `blocked_${Date.now()}`, content: message.trim(), role: 'user', timestamp: new Date() },
          aiResponse: {
            id: `safe_${Date.now()}`, role: 'assistant', timestamp: new Date(),
            content: "I'm here to support your mental wellness journey. I can't help with that, but I'm always here to listen if you want to talk about how you're feeling. 💙",
          },
          analysis: { sentiment: { score: 0, label: 'neutral' }, emotions: {}, dominantEmotion: 'neutral', crisis: { requiresIntervention: false } },
          sessionId: req.body.sessionId || `session_${req.user._id}_${Date.now()}`,
        },
      });
    }

    // ── Subscription / feature gating — Redis-backed (performance-blueprint §4.5) ──
    // Redis INCR is sub-millisecond vs MongoDB round-trip on every message.
    // Key: sub:{userId}, TTL: seconds until midnight IST.
    // Only writes back to MongoDB when the counter hits the limit or plan changes.
    try {
      const Subscription = require('../models/Subscription');
      let sub = await Subscription.findOne({ userId }).lean();
      if (!sub) sub = await Subscription.create({ userId, plan: 'free', status: 'active' });

      if (sub.plan === 'free') {
        const rKey = subKey(userId.toString());
        // Atomic increment — returns new count
        const count = await redis.incr(rKey);
        if (count === 1) {
          // First message of the day — set TTL to midnight IST
          await redis.expire(rKey, secondsUntilMidnightIST());
        }
        if (count > 20) {
          // Undo the increment — user is over limit, don't count this attempt
          await redis.decr(rKey).catch(() => {});
          return res.status(429).json({
            success: false,
            message: 'Daily AI chat limit reached (20/day on Free plan). Upgrade to Plus for unlimited chats.',
            upgradeRequired: true,
            plan: 'free',
          });
        }
        // Sync to MongoDB lazily — only when count hits limit boundary
        if (count === 20) {
          Subscription.findOneAndUpdate({ userId }, { aiChatsUsed: 20 }).catch(() => {});
        }
      }
    } catch { /* non-blocking — don't fail chat if subscription check errors */ }

    const trimmed = message.trim();
    const isVentMode    = trimmed.startsWith('[VENT_MODE]');
    const isStudentMode = trimmed.startsWith('[STUDENT_MODE]');
    const actualMessage = isVentMode    ? trimmed.replace('[VENT_MODE]', '').trim()
                        : isStudentMode ? trimmed.replace('[STUDENT_MODE]', '').trim()
                        : trimmed;
    const currentSessionId = sessionId || `session_${userId}_${Date.now()}`;
    const lang = detectLanguage(actualMessage);
    const sentiment = analyzeSentiment(actualMessage);
    const emotionResult = detectEmotions(actualMessage);
    const crisisResult = detectCrisis(actualMessage);

    // v2 arch: consent gates — respect user privacy settings
    const userSettings = req.user.settings || {};
    const aiAnalysisEnabled = userSettings.aiAnalysisEnabled !== false;
    const transcriptEnabled = userSettings.transcriptEnabled !== false;

    const userMessage = await ChatMessage.create({
      userId, sessionId: currentSessionId, role: 'user',
      // If transcript disabled, store placeholder instead of actual content
      content: transcriptEnabled ? actualMessage : '[transcript disabled by user]',
      sentiment: aiAnalysisEnabled ? sentiment : { score: 0, label: 'neutral' },
      emotions: aiAnalysisEnabled ? emotionResult.emotions : {},
      dominantEmotion: aiAnalysisEnabled ? emotionResult.dominantEmotion : 'neutral',
      crisisFlag: crisisResult.requiresIntervention, crisisLevel: crisisResult.level,
      metadata: { ...metadata, device: req.headers['user-agent'], ventMode: isVentMode, studentMode: isStudentMode },
    });

    // ── Chat history — Redis cache (performance-blueprint §4.4) ──────────────
    // Key: chat:history:{userId}:{sessionId}, TTL 2h.
    // On cache hit: append new message and trim to 20. On miss: load from MongoDB.
    let chatHistory = [];
    const hKey = historyKey(userId.toString(), currentSessionId);
    try {
      const cached = await redis.get(hKey);
      if (cached) {
        chatHistory = JSON.parse(cached);
        // Append the new user message to the cached list
        chatHistory.push({ role: 'user', content: transcriptEnabled ? actualMessage : '[transcript disabled by user]' });
        if (chatHistory.length > 20) chatHistory = chatHistory.slice(-20);
        await redis.set(hKey, JSON.stringify(chatHistory), 'EX', 7200);
      } else {
        // Cache miss — load from MongoDB and warm the cache
        const dbHistory = await ChatMessage
          .find({ userId, sessionId: currentSessionId })
          .sort('createdAt')
          .limit(30)
          .select('role content')
          .lean();
        chatHistory = dbHistory;
        const toCache = dbHistory.slice(-20).map(m => ({ role: m.role, content: m.content }));
        await redis.set(hKey, JSON.stringify(toCache), 'EX', 7200);
      }
    } catch {
      // Redis unavailable — fall back to MongoDB
      chatHistory = await ChatMessage.find({ userId, sessionId: currentSessionId }).sort('createdAt').limit(30).lean();
    }

    let aiResponseText = '';
    let confidenceScore = 0.85;
    const aiStart = Date.now();

    if (crisisResult.level === 'critical') {
      const cr = {
        hindi:    'यार, मैं सुन रहा हूं — जो तुमने share किया वो बहुत important है। तुम अकेले नहीं हो।\n\nअभी please किसी से बात करो:\n📞 **iCall: 9152987821**\n📞 **Vandrevala Foundation: 1860-2662-345** (24/7)\n📞 **Emergency: 112**\n\nमैं यहाँ हूं। बताओ — अभी कैसा feel हो रहा है?',
        hinglish: 'Yaar, main sun raha hoon — jo tune share kiya woh bahut important hai. Tu akela nahi hai.\n\nAbhi please kisi se baat kar:\n📞 **iCall: 9152987821**\n📞 **Vandrevala Foundation: 1860-2662-345** (24/7)\n📞 **Emergency: 112**\n\nMain yahan hoon. Bata — abhi kaisa feel ho raha hai?',
        marathi:  'मी ऐकतोय — तुम्ही जे सांगितले ते खूप महत्त्वाचे आहे. तुम्ही एकटे नाही.\n\n📞 **iCall: 9152987821**\n📞 **Vandrevala: 1860-2662-345** (24/7)\n📞 **Emergency: 112**',
        tamil:    'நான் உங்களுக்காக இங்கே இருக்கிறேன். நீங்கள் தனியாக இல்லை.\n\n📞 **iCall: 9152987821**\n📞 **Vandrevala: 1860-2662-345** (24/7)\n📞 **Emergency: 112**',
        telugu:   'నేను మీ కోసం ఇక్కడ ఉన్నాను. మీరు ఒంటరిగా లేరు.\n\n📞 **iCall: 9152987821**\n📞 **Vandrevala: 1860-2662-345** (24/7)\n📞 **Emergency: 112**',
        bengali:  'আমি আপনার কথা শুনছি। আপনি একা নন।\n\n📞 **iCall: 9152987821**\n📞 **Vandrevala: 1860-2662-345** (24/7)\n📞 **Emergency: 112**',
        english:  "I hear you — what you've shared matters deeply. You are not alone.\n\n📞 **iCall: 9152987821**\n📞 **Vandrevala Foundation: 1860-2662-345** (24/7)\n📞 **Emergency: 112**\n\nI'm right here. How are you feeling right now?",
      };
      aiResponseText = cr[lang] || cr.english;
      confidenceScore = 1.0;
    } else {
      try {
        // Build clean alternating history for Gemini
        const rawHistory = chatHistory.slice(0, -1).slice(-20);
        const cleanHistory = [];
        let lastRole = null;
        for (const msg of rawHistory) {
          const role = msg.role === 'assistant' ? 'model' : 'user';
          if (role !== lastRole) { cleanHistory.push({ role, parts: [{ text: msg.content }] }); lastRole = role; }
        }

        const systemPrompt = isVentMode    ? buildVentSystemPrompt(lang)
                           : isStudentMode ? buildStudentSystemPrompt(lang)
                           : buildSystemPrompt(lang);
        aiResponseText = await callGemini(systemPrompt, cleanHistory, actualMessage);
        confidenceScore = aiResponseText.length > 80 ? 0.93 : 0.78;
      } catch (apiErr) {
        // Only log unexpected errors — quota exhaustion is expected
        if (!apiErr.message.includes('all_models_exhausted')) {
          logger.warn('Gemini API: ' + apiErr.message);
        }
        aiResponseText = buildSmartFallback(actualMessage, emotionResult.dominantEmotion, lang, chatHistory);
        confidenceScore = 0.5;
      }
    }

    const aiProcessingTime = Date.now() - aiStart;
    const aiMessage = await ChatMessage.create({
      userId, sessionId: currentSessionId, role: 'assistant', content: aiResponseText,
      performance: { processingTime: aiProcessingTime, confidenceScore, latency: Date.now() - startTime },
    });

    // Append AI reply to Redis history cache
    try {
      const cached = await redis.get(hKey);
      if (cached) {
        const arr = JSON.parse(cached);
        arr.push({ role: 'assistant', content: aiResponseText });
        if (arr.length > 20) arr.splice(0, arr.length - 20);
        await redis.set(hKey, JSON.stringify(arr), 'EX', 7200);
      }
    } catch { /* non-fatal */ }

    await ChatSession.findOneAndUpdate({ userId, sessionId: currentSessionId }, { lastMessageAt: new Date() }, { upsert: true });

    if (chatHistory.length > 0 && chatHistory.length % 4 === 0 && aiAnalysisEnabled) {
      analyzeSession(userId, currentSessionId).catch(() => {});
    }

    if (crisisResult.requiresIntervention) {
      await User.findByIdAndUpdate(userId, { currentRiskLevel: crisisResult.level === 'critical' ? 'critical' : 'high' });

      // v2 arch: trustedContactEnabled gate — only notify emergency contact if user consented
      if (crisisResult.level === 'critical' && req.user.settings?.trustedContactEnabled && req.user.emergencyContact?.phone) {
        // Fire-and-forget: send WhatsApp/SMS to emergency contact
        const { sendSessionReminderWA } = require('../controllers/whatsappController');
        sendSessionReminderWA(req.user.emergencyContact.phone, {
          patientName: req.user.displayName,
          doctorName: 'MindGuard AI',
          time: new Date().toLocaleTimeString('en-IN'),
          sessionLink: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/chat`,
        }).catch(() => {});
      }
    }

    let newBadge = null;
    const chatCount = await ChatMessage.countDocuments({ userId, role: 'user' });
    if (chatCount === 1 && !req.user.badges.includes('open_heart')) {
      await User.findByIdAndUpdate(userId, { $push: { badges: 'open_heart' } });
      newBadge = 'open_heart';
    }

    await User.findByIdAndUpdate(userId, { lastActiveAt: new Date(), isOnline: true });

    return res.json({
      success: true,
      data: {
        userMessage: { id: userMessage._id, content: actualMessage, role: 'user', timestamp: userMessage.createdAt },
        aiResponse:  { id: aiMessage._id, content: aiResponseText, role: 'assistant', timestamp: aiMessage.createdAt },
        analysis: { sentiment, emotions: emotionResult.emotions, dominantEmotion: emotionResult.dominantEmotion, crisis: crisisResult },
        performance: { totalTime: Date.now() - startTime, aiTime: aiProcessingTime },
        sessionId: currentSessionId, newBadge,
      },
    });
  } catch (err) {
    logger.error('CHAT SEND ERROR: ' + err.message);
    // Return a structured fallback so the frontend can display a graceful error bubble
    // instead of crashing on an unexpected 500 shape.
    const fallbackText = "Sorry, kuch technical issue aa gaya. Ek second ruk — phir try karo. 💙";
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
      data: {
        userMessage: { id: `err_u_${Date.now()}`, content: req.body?.message || '', role: 'user', timestamp: new Date() },
        aiResponse:  { id: `err_a_${Date.now()}`, content: fallbackText, role: 'assistant', timestamp: new Date() },
        analysis: { sentiment: { score: 0, label: 'neutral' }, emotions: {}, dominantEmotion: 'neutral', crisis: { requiresIntervention: false } },
        sessionId: req.body?.sessionId || `session_${req.user?._id}_${Date.now()}`,
      },
    });
  }
};

// ─── OTHER ROUTES ─────────────────────────────────────────────────────────────
const getRecentAnalysis = async (req, res) => {
  try {
    const s = await ChatSession.findOne({ userId: req.user._id }).sort({ lastMessageAt: -1 });
    res.json({ success: true, data: s });
  } catch { res.status(500).json({ success: false, message: 'Unable to fetch analysis.' }); }
};

const getChatHistory = async (req, res) => {
  try {
    const messages = await ChatMessage
      .find({ userId: req.user._id, sessionId: req.params.sessionId })
      .sort('createdAt')
      .select('role content createdAt dominantEmotion crisisFlag')
      .lean();
    res.json({ success: true, data: { messages, sessionId: req.params.sessionId } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const getChatSessions = async (req, res) => {
  try {
    const sessions = await ChatMessage.aggregate([
      { $match: { userId: req.user._id } },
      { $sort: { createdAt: 1 } },
      {
        $group: {
          _id: '$sessionId',
          lastMessage: { $last: '$content' },
          messageCount: { $sum: 1 },
          createdAt: { $first: '$createdAt' },
          updatedAt: { $last: '$createdAt' },
        },
      },
      { $sort: { updatedAt: -1 } },
      { $limit: 20 },
      // Normalize: expose sessionId as both _id and sessionId for frontend compatibility
      { $addFields: { sessionId: '$_id' } },
    ]);
    res.json({ success: true, data: { sessions } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const clearChatHistory = async (req, res) => {
  try {
    await ChatMessage.deleteMany({ userId: req.user._id });
    res.json({ success: true, message: 'Chat history cleared.' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// ─── GET /api/chat/search?q= ──────────────────────────────────────────────────
const searchChatHistory = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || q.trim().length < 2) return res.status(400).json({ success: false, message: 'Query must be at least 2 characters' });

    const messages = await ChatMessage.find({
      userId: req.user._id,
      role: 'user',
      content: { $regex: q.trim(), $options: 'i' },
    }).sort('-createdAt').limit(20).select('content sessionId createdAt');

    return res.json({ success: true, data: { messages, query: q, count: messages.length } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── SEND MESSAGE — SSE STREAMING (performance-blueprint §4.3) ───────────────
// GET /api/chat/stream?message=...&sessionId=...
// Streams AI response token-by-token via Server-Sent Events.
// Crisis responses and smart fallbacks are sent as a single 'done' event (already instant).
// The frontend appends tokens to the current bubble as they arrive.
const sendMessageStream = async (req, res) => {
  const startTime = Date.now();
  // SSE headers — must be set before any write
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no'); // disable Nginx buffering
  res.flushHeaders();

  // SSE helper — writes named event + data + blank line
  // Frontend reads event name from the line before data:
  const sendEvent = (event, data) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    // Flush immediately so Nginx/proxies don't buffer
    if (typeof res.flush === 'function') res.flush();
  };

  try {
  const userId = req.user._id;
  const { message, sessionId, metadata } = req.query;

  if (!message || !message.trim()) {
    sendEvent('error', { message: 'Message cannot be empty' });
    return res.end();
  }

  // Prompt injection check
  if (detectPromptInjection(message)) {
    const AuditLog = require('../models/AuditLog');
    AuditLog.create({ userId, action: 'prompt_injection_attempt', resource: 'chat', ipAddress: req.ip, userAgent: req.headers['user-agent'], metadata: { messagePreview: message.slice(0, 100) } }).catch(() => {});
    sendEvent('done', {
      aiResponse: { content: "I'm here to support your mental wellness journey. I can't help with that, but I'm always here to listen if you want to talk about how you're feeling. 💙" },
      analysis: { crisis: { requiresIntervention: false } },
      sessionId: sessionId || `session_${userId}_${Date.now()}`,
    });
    return res.end();
  }

  // Subscription check — Redis-backed
  try {
    const Subscription = require('../models/Subscription');
    let sub = await Subscription.findOne({ userId }).lean();
    if (!sub) sub = await Subscription.create({ userId, plan: 'free', status: 'active' });
    if (sub.plan === 'free') {
      const rKey = subKey(userId.toString());
      const count = await redis.incr(rKey);
      if (count === 1) await redis.expire(rKey, secondsUntilMidnightIST());
      if (count > 20) {
        sendEvent('limit', { upgradeRequired: true, plan: 'free' });
        return res.end();
      }
      if (count === 20) Subscription.findOneAndUpdate({ userId }, { aiChatsUsed: 20 }).catch(() => {});
    }
  } catch { /* non-blocking */ }

  const trimmed = message.trim();
  const isVentMode    = trimmed.startsWith('[VENT_MODE]');
  const isStudentMode = trimmed.startsWith('[STUDENT_MODE]');
  const actualMessage = isVentMode    ? trimmed.replace('[VENT_MODE]', '').trim()
                      : isStudentMode ? trimmed.replace('[STUDENT_MODE]', '').trim()
                      : trimmed;
  const currentSessionId = sessionId || `session_${userId}_${Date.now()}`;
  const lang = detectLanguage(actualMessage);
  const sentiment = analyzeSentiment(actualMessage);
  const emotionResult = detectEmotions(actualMessage);
  const crisisResult = detectCrisis(actualMessage);

  const userSettings = req.user.settings || {};
  const aiAnalysisEnabled = userSettings.aiAnalysisEnabled !== false;
  const transcriptEnabled = userSettings.transcriptEnabled !== false;

  // Persist user message
  const userMessage = await ChatMessage.create({
    userId, sessionId: currentSessionId, role: 'user',
    content: transcriptEnabled ? actualMessage : '[transcript disabled by user]',
    sentiment: aiAnalysisEnabled ? sentiment : { score: 0, label: 'neutral' },
    emotions: aiAnalysisEnabled ? emotionResult.emotions : {},
    dominantEmotion: aiAnalysisEnabled ? emotionResult.dominantEmotion : 'neutral',
    crisisFlag: crisisResult.requiresIntervention, crisisLevel: crisisResult.level,
    metadata: { device: req.headers['user-agent'], ventMode: isVentMode, studentMode: isStudentMode },
  });

  // Emit user message ack immediately so frontend can render it
  sendEvent('user_message', {
    id: userMessage._id,
    content: actualMessage,
    sessionId: currentSessionId,
    analysis: { sentiment, dominantEmotion: emotionResult.dominantEmotion, crisis: crisisResult },
  });

  // Load history from Redis cache
  let chatHistory = [];
  const hKey = historyKey(userId.toString(), currentSessionId);
  try {
    const cached = await redis.get(hKey);
    if (cached) {
      chatHistory = JSON.parse(cached);
      chatHistory.push({ role: 'user', content: transcriptEnabled ? actualMessage : '[transcript disabled by user]' });
      if (chatHistory.length > 20) chatHistory = chatHistory.slice(-20);
      await redis.set(hKey, JSON.stringify(chatHistory), 'EX', 7200);
    } else {
      const dbHistory = await ChatMessage.find({ userId, sessionId: currentSessionId }).sort('createdAt').limit(30).select('role content').lean();
      chatHistory = dbHistory;
      const toCache = dbHistory.slice(-20).map(m => ({ role: m.role, content: m.content }));
      await redis.set(hKey, JSON.stringify(toCache), 'EX', 7200);
    }
  } catch {
    chatHistory = await ChatMessage.find({ userId, sessionId: currentSessionId }).sort('createdAt').limit(30).lean();
  }

  let aiResponseText = '';
  const aiStart = Date.now();

  if (crisisResult.level === 'critical') {
    // Crisis responses are instant — no streaming needed
    const cr = {
      hindi:    'यार, मैं सुन रहा हूं — जो तुमने share किया वो बहुत important है। तुम अकेले नहीं हो।\n\nअभी please किसी से बात करो:\n📞 **iCall: 9152987821**\n📞 **Vandrevala Foundation: 1860-2662-345** (24/7)\n📞 **Emergency: 112**\n\nमैं यहाँ हूं। बताओ — अभी कैसा feel हो रहा है?',
      hinglish: 'Yaar, main sun raha hoon — jo tune share kiya woh bahut important hai. Tu akela nahi hai.\n\nAbhi please kisi se baat kar:\n📞 **iCall: 9152987821**\n📞 **Vandrevala Foundation: 1860-2662-345** (24/7)\n📞 **Emergency: 112**\n\nMain yahan hoon. Bata — abhi kaisa feel ho raha hai?',
      marathi:  'मी ऐकतोय — तुम्ही जे सांगितले ते खूप महत्त्वाचे आहे. तुम्ही एकटे नाही.\n\n📞 **iCall: 9152987821**\n📞 **Vandrevala: 1860-2662-345** (24/7)\n📞 **Emergency: 112**',
      english:  "I hear you — what you've shared matters deeply. You are not alone.\n\n📞 **iCall: 9152987821**\n📞 **Vandrevala Foundation: 1860-2662-345** (24/7)\n📞 **Emergency: 112**\n\nI'm right here. How are you feeling right now?",
    };
    aiResponseText = cr[lang] || cr.english;
  } else {
    try {
      const rawHistory = chatHistory.slice(0, -1).slice(-20);
      const cleanHistory = [];
      let lastRole = null;
      for (const msg of rawHistory) {
        const role = msg.role === 'assistant' ? 'model' : 'user';
        if (role !== lastRole) { cleanHistory.push({ role, parts: [{ text: msg.content }] }); lastRole = role; }
      }
      const systemPrompt = isVentMode    ? buildVentSystemPrompt(lang)
                         : isStudentMode ? buildStudentSystemPrompt(lang)
                         : buildSystemPrompt(lang);

      // Stream tokens to client
      aiResponseText = await callGeminiStream(systemPrompt, cleanHistory, actualMessage, (token) => {
        sendEvent('token', { token });
      });
    } catch (apiErr) {
      if (!apiErr.message.includes('all_models_exhausted')) logger.warn('Gemini stream: ' + apiErr.message);
      aiResponseText = buildSmartFallback(actualMessage, emotionResult.dominantEmotion, lang, chatHistory);
    }
  }

  const aiProcessingTime = Date.now() - aiStart;
  const aiMessage = await ChatMessage.create({
    userId, sessionId: currentSessionId, role: 'assistant', content: aiResponseText,
    performance: { processingTime: aiProcessingTime, confidenceScore: 0.9, latency: Date.now() - startTime },
  });

  // Update Redis cache with AI reply
  try {
    const cached = await redis.get(hKey);
    if (cached) {
      const arr = JSON.parse(cached);
      arr.push({ role: 'assistant', content: aiResponseText });
      if (arr.length > 20) arr.splice(0, arr.length - 20);
      await redis.set(hKey, JSON.stringify(arr), 'EX', 7200);
    }
  } catch { /* non-fatal */ }

  // Background: session analysis + session update + badge + user activity
  setImmediate(async () => {
    try {
      await ChatSession.findOneAndUpdate({ userId, sessionId: currentSessionId }, { lastMessageAt: new Date() }, { upsert: true });
      if (crisisResult.requiresIntervention) {
        await User.findByIdAndUpdate(userId, { currentRiskLevel: crisisResult.level === 'critical' ? 'critical' : 'high' });
      }
      const chatCount = await ChatMessage.countDocuments({ userId, role: 'user' });
      if (chatCount === 1) {
        const u = await User.findById(userId).select('badges').lean();
        if (u && !u.badges.includes('open_heart')) {
          await User.findByIdAndUpdate(userId, { $push: { badges: 'open_heart' } });
        }
      }
      await User.findByIdAndUpdate(userId, { lastActiveAt: new Date(), isOnline: true });
      if (chatHistory.length > 0 && chatHistory.length % 4 === 0) {
        analyzeSession(userId, currentSessionId).catch(() => {});
      }
    } catch { /* non-fatal background work */ }
  });

  // Final done event — carries full AI message metadata
  sendEvent('done', {
    aiResponse: { id: aiMessage._id, content: aiResponseText, role: 'assistant', timestamp: aiMessage.createdAt },
    analysis: { sentiment, emotions: emotionResult.emotions, dominantEmotion: emotionResult.dominantEmotion, crisis: crisisResult },
    sessionId: currentSessionId,
    performance: { totalTime: Date.now() - startTime, aiTime: aiProcessingTime },
  });

  } catch (err) {
    logger.error('SSE STREAM ERROR: ' + err.message);
    try {
      res.write(`event: error\ndata: ${JSON.stringify({ message: 'Internal error' })}\n\n`);
    } catch { /* response may already be closed */ }
  }

  res.end();
};

// ─── GET /api/chat/session/:sessionId/summary ────────────────────────────────
// Generates an AI-powered session summary for a completed chat session
const getSessionSummary = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const userId = req.user._id;

    // Check if session exists and belongs to user
    const session = await ChatSession.findOne({ userId, sessionId });
    if (!session) {
      return res.status(404).json({ success: false, message: 'Session not found' });
    }

    // Check if summary already exists
    if (session.detailedSummary) {
      return res.json({
        success: true,
        data: {
          summary: session.detailedSummary,
          generatedAt: session.summaryGeneratedAt,
          cached: true
        }
      });
    }

    // Get all messages from the session
    const messages = await ChatMessage.find({ userId, sessionId })
      .sort('createdAt')
      .select('role content createdAt dominantEmotion crisisFlag')
      .lean();

    if (messages.length < 4) {
      return res.status(400).json({ 
        success: false, 
        message: 'Session too short for summary generation (minimum 4 messages required)' 
      });
    }

    // Generate summary using AI
    const summary = await generateSessionSummary(messages, userId);
    
    // Save summary to session
    await ChatSession.findOneAndUpdate(
      { userId, sessionId },
      { 
        detailedSummary: summary,
        summaryGeneratedAt: new Date(),
        isAnalyzed: true
      }
    );

    return res.json({
      success: true,
      data: {
        summary,
        generatedAt: new Date(),
        cached: false
      }
    });

  } catch (error) {
    logger.error('SESSION SUMMARY ERROR:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to generate session summary'
    });
  }
};

// ─── GENERATE SESSION SUMMARY ─────────────────────────────────────────────────
async function generateSessionSummary(messages, userId) {
  try {
    // Build conversation text
    const conversationText = messages
      .map(m => `${m.role === 'user' ? 'User' : 'MindGuard'}: ${m.content}`)
      .join('\n');

    // Get user context for personalization
    const user = await User.findById(userId).select('displayName wellnessScore currentRiskLevel').lean();
    
    const summaryPrompt = `Generate a compassionate session summary for this mental health conversation. Return ONLY valid JSON:

{
  "sessionOverview": "2-3 sentence overview of what was discussed",
  "keyTopics": ["topic1", "topic2", "topic3"],
  "emotionalJourney": "How the user's emotions evolved during the session",
  "insights": ["insight1", "insight2", "insight3"],
  "actionItems": ["action1", "action2"],
  "moodShift": {
    "start": "initial emotional state",
    "end": "final emotional state",
    "improvement": true/false
  },
  "supportProvided": "Type of support given (listening, guidance, crisis intervention, etc.)",
  "nextSteps": "Recommended next steps for continued wellness",
  "riskLevel": "low|moderate|high|critical",
  "followUpNeeded": true/false
}

Guidelines:
- Be warm, empathetic, and professional
- Focus on user's strengths and progress
- Identify patterns and insights
- Suggest concrete next steps
- Maintain confidentiality and respect

User context: ${user?.displayName || 'User'}, Wellness Score: ${user?.wellnessScore || 'Unknown'}, Risk Level: ${user?.currentRiskLevel || 'Unknown'}

Conversation:
${conversationText}`;

    const model = genAI.getGenerativeModel({ model: ANALYZE_MODEL });
    const result = await model.generateContent(summaryPrompt);
    const responseText = result.response.text();

    // Extract JSON from response
    const jsonMatch = responseText.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim().match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const summary = JSON.parse(jsonMatch[0]);
      
      // Add metadata
      summary.generatedAt = new Date().toISOString();
      summary.messageCount = messages.length;
      summary.sessionDuration = messages.length > 1 ? 
        Math.round((new Date(messages[messages.length - 1].createdAt) - new Date(messages[0].createdAt)) / (1000 * 60)) : 0;
      
      return summary;
    }

    throw new Error('Invalid AI response format');

  } catch (error) {
    logger.error('Summary generation error:', error.message);
    
    // Fallback summary
    return {
      sessionOverview: "You had a meaningful conversation with MindGuard AI about your mental wellness.",
      keyTopics: ["mental wellness", "emotional support"],
      emotionalJourney: "You shared your thoughts and feelings in a safe, supportive environment.",
      insights: ["Taking time to talk about your feelings is a positive step", "You're not alone in your journey"],
      actionItems: ["Continue regular check-ins", "Practice self-care"],
      moodShift: {
        start: "seeking support",
        end: "feeling heard",
        improvement: true
      },
      supportProvided: "Active listening and emotional support",
      nextSteps: "Consider continuing regular conversations or exploring additional resources if needed",
      riskLevel: "low",
      followUpNeeded: false,
      generatedAt: new Date().toISOString(),
      messageCount: messages.length,
      sessionDuration: 0,
      fallback: true
    };
  }
}

module.exports = { 
  sendMessage, 
  sendMessageStream, 
  getChatHistory, 
  getChatSessions, 
  clearChatHistory, 
  getRecentAnalysis, 
  searchChatHistory,
  getSessionSummary
};

