// UserAdminNote.js
// Internal trust & safety notes added by support admins on user profiles.
// Never visible to the user — admin-only read access.
// Spec: admin-console/design.md — UserAdminNote Model
const mongoose = require('mongoose');

const userAdminNoteSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    authorAdminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    // Denormalized for display without join
    authorDisplayName: { type: String, default: '' },
    noteContent: {
      type: String,
      required: true,
      maxlength: 2000,
    },
  },
  { timestamps: true }
);

userAdminNoteSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('UserAdminNote', userAdminNoteSchema);
