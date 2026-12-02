const jwt = require('jsonwebtoken');
const env = require('../config/env');
const pool = require('../config/db');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const authenticate = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    throw new AppError('Authentication required', 401);
  }

  let payload;
  try {
    payload = jwt.verify(header.split(' ')[1], env.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    throw new AppError('Invalid or expired token', 401);
  }

  // The database is the source of truth. The role inside the token is ignored,
  // so role changes and suspensions apply immediately.
  const { rows } = await pool.query(
    'SELECT id, role, status FROM users WHERE id = $1',
    [payload.id]
  );
  const user = rows[0];

  // 401 (not 403) so the frontend logs the person out
  if (!user || user.status !== 'active') {
    throw new AppError('Your account is not active', 401);
  }

  req.user = { id: user.id, role: user.role };
  next();
});

module.exports = authenticate;