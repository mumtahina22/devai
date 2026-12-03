const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const httpError = require('../utils/httpError');

const router = express.Router();

const signToken = (user) => jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });

async function formatUser(user) {
  return { id: user._id, name: user.name, email: user.email, role: user.role };
}

// POST /api/auth/register
router.post('/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) throw httpError(400, 'Name, email and password are required');
  if (String(password).length < 6) throw httpError(400, 'Password must be at least 6 characters');

  const exists = await User.findOne({ email: String(email).toLowerCase() });
  if (exists) throw httpError(409, 'This email is already registered');

  // v0.3 adds workspaces: the person who registers becomes the admin of a new workspace
  const user = await User.create({ name, email, password, role: 'admin' });
  res.status(201).json({ token: signToken(user), user: await formatUser(user) });
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw httpError(400, 'Email and password are required');

  const user = await User.findOne({ email: String(email).toLowerCase() }).select('+password');
  // Same message for both cases so attackers cannot discover which emails exist
  if (!user || !(await user.checkPassword(password))) throw httpError(401, 'Wrong email or password');

  res.json({ token: signToken(user), user: await formatUser(user) });
});

// GET /api/auth/me
router.get('/me', protect, async (req, res) => {
  res.json({ user: await formatUser(req.user) });
});

module.exports = router;
module.exports.formatUser = formatUser;
