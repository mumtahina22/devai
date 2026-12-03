const express = require('express');
const mongoose = require('mongoose');
const Task = require('../models/Task');
const Project = require('../models/Project');
const { protect } = require('../middleware/auth');

const router = express.Router();

const toMap = (rows) => Object.fromEntries(rows.map((r) => [r._id, r.count]));
const day = (field) => ({ $dateToString: { format: '%Y-%m-%d', date: field } });

// GET /api/dashboard  -> numbers for the overview page (MongoDB aggregation)
router.get('/', protect, async (req, res) => {
  const workspace = new mongoose.Types.ObjectId(req.user.workspace); // aggregate() does not cast ids for us
  const now = new Date();
  const since = new Date(now.getTime() - 6 * 86400000);
  since.setUTCHours(0, 0, 0, 0);
  const open = { workspace, status: { $ne: 'done' } };

  const [byStatus, byPriority, workload, created, completed, projects, overdue, openBugs] = await Promise.all([
    Task.aggregate([{ $match: { workspace } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Task.aggregate([{ $match: open }, { $group: { _id: '$priority', count: { $sum: 1 } } }]),
    Task.aggregate([
      { $match: { ...open, assignee: { $ne: null } } },
      { $group: { _id: '$assignee', open: { $sum: 1 } } },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
      { $unwind: '$user' },
      { $project: { _id: 0, name: '$user.name', open: 1 } },
      { $sort: { open: -1 } },
    ]),
    Task.aggregate([{ $match: { workspace, createdAt: { $gte: since } } }, { $group: { _id: day('$createdAt'), count: { $sum: 1 } } }]),
    Task.aggregate([{ $match: { workspace, completedAt: { $gte: since } } }, { $group: { _id: day('$completedAt'), count: { $sum: 1 } } }]),
    Project.countDocuments({ workspace, status: 'active' }),
    Task.countDocuments({ ...open, dueDate: { $lt: now } }),
    Task.countDocuments({ ...open, type: 'bug' }),
  ]);

  const status = toMap(byStatus);
  const total = (status.todo || 0) + (status.in_progress || 0) + (status.done || 0);
  const createdMap = toMap(created);
  const completedMap = toMap(completed);
  const week = [];
  for (let i = 0; i < 7; i++) {
    const date = new Date(since.getTime() + i * 86400000).toISOString().slice(0, 10);
    week.push({ date, created: createdMap[date] || 0, completed: completedMap[date] || 0 });
  }

  res.json({
    totals: {
      projects,
      tasks: total,
      open: total - (status.done || 0),
      done: status.done || 0,
      overdue,
      openBugs,
      completionRate: total ? Math.round(((status.done || 0) / total) * 100) : 0,
    },
    byStatus: { todo: status.todo || 0, in_progress: status.in_progress || 0, done: status.done || 0 },
    byPriority: { low: toMap(byPriority).low || 0, medium: toMap(byPriority).medium || 0, high: toMap(byPriority).high || 0 },
    workload,
    week,
  });
});

module.exports = router;
