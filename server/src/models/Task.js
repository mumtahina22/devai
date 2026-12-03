const mongoose = require('mongoose');
const { ObjectId } = mongoose.Schema.Types;

// A task and a bug are the same thing with type = 'task' or 'bug'
const taskSchema = new mongoose.Schema(
  {
    workspace: { type: ObjectId, ref: 'Workspace', required: true, index: true },
    project: { type: ObjectId, ref: 'Project', required: true, index: true },
    number: { type: Number, required: true },   // 1, 2, 3 ... inside the project
    key: { type: String, required: true },      // DEV-1, DEV-2 ...
    title: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, default: '' },
    acceptanceCriteria: [String],
    type: { type: String, enum: ['task', 'bug'], default: 'task' },
    priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
    severity: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'medium' }, // for bugs
    status: { type: String, enum: ['todo', 'in_progress', 'done'], default: 'todo' },
    assignee: { type: ObjectId, ref: 'User' },
    dueDate: Date,
    completedAt: Date,
    createdBy: { type: ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

taskSchema.index({ project: 1, number: 1 }, { unique: true });

module.exports = mongoose.model('Task', taskSchema);
