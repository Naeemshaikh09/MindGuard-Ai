const MoodLog = require('../models/MoodLog');
const ChatMessage = require('../models/ChatMessage');
const Assessment = require('../models/Assessment');
const JournalEntry = require('../models/JournalEntry');
const User = require('../models/User');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const nodemailer = require('nodemailer');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

async function generateWeeklyReport(userId) {
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [user, moods, chats, journals, sessions] = await Promise.all([
    User.findById(userId).select('displayName wellnessScore streakDays currentRiskLevel').lean(),
    MoodLog.find({ userId, createdAt: { $gte: weekAgo } }).lean(),
    ChatMessage.find({ userId, role: 'user', createdAt: { $gte: weekAgo } }).lean(),
    JournalEntry.find({ userId, createdAt: { $gte: weekAgo } }).lean(),
    require('../models/Booking').countDocuments({ userId, status: 'completed', createdAt: { $gte: weekAgo } }),
  ]);

  if (!user) return null;

  const avgMood = moods.length
    ? Math.round(moods.reduce((s, m) => s + m.moodScore, 0) / moods.length * 10) / 10
    : null;

  const emotionCounts = {};
  chats.forEach(c => {
    const e = c.dominantEmotion || 'neutral';
    emotionCounts[e] = (emotionCounts[e] || 0) + 1;
  });
  const topEmotion = Object.entries(emotionCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'neutral';

  // Try AI summary
  let aiSummary = null;
  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const prompt = `Write a warm, personal weekly wellness summary for ${user.displayName}.
Data: Mood logs this week: ${moods.length}, Average mood score: ${avgMood}/10, Chat sessions: ${chats.length}, Journal entries: ${journals.length}, Therapy sessions: ${sessions}, Dominant emotion: ${topEmotion}, Current wellness score: ${user.wellnessScore}/100, Streak: ${user.streakDays} days.
Write 3-4 sentences. Be warm, encouraging, and specific. End with one gentle suggestion for next week.`;
    const result = await model.generateContent(prompt);
    aiSummary = result.response.text().trim();
  } catch {
    aiSummary = `You had ${moods.length} mood check-ins this week with an average score of ${avgMood}/10. Your dominant emotion was ${topEmotion}. Keep going — every check-in counts. 💙`;
  }

  return {
    user: user.displayName,
    weekOf: weekAgo.toLocaleDateString('en-IN', { day: 'numeric', month: 'long' }),
    stats: {
      moodLogs: moods.length,
      avgMood,
      chatSessions: chats.length,
      journalEntries: journals.length,
      therapySessions: sessions,
      topEmotion,
      wellnessScore: user.wellnessScore,
      streak: user.streakDays,
    },
    aiSummary,
  };
}

async function sendWeeklyReportEmail(toEmail, report) {
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: process.env.ALERT_EMAIL, pass: process.env.ALERT_EMAIL_PASSWORD },
  });

  const moodBar = report.stats.avgMood
    ? `${'█'.repeat(Math.round(report.stats.avgMood))}${'░'.repeat(10 - Math.round(report.stats.avgMood))} ${report.stats.avgMood}/10`
    : 'No mood logs this week';

  // Escape user-controlled fields before inserting into HTML
  function esc(str) {
    return String(str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }
  const safeName = esc(report.user);
  const safeAiSummary = esc(report.aiSummary);

  await transporter.sendMail({
    from: `"MindGuard AI" <${process.env.ALERT_EMAIL}>`,
    to: toEmail,
    subject: `Your MindGuard Weekly Report — Week of ${report.weekOf}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:32px;background:#f8fafc;border-radius:16px;">
        <h2 style="color:#6366f1;">MindGuard AI 🧠 — Weekly Report</h2>
        <p style="color:#475569;">Hi <strong>${safeName}</strong>, here's your week in review:</p>
        
        <div style="background:#fff;border-radius:12px;padding:20px;margin:16px 0;border:1px solid #e2e8f0;">
          <p style="margin:0 0 8px;color:#64748b;font-size:13px;font-weight:bold;text-transform:uppercase;">Average Mood</p>
          <p style="font-family:monospace;font-size:18px;color:#6366f1;margin:0;">${moodBar}</p>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:16px 0;">
          ${[
            ['Mood Check-ins', report.stats.moodLogs],
            ['Chat Sessions', report.stats.chatSessions],
            ['Journal Entries', report.stats.journalEntries],
            ['Therapy Sessions', report.stats.therapySessions || 0],
            ['Streak Days', `${report.stats.streak} 🔥`],
            ['Wellness Score', `${report.stats.wellnessScore}/100`],
            ['Top Emotion', report.stats.topEmotion],
          ].map(([label, val]) => `
            <div style="background:#fff;border-radius:10px;padding:14px;border:1px solid #e2e8f0;">
              <p style="margin:0;color:#94a3b8;font-size:11px;font-weight:bold;text-transform:uppercase;">${label}</p>
              <p style="margin:4px 0 0;color:#1e293b;font-size:20px;font-weight:900;">${val}</p>
            </div>
          `).join('')}
        </div>

        <div style="background:#eef2ff;border-radius:12px;padding:20px;margin:16px 0;">
          <p style="margin:0;color:#4338ca;font-size:14px;line-height:1.6;">${safeAiSummary}</p>
        </div>

        <p style="color:#94a3b8;font-size:12px;text-align:center;margin-top:24px;">
          MindGuard AI · Your private mental wellness companion<br>
          <a href="${process.env.FRONTEND_URL}/dashboard" style="color:#6366f1;">Open Dashboard</a>
        </p>
      </div>
    `,
  });
}

module.exports = { generateWeeklyReport, sendWeeklyReportEmail };
