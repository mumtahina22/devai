const express = require('express');
const User = require('../models/User');
const Workspace = require('../models/Workspace');
const { protect, allow } = require('../middleware/auth');
const httpError = require('../utils/httpError');

const router = express.Router();
router.use(protect);

// GET /api/team  -> workspace info + all members
router.get('/', async (req, res) => {
  const workspace = await Workspace.findById(req.user.workspace);
  const members = await User.find({ workspace: req.user.workspace }).sort('name');
  const canSeeCode = ['admin', 'manager'].includes(req.user.role);
  res.json({
    workspace: { id: workspace._id, name: workspace.name, inviteCode: canSeeCode ? workspace.inviteCode : undefined },
    members,
  });
});

// PATCH /api/team/:id/role  (admin)
router.patch('/:id/role', allow('admin'), async (req, res) => {
  const { role } = req.body;
  if (!['admin', 'manager', 'developer'].includes(role)) throw httpError(400, 'Invalid role');

  const member = await User.findOne({ _id: req.params.id, workspace: req.user.workspace });
  if (!member) throw httpError(404, 'Member not found');
  if (member._id.equals(req.user._id)) throw httpError(400, 'You cannot change your own role');

  member.role = role;
  await member.save();
  res.json(member);
});

module.exports = router;
