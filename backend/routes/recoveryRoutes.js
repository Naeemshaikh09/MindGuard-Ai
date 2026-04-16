const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { validateBody } = require('../utils/validation');
const { recoverySchemas } = require('../utils/validation');
const {
  getPrograms, getProgramById, startProgram, completeDay, getMyPrograms, getProgramProgress,
} = require('../controllers/recoveryController');

router.get('/', getPrograms);
router.get('/my', protect, getMyPrograms);
router.get('/:id', getProgramById);
router.get('/:id/progress', protect, getProgramProgress);
router.post('/start', protect, validateBody(recoverySchemas.startProgram), startProgram);
router.put('/day-complete', protect, validateBody(recoverySchemas.completeDay), completeDay);

module.exports = router;
