const logger = require('../utils/logger');
const JournalEntry = require('../models/JournalEntry');
const User = require('../models/User');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const { decrypt } = require('../utils/encrypt');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Decrypt a journal entry's content in-place (handles legacy plaintext gracefully)
function decryptEntry(entry) {
  if (!entry) return entry;
  const obj = entry.toObject ? entry.toObject() : { ...entry };
  if (obj.contentEncrypted && obj.content) {
    obj.content = decrypt(obj.content) || '[content unavailable]';
  }
  return obj;
}

function decryptEntries(entries) {
  return entries.map(decryptEntry);
}

async function analyzeJournalWithAI(content) {
  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    const prompt = `Analyze the following journal entry for emotional content. Return ONLY valid JSON with this exact structure:
{
  "emotions": {
    "joy": 0.0,
    "sadness": 0.0,
    "anger": 0.0,
    "fear": 0.0,
    "surprise": 0.0,
    "neutral": 0.0
  },
  "dominantEmotion": "",
  "themes": [],
  "suggestion": "",
  "sentimentScore": 0.0
}

Rules:
- emotions should roughly sum close to 1.0
- dominantEmotion should be one of: joy, sadness, anger, fear, surprise, neutral
- themes should be 2-3 relevant lowercase themes
- suggestion should be warm, empathetic, and 1-2 sentences
- sentimentScore should be from -1.0 to 1.0

Journal entry:
"${content}"`;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();

    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return parsed;
    }

    throw new Error('Invalid AI response format');
  } catch (error) {
    logger.error('Journal AI Analysis Error:', error.message);

    return {
      emotions: {
        joy: 0.05,
        sadness: 0.25,
        anger: 0.1,
        fear: 0.15,
        surprise: 0.0,
        neutral: 0.45,
      },
      dominantEmotion: 'neutral',
      themes: ['self_reflection'],
      suggestion:
        'Thank you for taking time to write this down. Journaling can make emotional patterns easier to notice gently over time. 💙',
      sentimentScore: -0.1,
    };
  }
}

// @route   POST /api/journal/create
const createEntry = async (req, res) => {
  try {
    const body = req.body || {};
    const { title, content, mood } = body;
    const userId = req.user._id;

    if (!content || content.trim().length === 0) {
      return res.status(400).json({ success: false, message: 'Journal content is required' });
    }

    // AI analysis runs on plaintext BEFORE encryption (pre-save hook encrypts)
    const aiAnalysis = await analyzeJournalWithAI(content);

    const entry = await JournalEntry.create({
      userId,
      title: title || `Journal - ${new Date().toLocaleDateString()}`,
      content, // pre-save hook will encrypt this
      mood: mood || 'neutral',
      aiAnalysis,
    });

    let newBadge = null;
    const journalCount = await JournalEntry.countDocuments({ userId });
    if (journalCount === 1 && !req.user.badges.includes('storyteller')) {
      await User.findByIdAndUpdate(userId, { $push: { badges: 'storyteller' } });
      newBadge = 'storyteller';
    }

    // Return decrypted entry to client
    return res.status(201).json({
      success: true,
      message: 'Journal entry saved! 📝',
      data: { entry: decryptEntry(entry), newBadge },
    });
  } catch (error) {
    logger.error('CREATE JOURNAL ERROR:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @route   GET /api/journal/all  (also /api/journal/my)
const getAllEntries = async (req, res) => {
  try {
    const { search } = req.query;
    const filter = { userId: req.user._id };

    // For encrypted entries, title-only search works via index.
    // Content search requires in-memory filtering after decryption.
    if (search?.trim()) {
      filter.title = { $regex: search.trim(), $options: 'i' };
    }

    const entries = await JournalEntry.find(filter).sort('-createdAt').limit(50);
    const decrypted = decryptEntries(entries);

    // If search includes content match, filter in-memory after decryption
    const result = search?.trim()
      ? decrypted.filter(e =>
          e.title?.toLowerCase().includes(search.toLowerCase()) ||
          e.content?.toLowerCase().includes(search.toLowerCase())
        )
      : decrypted;

    return res.json({ success: true, data: { entries: result, totalCount: result.length } });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @route   GET /api/journal/:id
const getEntry = async (req, res) => {
  try {
    const entry = await JournalEntry.findOne({ _id: req.params.id, userId: req.user._id });
    if (!entry) return res.status(404).json({ success: false, message: 'Journal entry not found' });
    return res.json({ success: true, data: { entry: decryptEntry(entry) } });
  } catch (error) {
    logger.error('GET JOURNAL ERROR:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @route   DELETE /api/journal/:id
const deleteEntry = async (req, res) => {
  try {
    const entry = await JournalEntry.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!entry) {
      return res.status(404).json({
        success: false,
        message: 'Journal entry not found',
      });
    }

    return res.json({
      success: true,
      message: 'Journal entry deleted',
    });
  } catch (error) {
    logger.error('DELETE JOURNAL ERROR:', error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// @route   GET /api/journal/search
const searchEntries = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || q.trim().length < 2) {
      return res.status(400).json({ success: false, message: 'Search query must be at least 2 characters' });
    }
    // Fetch all user entries (limited to 100) and search after decryption
    // This is necessary because content is encrypted and can't be regex-searched in DB
    const entries = await JournalEntry.find({ userId: req.user._id })
      .sort('-createdAt').limit(100).lean();

    const decrypted = decryptEntries(entries);
    const lower = q.toLowerCase();
    const matched = decrypted.filter(e =>
      e.title?.toLowerCase().includes(lower) ||
      e.content?.toLowerCase().includes(lower)
    ).slice(0, 20);

    return res.json({ success: true, data: { entries: matched, query: q, count: matched.length } });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  createEntry,
  getAllEntries,
  getEntry,
  deleteEntry,
  searchEntries,
};
