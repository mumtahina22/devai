const express = require('express');
const Task = require('../models/Task');
const Project = require('../models/Project');
const Comment = require('../models/Comment');
const Activity = require('../models/Activity');
const { protect, allow } = require('../middleware/auth');
const { createTask, logActivity, checkAssignee } = require('../services/taskService');
const httpError = require('../utils/httpError');
const escapeRegex = require('../utils/escapeRegex');

const router = express.Router();
router.use(protect);

const populateTask = (task) =>
  task.populate([
    { path: 'assignee', select: 'name' },
    { path: 'createdBy', select: 'name' },
    { path: 'project', select: 'name key' },
  ]);

async function findTask(req) {
  const task = await Task.findOne({ _id: req.params.id, workspace: req.user.workspace });
  if (!task) throw httpError(404, 'Task not found');
  return task;
}

// GET /api/tasks?projectId=&assignee=me&type=&status=&priority=&severity=&q=
router.get('/', async (req, res) => {
  const { projectId, assignee, type, status, priority, severity, q } = req.query;
  const filter = { workspace: req.user.workspace };
  if (projectId) filter.project = projectId;
  if (assignee) filter.assignee = assignee === 'me' ? req.user._id : assignee;
  for (const [field, value] of Object.entries({ type, status, priority, severity })) if (value) filter[field] = value;
  if (q) {
    const regex = { $regex: escapeRegex(q), $options: 'i' };
    filter.$or = [{ title: regex }, { key: regex }];
  }
  const limit = Math.min(Number(req.query.limit) || 100, 200);
  const tasks = await Task.find(filter).sort('-createdAt').limit(limit)
    .populate('assignee', 'name').populate('project', 'name key');
  res.json({ tasks });
});

// POST /api/tasks   body: { projectId, title, ... }
router.post('/', async (req, res) => {
  const project = await Project.findOne({ _id: req.body.projectId, workspace: req.user.workspace });
  if (!project) throw httpError(404, 'Project not found');
  const task = await createTask(req.user, project, req.body);
  res.status(201).json(await populateTask(task));
});

// GET /api/tasks/:id
router.get('/:id', async (req, res) => {
  res.json(await populateTask(await findTask(req)));
});

// PATCH /api/tasks/:id
// Managers/admins can change everything. Developers can only change the status of tasks assigned to them.
const MANAGER_FIELDS = ['title', 'description', 'acceptanceCriteria', 'type', 'priority', 'severity', 'status', 'assignee', 'dueDate'];

function same(field, before, value) {
  if (field === 'dueDate') return (before ? before.toISOString().slice(0, 10) : '') === (value ? String(value).slice(0, 10) : '');
  return String(before ?? '') === String(value ?? '');
}

function describe(field, before, value) {
  if (field === 'assignee') return 'changed the assignee';
  if (field === 'dueDate') return 'changed the due date';
  if (field === 'title') return 'renamed this task';
  if (field === 'description') return 'updated the description';
  if (field === 'acceptanceCriteria') return 'updated the acceptance criteria';
  const nice = (v) => String(v).replace(/_/g, ' ');
  return `changed ${field} from "${nice(before)}" to "${nice(value)}"`;
}

router.patch('/:id', async (req, res) => {
  const task = await findTask(req);
  const isManager = ['admin', 'manager'].includes(req.user.role);
  const isAssignee = task.assignee && task.assignee.equals(req.user._id);
  if (!isManager && !isAssignee) throw httpError(403, 'You can only update tasks assigned to you');

  const fields = isManager ? MANAGER_FIELDS : ['status'];
  const changes = [];

  for (const field of fields) {
    if (req.body[field] === undefined) continue;
    let value = req.body[field];
    if ((field === 'assignee' || field === 'dueDate') && !value) value = null;
    if (field === 'assignee' && value) await checkAssignee(req.user.workspace, value);
    const before = task[field];
    if (same(field, before, value)) continue;

    task[field] = value;
    if (field === 'status') task.completedAt = value === 'done' ? new Date() : null;
    changes.push(describe(field, before, value));
  }

  await task.save(); // runs schema validation (e.g. invalid status -> 400)
  for (const text of changes) await logActivity(task, req.user, text);
  res.json(await populateTask(task));
});

// DELETE /api/tasks/:id  (admin, manager)
router.delete('/:id', allow('admin', 'manager'), async (req, res) => {
  const task = await findTask(req);
  await Promise.all([Comment.deleteMany({ task: task._id }), Activity.deleteMany({ task: task._id }), task.deleteOne()]);
  res.json({ message: 'Task deleted' });
});

// Comments
router.get('/:id/comments', async (req, res) => {
  const task = await findTask(req);
  res.json(await Comment.find({ task: task._id }).sort('createdAt').populate('author', 'name'));
});

router.post('/:id/comments', async (req, res) => {
  const task = await findTask(req);
  if (!req.body.text || !String(req.body.text).trim()) throw httpError(400, 'Comment cannot be empty');
  const comment = await Comment.create({ workspace: task.workspace, task: task._id, author: req.user._id, text: req.body.text });
  await logActivity(task, req.user, 'added a comment');
  res.status(201).json(await comment.populate('author', 'name'));
});

// Activity log
router.get('/:id/activity', async (req, res) => {
  const task = await findTask(req);
  res.json(await Activity.find({ task: task._id }).sort('-createdAt').limit(50).populate('actor', 'name'));
});

module.exports = router;
