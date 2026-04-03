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
        },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    isModerated: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

forumPostSchema.index({ createdAt: -1, category: 1 });

module.exports = mongoose.model('ForumPost', forumPostSchema);