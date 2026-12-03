// Shared task logic. Used by the tasks routes (and later by the AI planner).
const Task = require('../models/Task');
const Project = require('../models/Project');
const User = require('../models/User');
const Activity = require('../models/Activity');
const httpError = require('../utils/httpError');

async function logActivity(task, user, text) {
  await Activity.create({ workspace: task.workspace, project: task.project, task: task._id, actor: user._id, text });
}

async function checkAssignee(workspace, userId) {
  const found = await User.exists({ _id: userId, workspace });
  if (!found) throw httpError(400, 'Assignee must belong to your workspace');
}

async function createTask(user, project, data) {
  const { title, description = '', type = 'task', priority = 'medium', severity = 'medium', status = 'todo',
          assignee, dueDate, acceptanceCriteria = [] } = data;
  if (!title || !String(title).trim()) throw httpError(400, 'Title is required');
  if (assignee) await checkAssignee(user.workspace, assignee);

  // $inc is atomic, so two people creating tasks at once never get the same number
  const updated = await Project.findByIdAndUpdate(project._id, { $inc: { taskCounter: 1 } }, { new: true });

  const task = await Task.create({
    workspace: user.workspace,
    project: project._id,
    number: updated.taskCounter,
    key: `${updated.key}-${updated.taskCounter}`,
    title: String(title).trim(),
    description, type, priority, severity, status, acceptanceCriteria,
    assignee: assignee || undefined,
    dueDate: dueDate || undefined,
    completedAt: status === 'done' ? new Date() : undefined,
    createdBy: user._id,
  });
  await logActivity(task, user, `created this ${type}`);
  return task;
}

module.exports = { createTask, logActivity, checkAssignee };
