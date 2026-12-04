const express = require('express');
const crypto = require('crypto');
const Project = require('../models/Project');
const GitActivity = require('../models/GitActivity');
const { protect, allow } = require('../middleware/auth');
const { handlePush, handlePullRequest, syncRepo } = require('../services/github');
const httpError = require('../utils/httpError');

const router = express.Router();

// POST /api/github/webhook  (called by GitHub, so no login. The signature proves it is really GitHub)
router.post('/webhook', async (req, res) => {
  const secret = process.env.GITHUB_WEBHOOK_SECRET;
  if (!secret) throw httpError(500, 'Webhook secret is not configured');

  // GitHub signs the raw body with our shared secret. We sign it too and compare.
  const received = String(req.headers['x-hub-signature-256'] || '');
  const expected = 'sha256=' + crypto.createHmac('sha256', secret).update(req.rawBody || '').digest('hex');
  const valid = received.length === expected.length && crypto.timingSafeEqual(Buffer.from(received), Buffer.from(expected));
  if (!valid) throw httpError(401, 'Invalid signature');

  const event = req.headers['x-github-event'];
  if (event === 'ping') return res.json({ message: 'pong' });
  if (event === 'push') await handlePush(req.body);
  if (event === 'pull_request') await handlePullRequest(req.body);
  res.json({ received: true });
});

// GET /api/github/activity?projectId=&taskKey=
router.get('/activity', protect, async (req, res) => {
  const filter = { workspace: req.user.workspace };
  if (req.query.projectId) filter.project = req.query.projectId;
  if (req.query.taskKey) filter.taskKey = req.query.taskKey;
  const items = await GitActivity.find(filter).sort('-occurredAt').limit(50).populate('project', 'name key');
  res.json({ items });
});

// POST /api/github/sync/:projectId  (admin, manager)
router.post('/sync/:projectId', protect, allow('admin', 'manager'), async (req, res) => {
  const project = await Project.findOne({ _id: req.params.projectId, workspace: req.user.workspace });
  if (!project) throw httpError(404, 'Project not found');
  res.json(await syncRepo(project));
});

module.exports = router;
