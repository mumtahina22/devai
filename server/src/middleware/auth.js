const jwt = require('jsonwebtoken');
const User = require('../models/User');
const httpError = require('../utils/httpError');

// protect: the request must carry a valid "Authorization: Bearer <token>" header
exports.protect = async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw httpError(401, 'Please log in');

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw httpError(401, 'Invalid or expired token');
  }

  const user = await User.findById(payload.id);
  if (!user) throw httpError(401, 'User no longer exists');
  req.user = user;
  next();
};

// allow('admin', 'manager'): only these roles may continue
exports.allow = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) throw httpError(403, 'You do not have permission to do this');
  next();
};
