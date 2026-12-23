const mongoose = require('mongoose');

const SheetProgressSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    sheetId: {
      type: String,
      enum: ['assiut', 'cp31', 'striver', 'neetcode'],
      required: true
    },
    solvedIds: {
      type: [String],
      default: []
    },
    tickedEntries: {
      type: [
        {
          _id: false,
          problemId: { type: String, required: true },
          platform: { type: String, enum: ['codeforces', 'leetcode'], required: true },
          tickedAt: { type: Date, default: Date.now }
        }
      ],
      default: []
    },
    lastSyncedAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

SheetProgressSchema.index({ userId: 1, sheetId: 1 }, { unique: true });

module.exports = mongoose.model('SheetProgress', SheetProgressSchema);
