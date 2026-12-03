const express = require('express');
const { protect, allow } = require('../middleware/auth');

const router = express.Router();

// Example of a role-protected route: only admins get in.
router.get('/ping', protect, allow('admin'), (req, res) => {
  res.json({ message: `Hello admin ${req.user.name}` });
});

module.exports = router;
