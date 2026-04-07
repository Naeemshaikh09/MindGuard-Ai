const IntakeForm = require('../models/IntakeForm');
const Booking = require('../models/Booking');

// ─── POST /api/intake/:bookingId ──────────────────────────────────────────────
const submitIntake = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const booking = await Booking.findOne({ _id: bookingId, userId: req.user._id });
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });

    const form = await IntakeForm.findOneAndUpdate(
      { bookingId },
      { ...req.body, bookingId, userId: req.user._id, doctorId: booking.doctorId },
      { upsert: true, returnDocument: 'after' }
    );

    return res.json({ success: true, message: 'Intake form saved', data: { form } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET /api/intake/:bookingId ───────────────────────────────────────────────
const getIntake = async (req, res) => {
  try {
    const form = await IntakeForm.findOne({ bookingId: req.params.bookingId });
    return res.json({ success: true, data: { form } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { submitIntake, getIntake };
