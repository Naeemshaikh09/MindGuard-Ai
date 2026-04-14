const { RecoveryProgram, UserProgramProgress } = require('../models/RecoveryProgram');

// ─── GET /api/programs ────────────────────────────────────────────────────────
const getPrograms = async (req, res) => {
  try {
    const programs = await RecoveryProgram.find({ isActive: true })
      .select('-days').lean();
    return res.json({ success: true, data: { programs } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET /api/programs/:id ────────────────────────────────────────────────────
const getProgramById = async (req, res) => {
  try {
    const program = await RecoveryProgram.findById(req.params.id).lean();
    if (!program) return res.status(404).json({ success: false, message: 'Program not found' });
    return res.json({ success: true, data: { program } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── POST /api/programs/start ─────────────────────────────────────────────────
const startProgram = async (req, res) => {
  try {
    const { programId } = req.body;
    const userId = req.user._id;

    const program = await RecoveryProgram.findById(programId);
    if (!program) return res.status(404).json({ success: false, message: 'Program not found' });

    // Check if already active
    const existing = await UserProgramProgress.findOne({ userId, programId, status: 'active' });
    if (existing) return res.json({ success: true, message: 'Already enrolled', data: { progress: existing } });

    const progress = await UserProgramProgress.create({
      userId, programId, currentDay: 1, status: 'active',
      completedDays: [], startedAt: new Date(),
    });

    return res.status(201).json({ success: true, message: 'Program started!', data: { progress } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── PUT /api/programs/day-complete ──────────────────────────────────────────
const completeDay = async (req, res) => {
  try {
    const { programId, dayNumber, notes } = req.body;
    const userId = req.user._id;

    if (!programId || dayNumber === undefined) {
      return res.status(400).json({ success: false, message: 'programId and dayNumber are required' });
    }

    const progress = await UserProgramProgress.findOne({ userId, programId, status: 'active' });
    if (!progress) return res.status(404).json({ success: false, message: 'Active program not found' });

    const program = await RecoveryProgram.findById(programId);
    if (!program) return res.status(404).json({ success: false, message: 'Program not found' });

    // Validate dayNumber is within program bounds
    const dayNum = Number(dayNumber);
    if (!Number.isInteger(dayNum) || dayNum < 1 || dayNum > program.durationDays) {
      return res.status(400).json({
        success: false,
        message: `dayNumber must be between 1 and ${program.durationDays}`,
      });
    }

    // Mark day complete
    if (!progress.completedDays.includes(dayNum)) {
      progress.completedDays.push(dayNum);
    }
    if (notes) progress.notes = String(notes).slice(0, 2000);

    // Advance to next day
    const nextDay = Math.max(...progress.completedDays) + 1;
    progress.currentDay = nextDay;

    // Calculate progress score
    progress.progressScore = Math.round((progress.completedDays.length / program.durationDays) * 100);

    // Check if program complete
    if (progress.completedDays.length >= program.durationDays) {
      progress.status = 'completed';
      progress.completedAt = new Date();
      progress.progressScore = 100;
    }

    await progress.save();

    return res.json({
      success: true,
      message: progress.status === 'completed' ? 'Program completed! 🎉' : `Day ${dayNum} complete!`,
      data: { progress },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET /api/programs/my ─────────────────────────────────────────────────────
const getMyPrograms = async (req, res) => {
  try {
    const progresses = await UserProgramProgress.find({ userId: req.user._id })
      .populate('programId', 'title category emoji durationDays description')
      .sort('-updatedAt').lean();
    return res.json({ success: true, data: { programs: progresses } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET /api/programs/:id/progress ──────────────────────────────────────────
const getProgramProgress = async (req, res) => {
  try {
    const progress = await UserProgramProgress.findOne({
      userId: req.user._id, programId: req.params.id,
    }).populate('programId').lean();
    return res.json({ success: true, data: { progress: progress || null } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getPrograms, getProgramById, startProgram, completeDay, getMyPrograms, getProgramProgress };
