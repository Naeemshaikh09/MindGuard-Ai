const mongoose = require('mongoose');

const careRecommendationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  assessmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Assessment' },

  // Severity band: minimal / mild / moderate / severe / critical
  severityBand: { type: String, enum: ['minimal', 'mild', 'moderate', 'severe', 'critical'], default: 'minimal' },

  // Urgency: routine / soon / urgent / emergency
  urgencyBand: { type: String, enum: ['routine', 'soon', 'urgent', 'emergency'], default: 'routine' },

  // What type of support is recommended
  recommendationType: {
    type: String,
    enum: ['ai_self_help', 'counselor', 'psychologist', 'clinical_psychologist', 'psychiatrist', 'urgent_support'],
    default: 'ai_self_help',
  },

  // Which doctor category to suggest
  doctorCategorySuggested: {
    type: String,
    enum: ['counselor', 'psychologist', 'clinical_psychologist', 'psychiatrist', null],
    default: null,
  },

  // AI-generated reason (plain language, no diagnosis)
  aiReason: { type: String, default: '' },

  // Input scores used to generate this
  inputScores: {
    phq9: { type: Number, default: 0 },
    gad7: { type: Number, default: 0 },
    stress: { type: Number, default: 0 },
    sleep: { type: Number, default: 0 },
    burnout: { type: Number, default: 0 },
    moodAvg: { type: Number, default: 5 },
    riskLevel: { type: String, default: 'low' },
  },

  // Next step suggestion
  nextStep: { type: String, default: '' },
  nextStepUrl: { type: String, default: '' },

  // Progress tracking
  progress: [{
    action: { type: String, required: true },
    notes: { type: String, default: '' },
    completedAt: { type: Date, default: Date.now },
  }],
}, { timestamps: true });

careRecommendationSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('CareRecommendation', careRecommendationSchema);
