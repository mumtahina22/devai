const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema(
  {
    workspace: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    name: { type: String, required: true, trim: true },
    key: { type: String, required: true, uppercase: true, match: [/^[A-Z]{2,6}$/, 'Key must be 2-6 letters'] }, // DEV -> DEV-1, DEV-2...
    description: { type: String, default: '' },
    status: { type: String, enum: ['active', 'completed', 'archived'], default: 'active' },
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    taskCounter: { type: Number, default: 0 }, // used to number tasks
    githubRepo: { type: String, default: '', lowercase: true, trim: true, match: [/^$|^[\w.-]+\/[\w.-]+$/, 'Use owner/repo format'] }, // used from v1.2
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

projectSchema.index({ workspace: 1, key: 1 }, { unique: true });

module.exports = mongoose.model('Project', projectSchema);
