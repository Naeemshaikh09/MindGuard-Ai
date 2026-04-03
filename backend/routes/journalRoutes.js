const express = require('express');
const router = express.Router();

const journalController = require('../controllers/journalController');
const { protect } = require('../middleware/authMiddleware');

router.get('/ping', (req, res) => {
  res.json({
    success: true,
    message: 'Journal route working',
  });
});

router.post('/create', protect, journalController.createEntry);
router.get('/my', protect, journalController.getAllEntries);
router.get('/all', protect, journalController.getAllEntries);
router.get('/search', protect, journalController.searchEntries);
router.get('/:id', protect, journalController.getEntry);
router.delete('/:id', protect, journalController.deleteEntry);

module.exports = router;