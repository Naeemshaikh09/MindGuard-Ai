const logger = require('../utils/logger');
const JournalEntry = require('../models/JournalEntry');
const User = require('../models/User');
const Subscription = require('../models/Subscription');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const { decrypt } = require('../utils/encrypt');
const redis = require('../utils/redisClient');
const PDFDocument = require('pdfkit');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// ─── REDIS KEY HELPERS ────────────────────────────────────────────────────────
const monthlyJournalKey = (userId) => `journal:monthly:${userId}`;

/** Seconds until end of current month */
function secondsUntilEndOfMonth() {
  const now = new Date();
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
  return Math.max(60, Math.ceil((endOfMonth.getTime() - now.getTime()) / 1000));
}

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

    // ── Usage Limits Check (Free plan: 5 entries per month) ──
    try {
      let sub = await Subscription.findOne({ userId }).lean();
      if (!sub) sub = await Subscription.create({ userId, plan: 'free', status: 'active' });

      if (sub.plan === 'free') {
        const rKey = monthlyJournalKey(userId.toString());
        // Atomic increment — returns new count
        const count = await redis.incr(rKey);
        if (count === 1) {
          // First entry of the month — set TTL to end of month
          await redis.expire(rKey, secondsUntilEndOfMonth());
        }
        if (count > 5) {
          // Undo the increment — user is over limit
          await redis.decr(rKey).catch(() => {});
          return res.status(429).json({
            success: false,
            message: 'Monthly journal limit reached (5/month on Free plan). Upgrade to Plus for unlimited entries.',
            upgradeRequired: true,
            plan: 'free',
            limit: 5,
            used: 5
          });
        }
        // Sync to MongoDB lazily — only when count hits limit boundary
        if (count === 5) {
          Subscription.findOneAndUpdate({ userId }, { journalEntriesUsed: 5 }).catch(() => {});
        }
      }
    } catch (err) {
      logger.error('Journal usage limit check failed:', err);
      // Don't block journal creation if Redis fails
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

// ─── GET /api/journal/usage-stats ────────────────────────────────────────────
// Get current usage statistics for journal entries
const getUsageStats = async (req, res) => {
  try {
    const userId = req.user._id;
    
    // Get subscription info
    let sub = await Subscription.findOne({ userId }).lean();
    if (!sub) sub = { plan: 'free', status: 'active' };

    let monthlyUsed = 0;
    let monthlyLimit = sub.plan === 'free' ? 5 : -1; // -1 means unlimited

    if (sub.plan === 'free') {
      try {
        const rKey = monthlyJournalKey(userId.toString());
        const count = await redis.get(rKey);
        monthlyUsed = count ? parseInt(count, 10) : 0;
      } catch (err) {
        // Fallback to counting from database
        const startOfMonth = new Date();
        startOfMonth.setDate(1);
        startOfMonth.setHours(0, 0, 0, 0);
        
        monthlyUsed = await JournalEntry.countDocuments({
          userId,
          createdAt: { $gte: startOfMonth }
        });
      }
    }

    // Get total entries
    const totalEntries = await JournalEntry.countDocuments({ userId });

    return res.json({
      success: true,
      data: {
        plan: sub.plan,
        currentCount: monthlyUsed,
        limit: monthlyLimit,
        remaining: monthlyLimit === -1 ? -1 : Math.max(0, monthlyLimit - monthlyUsed),
        monthlyUsed,
        monthlyLimit,
        totalEntries,
        canCreate: sub.plan !== 'free' || monthlyUsed < monthlyLimit,
        upgradeRequired: sub.plan === 'free' && monthlyUsed >= monthlyLimit
      }
    });

  } catch (error) {
    logger.error('GET JOURNAL USAGE STATS ERROR:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ─── GET /api/journal/export ─────────────────────────────────────────────────
// Export journal entries as JSON
const exportEntries = async (req, res) => {
  try {
    const userId = req.user._id;
    const { format = 'json', dateFrom, dateTo } = req.query;

    // Build date filter
    const filter = { userId };
    if (dateFrom || dateTo) {
      filter.createdAt = {};
      if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
      if (dateTo) filter.createdAt.$lte = new Date(dateTo);
    }

    const entries = await JournalEntry.find(filter).sort('-createdAt').lean();
    const decrypted = decryptEntries(entries);

    // Prepare export data
    const exportData = {
      exportDate: new Date().toISOString(),
      user: req.user.displayName || 'User',
      totalEntries: decrypted.length,
      dateRange: {
        from: dateFrom || 'beginning',
        to: dateTo || 'now'
      },
      entries: decrypted.map(entry => ({
        id: entry._id,
        title: entry.title,
        content: entry.content,
        mood: entry.mood,
        createdAt: entry.createdAt,
        aiAnalysis: entry.aiAnalysis
      }))
    };

    if (format === 'json') {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="mindguard-journal-export-${new Date().toISOString().split('T')[0]}.json"`);
      return res.json({ success: true, data: exportData });
    }

    return res.status(400).json({ success: false, message: 'Unsupported export format' });

  } catch (error) {
    logger.error('EXPORT JOURNAL ERROR:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ─── GET /api/journal/export/pdf ─────────────────────────────────────────────
// Export journal entries as PDF
const exportEntriesPDF = async (req, res) => {
  try {
    const userId = req.user._id;
    const { dateFrom, dateTo } = req.query;

    // Build date filter
    const filter = { userId };
    if (dateFrom || dateTo) {
      filter.createdAt = {};
      if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
      if (dateTo) filter.createdAt.$lte = new Date(dateTo);
    }

    const entries = await JournalEntry.find(filter).sort('createdAt').lean();
    const decrypted = decryptEntries(entries);

    if (decrypted.length === 0) {
      return res.status(400).json({ success: false, message: 'No journal entries found for the specified date range' });
    }

    // Create PDF
    const doc = new PDFDocument({ margin: 50 });
    
    // Set response headers
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="journal-export-${new Date().toISOString().split('T')[0]}.pdf"`);
    
    // Pipe PDF to response
    doc.pipe(res);

    // Add title page
    doc.fontSize(24).text('MindGuard Journal Export', { align: 'center' });
    doc.moveDown();
    doc.fontSize(14).text(`Exported on: ${new Date().toLocaleDateString()}`, { align: 'center' });
    doc.text(`Total Entries: ${decrypted.length}`, { align: 'center' });
    if (dateFrom || dateTo) {
      doc.text(`Date Range: ${dateFrom || 'Beginning'} to ${dateTo || 'Now'}`, { align: 'center' });
    }
    doc.addPage();

    // Add entries
    decrypted.forEach((entry, index) => {
      if (index > 0) doc.addPage();
      
      // Entry header
      doc.fontSize(18).text(entry.title || 'Untitled Entry', { underline: true });
      doc.moveDown(0.5);
      doc.fontSize(12).text(`Date: ${new Date(entry.createdAt).toLocaleDateString()}`);
      if (entry.mood) {
        doc.text(`Mood: ${entry.mood}`);
      }
      doc.moveDown();

      // Entry content
      doc.fontSize(11).text(entry.content || 'No content', { align: 'justify' });
      
      // AI Analysis if available
      if (entry.aiAnalysis && entry.aiAnalysis.suggestion) {
        doc.moveDown();
        doc.fontSize(10).fillColor('gray').text('AI Insight: ' + entry.aiAnalysis.suggestion, { align: 'justify' });
        doc.fillColor('black');
      }
    });

    // Finalize PDF
    doc.end();

  } catch (error) {
    logger.error('EXPORT JOURNAL PDF ERROR:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  createEntry,
  getAllEntries,
  getEntry,
  deleteEntry,
  searchEntries,
  getUsageStats,
  exportEntries,
  exportEntriesPDF,
};
