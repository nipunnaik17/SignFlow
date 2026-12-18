const mongoose = require('mongoose');

const historySchema = new mongoose.Schema(
  {
    document: { type: mongoose.Schema.Types.ObjectId, ref: 'Document', required: true, index: true },
    actionBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    action: { type: String, enum: ['created', 'updated', 'submitted', 'approved', 'rejected'], required: true },
    comment: { type: String, trim: true, maxlength: 1000, default: '' },
  },
  { timestamps: { createdAt: 'timestamp', updatedAt: false } }
);

module.exports = mongoose.model('ApprovalHistory', historySchema);
