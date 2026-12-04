const mongoose = require('mongoose');
const { ObjectId } = mongoose.Schema.Types;

module.exports = mongoose.model(
  'Report',
  new mongoose.Schema(
    {
      workspace: { type: ObjectId, ref: 'Workspace', required: true, index: true },
      project: { type: ObjectId, ref: 'Project', required: true, index: true },
      content: { type: String, required: true },
      source: { type: String, enum: ['ai', 'demo'], default: 'demo' },
      createdBy: { type: ObjectId, ref: 'User' },
    },
    { timestamps: true }
  )
);
