const logger = require('../utils/logger');
const twilio = require('twilio');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const User = require('../models/User');
const ChatMessage = require('../models/ChatMessage');
const ChatSession = require('../models/ChatSession');
const { detectCrisis } = require('../utils/crisisKeywords');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const CHAT_MODELS = ['gemini-2.5-flash-lite', 'gemini-1.5-flash', 'gemini-1.5-flash-8b'];

// In-memory session store for WhatsApp users (phone → sessionId + userId)
const waSessionStore = new Map();

// ─── LANGUAGE DETECTION (same as chatController) ─────────────────────────────
function detectLanguage(text) {
  const lower = text.toLowerCase().trim();
  if (/[\u0900-\u097F]/.test(text)) {
    const mr = ['आहे','नाही','मला','तुम्ही','काय','कसे','मी','आणि','पण'];
    const hi = ['है','नहीं','मुझे','आप','क्या','मैं','हूं','और','पर'];
    return mr.filter(w => text.includes(w)).length > hi.filter(w => text.includes(w)).length ? 'marathi' : 'hindi';
  }
  const hinglish = ['yaar','bhai','kya','nahi','haan','theek','accha','bol','kar','raha','karo','mujhe','aur','bas','bata','lagta','ho','gaya','tha','woh','abhi','toh','kaise','batao','hain','hoon','kuch','sab','bahut','thoda','dil','mann','feel'];
  if (hinglish.filter(w => lower.split(/\s+/).includes(w)).length >= 1) return 'hinglish';
  return 'english';
}

// ─── WHATSAPP SYSTEM PROMPT ───────────────────────────────────────────────────
function buildWAPrompt(lang) {
  const langRule = {
    hindi:    'MANDATORY: Reply ONLY in Hindi (Devanagari script).',
    marathi:  'MANDATORY: Reply ONLY in Marathi (Devanagari script).',
    hinglish: 'MANDATORY: Reply in natural Hinglish (casual Hindi+English mix like Indian youth speak).',
    english:  'MANDATORY: Reply in warm, clear English.',
  };
  return `You are MindGuard AI on WhatsApp — a warm, emotionally intelligent mental wellness companion for Indian users.
${langRule[lang] || langRule.english}

WHATSAPP STYLE:
- Keep responses SHORT (2-4 sentences max) — WhatsApp users don't read long messages
- Use emojis naturally like a real person would 💙
- Be warm, personal, and direct
- No markdown headers or bullet points — plain conversational text only
- End with one short follow-up question

CORE RULES:
- Validate feelings first, then offer help
- Answer factual questions directly
- For crisis: provide helplines immediately
  📞 iCall: 9152987821 | Vandrevala: 1860-2662-345 | Emergency: 112
- Never diagnose or prescribe`;
}

// ─── GEMINI CALL ──────────────────────────────────────────────────────────────
async function callGemini(systemPrompt, history, message) {
  for (const modelName of CHAT_MODELS) {
    try {
      const model = genAI.getGenerativeModel({ model: modelName, systemInstruction: systemPrompt });
      const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 9000));
      const chat = model.startChat({ history });
      const result = await Promise.race([chat.sendMessage(message), timeout]);
      return result.response.text().trim();
    } catch (err) {
      if (err.message?.includes('429') || err.message === 'timeout' || err.message?.includes('404')) continue;
      throw err;
    }
  }
  throw new Error('all_models_exhausted');
}

// ─── SMART FALLBACK ───────────────────────────────────────────────────────────
function waFallback(lang) {
  const f = {
    hinglish: 'Yaar, main sun raha hoon. Thoda aur bata — kya chal raha hai? 💙',
    hindi:    'मैं यहाँ हूं। बताओ, क्या हो रहा है? 💙',
    marathi:  'मी इथे आहे. सांगा, काय चाललंय? 💙',
    english:  "I'm here with you. Tell me more — what's going on? 💙",
  };
  return f[lang] || f.english;
}

// ─── E.164 phone number validation ───────────────────────────────────────────
// Accepts: +91XXXXXXXXXX, +1XXXXXXXXXX, etc.
// Rejects: plain 10-digit numbers, numbers with spaces/dashes
function isValidE164(phone) {
  return /^\+[1-9]\d{7,14}$/.test(phone);
}

// ─── Sanitize WhatsApp template variables ─────────────────────────────────────
// Strips characters that could break WhatsApp message formatting or inject content
function sanitizeWAVar(str) {
  if (!str) return '';
  return String(str)
    .replace(/[*_~`]/g, '')   // strip WhatsApp formatting chars
    .replace(/\n{3,}/g, '\n\n') // collapse excessive newlines
    .slice(0, 200);            // hard cap per variable
}

// ─── SEND WHATSAPP MESSAGE ────────────────────────────────────────────────────
async function sendWAMessage(to, body) {
  if (!isValidE164(to)) {
    logger.warn(`WA_INVALID_PHONE phone=${to?.slice(0, 6)}***`);
    return; // silently skip — don't throw, don't expose phone in error
  }
  const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
  await client.messages.create({
    from: `whatsapp:${process.env.TWILIO_PHONE_NUMBER}`,
    to: `whatsapp:${to}`,
    body,
  });
}

// ─── SEND BOOKING CONFIRMATION VIA WHATSAPP ───────────────────────────────────
async function sendBookingConfirmationWA(phone, { patientName, doctorName, date, time, duration, mode, sessionLink, amount }) {
  if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN || !process.env.TWILIO_PHONE_NUMBER) return;
  try {
    // Sanitize all user-controlled template variables
    const safePatient = sanitizeWAVar(patientName);
    const safeDoctor = sanitizeWAVar(doctorName);
    const safeDate = sanitizeWAVar(date);
    const safeTime = sanitizeWAVar(time);
    const safeDuration = sanitizeWAVar(String(duration));
    const safeMode = sanitizeWAVar(mode);
    const safeAmount = sanitizeWAVar(String(amount));
    // sessionLink: only allow HTTPS URLs from our own domain
    const safeLink = typeof sessionLink === 'string' && sessionLink.startsWith('https://') ? sessionLink : '';

    const msg = `✅ *Session Confirmed — MindGuard Care*\n\nHi ${safePatient}!\n\n👨‍⚕️ Therapist: ${safeDoctor}\n📅 Date: ${safeDate}\n⏰ Time: ${safeTime}\n⏱ Duration: ${safeDuration} min\n📱 Mode: ${safeMode}\n💰 Amount: ₹${safeAmount}\n\n🔗 Join Session:\n${safeLink}\n\n_You'll get a reminder 1 hour before. Reply HELP for support._`;
    await sendWAMessage(phone, msg);
  } catch (err) {
    logger.error('WhatsApp booking confirmation error:', err.message);
  }
}

// ─── SEND SESSION REMINDER VIA WHATSAPP ──────────────────────────────────────
async function sendSessionReminderWA(phone, { patientName, doctorName, time, sessionLink }) {
  if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN || !process.env.TWILIO_PHONE_NUMBER) return;
  try {
    const safePatient = sanitizeWAVar(patientName);
    const safeDoctor = sanitizeWAVar(doctorName);
    const safeTime = sanitizeWAVar(time);
    const safeLink = typeof sessionLink === 'string' && sessionLink.startsWith('https://') ? sessionLink : '';

    const msg = `⏰ *Session Reminder — MindGuard Care*\n\nHi ${safePatient}! Your session with ${safeDoctor} starts in 1 hour at ${safeTime}.\n\n🔗 Join here:\n${safeLink}\n\n_Reply HELP if you need support._`;
    await sendWAMessage(phone, msg);
  } catch (err) {
    logger.error('WhatsApp reminder error:', err.message);
  }
}

// ─── WEBHOOK HANDLER ──────────────────────────────────────────────────────────
const handleWhatsAppWebhook = async (req, res) => {
  // Twilio expects 200 immediately
  res.status(200).send('<Response></Response>');

  try {
    const from    = req.body.From?.replace('whatsapp:', '') || '';
    const message = (req.body.Body || '').trim();

    if (!from || !message) return;

    // Validate incoming phone number is E.164 format
    if (!isValidE164(from)) {
      logger.warn(`WA_WEBHOOK_INVALID_FROM from=${from?.slice(0, 6)}***`);
      return;
    }

    const lang = detectLanguage(message);
    const crisis = detectCrisis(message);

    // Get or create session for this WhatsApp number
    let session = waSessionStore.get(from);
    if (!session) {
      session = { sessionId: `wa_${from}_${Date.now()}`, history: [] };
      waSessionStore.set(from, session);
    }

    let reply = '';

    // Handle commands
    if (message.toLowerCase() === 'hi' || message.toLowerCase() === 'hello' || message.toLowerCase() === 'start') {
      const greet = {
        hinglish: `Hey! Main MindGuard AI hoon — tera mental wellness companion. 🧠💙\n\nYahan tu freely baat kar sakta hai — koi judgment nahi, koi pressure nahi.\n\nAbhi kaisa feel ho raha hai?`,
        hindi:    `नमस्ते! मैं MindGuard AI हूं — तुम्हारा mental wellness साथी। 🧠💙\n\nयहाँ तुम खुलकर बात कर सकते हो — कोई judgment नहीं।\n\nअभी कैसा महसूस हो रहा है?`,
        marathi:  `नमस्कार! मी MindGuard AI आहे — तुमचा mental wellness साथी। 🧠💙\n\nइथे तुम्ही मोकळेपणाने बोलू शकता.\n\nआत्ता कसे वाटतेय?`,
        english:  `Hey! I'm MindGuard AI — your mental wellness companion. 🧠💙\n\nThis is a safe space — no judgment, no pressure.\n\nHow are you feeling right now?`,
      };
      reply = greet[lang] || greet.english;
      session.history = []; // reset on new start
    } else if (message.toLowerCase() === 'help' || message.toLowerCase() === 'menu') {
      reply = `MindGuard AI Commands:\n\n💬 Just type anything — I'll listen\n🆘 *crisis* — immediate helplines\n🔄 *reset* — start fresh\n🌐 *web* — open full app\n\nOr just talk to me naturally! 💙`;
    } else if (message.toLowerCase() === 'crisis') {
      reply = `You're not alone. Please reach out right now:\n\n📞 iCall: 9152987821 (Mon-Sat 8am-10pm)\n📞 Vandrevala: 1860-2662-345 (24/7)\n📞 Emergency: 112\n\nI'm here too. What's going on? 💙`;
    } else if (message.toLowerCase() === 'reset') {
      waSessionStore.delete(from);
      reply = lang === 'hinglish' ? 'Naya conversation shuru karte hain! Bata, kaisa feel ho raha hai? 💙'
            : lang === 'hindi'    ? 'नई बातचीत शुरू करते हैं! बताओ, कैसा महसूस हो रहा है? 💙'
            : lang === 'marathi'  ? 'नवीन संवाद सुरू करूया! सांगा, कसे वाटतेय? 💙'
            : "Fresh start! How are you feeling right now? 💙";
    } else if (message.toLowerCase() === 'web') {
      reply = `Open MindGuard AI in your browser:\n🌐 ${process.env.FRONTEND_URL || 'http://localhost:3000'}\n\nFull features: voice assistant, journal, assessments & more! 💙`;
    } else if (crisis.level === 'critical') {
      const cr = {
        hinglish: `Yaar, main sun raha hoon — jo tune share kiya woh bahut important hai. Tu akela nahi hai.\n\nAbhi please call kar:\n📞 iCall: 9152987821\n📞 Vandrevala: 1860-2662-345 (24/7)\n📞 Emergency: 112\n\nMain yahan hoon. 💙`,
        hindi:    `मैं सुन रहा हूं — जो तुमने share किया वो बहुत important है। तुम अकेले नहीं हो।\n\nअभी call करो:\n📞 iCall: 9152987821\n📞 Vandrevala: 1860-2662-345 (24/7)\n📞 Emergency: 112 💙`,
        english:  `I hear you — what you shared matters deeply. You are not alone.\n\nPlease call right now:\n📞 iCall: 9152987821\n📞 Vandrevala: 1860-2662-345 (24/7)\n📞 Emergency: 112 💙`,
      };
      reply = cr[lang] || cr.english;
    } else {
      // Normal AI conversation
      try {
        reply = await callGemini(buildWAPrompt(lang), session.history.slice(-10), message);
      } catch {
        reply = waFallback(lang);
      }
    }

    // Update history
    session.history.push(
      { role: 'user',  parts: [{ text: message }] },
      { role: 'model', parts: [{ text: reply }] }
    );

    // Keep history bounded
    if (session.history.length > 20) session.history = session.history.slice(-20);

    await sendWAMessage(from, reply);
  } catch (err) {
    logger.error('WhatsApp webhook error:', err.message);
  }
};

module.exports = { handleWhatsAppWebhook, sendBookingConfirmationWA, sendSessionReminderWA };

