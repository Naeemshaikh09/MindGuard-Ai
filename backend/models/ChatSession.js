const mongoose = require('mongoose');

const chatSessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    sessionId: {
      type: String,
      required: true,
      unique: true,
    },
    summary: {
      type: String,
      default: '',
    },
    keyPoints: [{
      type: String,
    }],
    actionItems: [{
      type: String,
    }],
    dominantEmotions: [{
      type: String,
    }],
    overallSentiment: {
      type: String,
      default: 'neutral',
    },
    isAnalyzed: {
      type: Boolean,
      default: false,
    },
    lastMessageAt: {
      type: Date,
      default: Date.now,
    }
  },
  {
    timestamps: true,
  }
);

chatSessionSchema.index({ userId: 1, lastMessageAt: -1 });
// Supports the findOneAndUpdate upsert in sendMessage/sendMessageStream
chatSessionSchema.index({ userId: 1, sessionId: 1 });

module.exports = mongoose.model('ChatSession', chatSessionSchema);
