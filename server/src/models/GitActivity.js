const mongoose = require('mongoose');
const { ObjectId } = mongoose.Schema.Types;

// One commit or pull request that came from GitHub
const schema = new mongoose.Schema(
  {
    workspace: { type: ObjectId, ref: 'Workspace', required: true, index: true },
    project: { type: ObjectId, ref: 'Project', required: true },
    taskKey: { type: String, default: '' },          // e.g. DEV-24, found in the message or branch name
    type: { type: String, enum: ['commit', 'pull_request'], required: true },
    title: String,
    author: String,
    url: String,
    branch: String,
    state: String,                                    // pull requests: open | closed | merged
    externalId: { type: String, required: true },     // commit:<sha> or pr:<number>
    occurredAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// The same GitHub event can arrive twice. This index makes duplicates impossible.
schema.index({ project: 1, externalId: 1 }, { unique: true });
schema.index({ project: 1, taskKey: 1 });

module.exports = mongoose.model('GitActivity', schema);
