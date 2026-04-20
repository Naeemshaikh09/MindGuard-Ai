const express = require('express');
const router = express.Router();
const { validateBody, journalSchemas } = require('../utils/validation');
const journalController = require('../controllers/journalController');
const { protect } = require('../middleware/authMiddleware');

router.get('/ping', (req, res) => {
  res.json({
    success: true,
    message: 'Journal route working',
  });
});

router.post('/create', protect, validateBody(journalSchemas.create), journalController.createEntry);
router.get('/my', protect, journalController.getAllEntries);
router.get('/all', protect, journalController.getAllEntries);
router.get('/usage-stats', protect, journalController.getUsageStats);
router.get('/export', protect, journalController.exportEntries);
router.get('/export/pdf', protect, journalController.exportEntriesPDF);
router.get('/search', protect, journalController.searchEntries);
router.get('/:id', protect, journalController.getEntry);
router.delete('/:id', protect, journalController.deleteEntry);

module.exports = router;