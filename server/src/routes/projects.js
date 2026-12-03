const express = require('express');
const Task = require('../models/Task');
const Project = require('../models/Project');
const User = require('../models/User');
const { protect, allow } = require('../middleware/auth');
const httpError = require('../utils/httpError');
const escapeRegex = require('../utils/escapeRegex');

const router = express.Router();
router.use(protect); // every route below needs a logged-in user

// Every query includes { workspace: req.user.workspace }.
// That single line is what keeps one company's data away from another's.
async function findProject(req) {
  const project = await Project.findOne({ _id: req.params.id, workspace: req.user.workspace });
  if (!project) throw httpError(404, 'Project not found');
  return project;
}

async function checkMembers(workspace, members = []) {
  const count = await User.countDocuments({ _id: { $in: members }, workspace });
  if (count !== members.length) throw httpError(400, 'Members must belong to your workspace');
}

// GET /api/projects?q=&status=&page=&limit=
router.get('/', async (req, res) => {
  const { q, status } = req.query;
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Number(req.query.limit) || 10, 50);

  const filter = { workspace: req.user.workspace };
  if (status) filter.status = status;
  if (q) filter.name = { $regex: escapeRegex(q), $options: 'i' };

  const [projects, total] = await Promise.all([
    Project.find(filter).sort('-createdAt').skip((page - 1) * limit).limit(limit).populate('members', 'name'),
    Project.countDocuments(filter),
  ]);
  res.json({ projects, total, page, pages: Math.max(Math.ceil(total / limit), 1) });
});

// POST /api/projects  (admin, manager)
router.post('/', allow('admin', 'manager'), async (req, res) => {
  const { name, key, description, members = [] } = req.body;
  if (!name || !key) throw httpError(400, 'Name and key are required');
  await checkMembers(req.user.workspace, members);

  const project = await Project.create({
    workspace: req.user.workspace, name, key, description, members, createdBy: req.user._id,
  });
  res.status(201).json(project);
});

// GET /api/projects/:id
router.get('/:id', async (req, res) => {
  const project = await findProject(req);
  await project.populate('members', 'name email');
  res.json(project);
});

// PATCH /api/projects/:id  (admin, manager)
router.patch('/:id', allow('admin', 'manager'), async (req, res) => {
  const project = await findProject(req);
  if (req.body.members) await checkMembers(req.user.workspace, req.body.members);
  for (const field of ['name', 'description', 'status', 'members', 'githubRepo']) {
    if (req.body[field] !== undefined) project[field] = req.body[field];
  }
  await project.save();
  res.json(project);
});

// DELETE /api/projects/:id  (admin)
router.delete('/:id', allow('admin'), async (req, res) => {
  const project = await findProject(req);
  await Task.deleteMany({ project: project._id });
  await project.deleteOne();
  res.json({ message: 'Project deleted' });
});

module.exports = router;
