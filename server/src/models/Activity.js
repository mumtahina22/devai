const mongoose = require('mongoose');
const { ObjectId } = mongoose.Schema.Types;

// One line of history, e.g. "Sara changed status from todo to done"
module.exports = mongoose.model(
  'Activity',
  new mongoose.Schema(
    {
      workspace: { type: ObjectId, ref: 'Workspace', required: true },
      project: { type: ObjectId, ref: 'Project' },
      task: { type: ObjectId, ref: 'Task', required: true, index: true },
      actor: { type: ObjectId, ref: 'User', required: true },
      text: { type: String, required: true },
    },
    { timestamps: true }
  )
);
