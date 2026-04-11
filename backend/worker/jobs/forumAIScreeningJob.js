// forumAIScreeningJob.js — screens new forum posts with Gemini AI for content violations
const ForumPost = require('../../models/ForumPost');
const logger = require('../logger');

async function forumAIScreeningJob() {
  if (!process.env.GEMINI_API_KEY) return;

  const { GoogleGenerativeAI } = require('@google/generative-ai');
  const sixMinAgo = new Date(Date.now() - 6 * 60 * 1000);

  const posts = await ForumPost.find({
    moderationStatus: 'visible',
    createdAt: { $gte: sixMinAgo },
  }).limit(10).lean();

  if (posts.length === 0) return;

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash-lite' });

  for (const post of posts) {
    try {
      const prompt = `You are a content moderator for a mental health community platform in India.
Review this forum post and return ONLY valid JSON, no markdown:
{"safe":true,"reason":"","severity":"low"}

severity must be: low, medium, or high
Check for: medical advice ("take this medication"), off-platform solicitation, harassment, crisis content, spam.
Do NOT flag general emotional sharing, venting, or seeking support — that is the purpose of this platform.

Post: "${post.content.slice(0, 500)}"`;

      const result = await model.generateContent(prompt);
      const raw = result.response.text().replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
      const match = raw.match(/\{[\s\S]*\}/);
      if (!match) continue;

      const screening = JSON.parse(match[0]);

      if (!screening.safe && screening.severity === 'high') {
        await ForumPost.findByIdAndUpdate(post._id, {
          moderationStatus: 'auto_hidden',
          moderationReason: `ai_screen: ${screening.reason}`,
        });
        logger.warn(`Forum AI screen: auto-hidden post ${post._id} — ${screening.reason}`, { job: 'forumAIScreening' });
      } else if (!screening.safe && screening.severity === 'medium') {
        await ForumPost.findByIdAndUpdate(post._id, {
          moderationReason: `ai_flag: ${screening.reason}`,
        });
        logger.info(`Forum AI screen: flagged post ${post._id} for review`, { job: 'forumAIScreening' });
      }
    } catch (err) {
      logger.warn(`Forum AI screen failed for post ${post._id}: ${err.message}`, { job: 'forumAIScreening' });
    }
    await new Promise(r => setImmediate(r));
  }
}

module.exports = forumAIScreeningJob;
