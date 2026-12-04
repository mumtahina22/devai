const express = require('express');
const Project = require('../models/Project');
const Report = require('../models/Report');
const { protect, allow } = require('../middleware/auth');
const { generateReport } = require('../services/report');
const httpError = require('../utils/httpError');

const router = express.Router();
router.use(protect);

// GET /api/reports?projectId=   (everyone in the workspace can read reports)
router.get('/', async (req, res) => {
  const filter = { workspace: req.user.workspace };
  if (req.query.projectId) filter.project = req.query.projectId;
  res.json(await Report.find(filter).sort('-createdAt').limit(10).populate('createdBy', 'name').populate('project', 'name key'));
});

// POST /api/reports  { projectId }  (admin, manager)
router.post('/', allow('admin', 'manager'), async (req, res) => {
  const project = await Project.findOne({ _id: req.body.projectId, workspace: req.user.workspace });
  if (!project) throw httpError(404, 'Project not found');
  const { content, source } = await generateReport(project);
  const report = await Report.create({ workspace: req.user.workspace, project: project._id, content, source, createdBy: req.user._id });
  res.status(201).json(report);
});

module.exports = router;
