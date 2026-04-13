const mongoose = require('mongoose');

const forumPostSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    authorName: {
      type: String,
      required: true,
    },
    authorAvatar: {
      type: String,
      default: '🦋',
    },
    content: {
      type: String,
      required: true,
      maxlength: 2000,
      trim: true,
    },
    category: {
      type: String,
      enum: ['general', 'stress', 'anxiety', 'depression', 'motivation', 'gratitude', 'relationships'],
      default: 'general',
    },
    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    likeCount: {
      type: Number,
      default: 0,
    },
    comments: [
      {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        authorName: String,
        authorAvatar: String,
        content: {
          type: String,
          trim: true,
          maxlength: 500,
        },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    isModerated: {
      type: Boolean,
      default: true,
    },
    // v2 arch: moderation state machine
    moderationStatus: {
      type: String,
      enum: ['visible', 'auto_hidden', 'under_review', 'approved', 'removed', 'escalated'],
      default: 'visible',
    },
    moderationReason: { type: String, default: '' },
    reportCount: { type: Number, default: 0 },
  },
  {
    timestamps: true,
  }
);

forumPostSchema.index({ createdAt: -1, category: 1 });
forumPostSchema.index({ moderationStatus: 1, createdAt: -1 }); // moderation queue queries
forumPostSchema.index({ userId: 1, createdAt: -1 });            // my-posts endpoint

module.exports = mongoose.model('ForumPost', forumPostSchema);