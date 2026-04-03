const express = require('express');
const router = express.Router();

const moodController = require('../controllers/moodController');
const { protect } = require('../middleware/authMiddleware');

router.get('/ping', (req, res) => {
  res.json({
    success: true,
    message: 'Mood route working',
  });
});

router.post('/log', protect, moodController.logMood);
router.get('/today', protect, moodController.getTodayMood);
router.get('/week', protect, moodController.getWeekMoods);
router.get('/month', protect, moodController.getMonthMoods);
router.put('/:id', protect, moodController.updateMoodLog);
router.delete('/:id', protect, moodController.deleteMoodLog);

module.exports = router;