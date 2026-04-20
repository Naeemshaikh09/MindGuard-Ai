const express = require('express');
const router = express.Router();
const { validateBody, moodSchemas } = require('../utils/validation');
const moodController = require('../controllers/moodController');
const { protect } = require('../middleware/authMiddleware');

router.get('/ping', (req, res) => {
  res.json({
    success: true,
    message: 'Mood route working',
  });
});

router.post('/log', protect, validateBody(moodSchemas.log), moodController.logMood);
router.get('/today', protect, moodController.getTodayMood);
router.get('/week', protect, moodController.getWeekMoods);
router.get('/month', protect, moodController.getMonthMoods);
router.get('/insights', protect, moodController.getMoodInsights);
router.get('/predictions', protect, moodController.getMoodPredictions);
router.get('/weekly-report', protect, moodController.generateWeeklyReport);
router.put('/:id', protect, validateBody(moodSchemas.update), moodController.updateMoodLog);
router.delete('/:id', protect, moodController.deleteMoodLog);

module.exports = router;