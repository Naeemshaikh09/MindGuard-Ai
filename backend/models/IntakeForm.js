const mongoose = require('mongoose');

const intakeFormSchema = new mongoose.Schema({
  bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, unique: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
  currentMedications: { type: String, default: '' },
  previousDiagnoses: { type: String, default: '' },
  primaryConcern: { type: String, default: '' },
  therapyGoals: { type: String, default: '' },
  previousTherapy: { type: Boolean, default: false },
  previousTherapyDetails: { type: String, default: '' },
  sleepPattern: { type: String, enum: ['good', 'fair', 'poor'], default: 'fair' },
  exerciseFrequency: { type: String, enum: ['daily', 'weekly', 'rarely', 'never'], default: 'rarely' },
  substanceUse: { type: String, default: 'none' },
  emergencyContactName: { type: String, default: '' },
  emergencyContactPhone: { type: String, default: '' },
  consentToRecord: { type: Boolean, default: false },
  additionalNotes: { type: String, default: '' },
}, { timestamps: true });

module.exports = mongoose.model('IntakeForm', intakeFormSchema);
