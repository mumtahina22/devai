const mongoose = require('mongoose');
const { ObjectId } = mongoose.Schema.Types;

module.exports = mongoose.model(
  'Comment',
  new mongoose.Schema(
    {
      workspace: { type: ObjectId, ref: 'Workspace', required: true },
      task: { type: ObjectId, ref: 'Task', required: true, index: true },
      author: { type: ObjectId, ref: 'User', required: true },
      text: { type: String, required: true, trim: true, maxlength: 2000 },
    },
    { timestamps: true }
  )
);
