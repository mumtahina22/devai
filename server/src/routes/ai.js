const express = require('express');
const Project = require('../models/Project');
const { protect, allow } = require('../middleware/auth');
const { planFromRequirements, validateTasks } = require('../services/planner');
const { createTask } = require('../services/taskService');
const httpError = require('../utils/httpError');

const router = express.Router();
router.use(protect, allow('admin', 'manager'));

async function findProject(req) {
  const project = await Project.findOne({ _id: req.body.projectId, workspace: req.user.workspace });
  if (!project) throw httpError(404, 'Project not found');
  return project;
}

// POST /api/ai/plan  { projectId, requirements }  -> suggested tasks (nothing is saved yet)
router.post('/plan', async (req, res) => {
  await findProject(req);
  const requirements = String(req.body.requirements || '').trim();
  if (requirements.length < 10) throw httpError(400, 'Describe the requirements in at least a sentence');
  if (requirements.length > 4000) throw httpError(400, 'Requirements are too long (max 4000 characters)');
  res.json(await planFromRequirements(requirements));
});

// POST /api/ai/plan/approve  { projectId, tasks }  -> saves the tasks the manager approved
router.post('/plan/approve', async (req, res) => {
  const project = await findProject(req);
  const tasks = validateTasks(req.body.tasks); // validate again: the browser is not trusted
  const created = [];
  for (const data of tasks) created.push(await createTask(req.user, project, data)); // one by one so numbers stay in order
  res.status(201).json({ created: created.map((t) => ({ id: t._id, key: t.key, title: t.title })) });
});

module.exports = router;
