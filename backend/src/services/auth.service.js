const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const env = require('../config/env');
const AppError = require('../utils/AppError');
const { saveImage, deleteImage } = require('../utils/imageStorage');

const SALT_ROUNDS = 12;
const PUBLIC_COLUMNS = 'id, name, email, role, avatar_url, created_at';

const signToken = (user) =>
  jwt.sign({ id: user.id, role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });

const register = async ({ name, email, password, accountType }) => {
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  // Only these two outcomes exist. Admin can never be chosen here.
  const isWholesaler = accountType === 'wholesaler';
  const role = isWholesaler ? 'wholesaler' : 'customer';
  const status = isWholesaler ? 'pending' : 'active';

  // A duplicate email throws Postgres error 23505, which the error handler turns into 409
  const { rows } = await pool.query(
    `INSERT INTO users (name, email, password_hash, role, status)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING ${PUBLIC_COLUMNS}`,
    [name, email, passwordHash, role, status]
  );
  const user = rows[0];

  // A pending wholesaler gets no token. They can log in once an admin approves them.
  if (status === 'pending') return { user, pending: true };

  return { user, token: signToken(user) };
};

const login = async ({ email, password }) => {
  const { rows } = await pool.query(
    `SELECT ${PUBLIC_COLUMNS}, status, password_hash FROM users WHERE email = $1`,
    [email]
  );
  const user = rows[0];

  const passwordMatches = user && (await bcrypt.compare(password, user.password_hash));
  if (!passwordMatches) {
    // Same message for "no such email" and "wrong password"
    throw new AppError('Invalid email or password', 401);
  }

  // The status is only revealed after the password is correct,
  // so this can't be used to find out which emails are registered.
  if (user.status === 'pending') {
    throw new AppError('Your wholesaler account is waiting for admin approval', 403);
  }
  if (user.status === 'suspended') {
    throw new AppError('This account has been suspended. Please contact an admin', 403);
  }

  delete user.password_hash;
  delete user.status;
  return { user, token: signToken(user) };
};

const getProfile = async (userId) => {
  const { rows } = await pool.query(
    `SELECT ${PUBLIC_COLUMNS} FROM users WHERE id = $1`,
    [userId]
  );
  if (rows.length === 0) throw new AppError('User not found', 404);
  return rows[0];
};

const setAvatar = async (userId, file) => {
  const { rows: before } = await pool.query('SELECT avatar_url FROM users WHERE id = $1', [userId]);
  if (before.length === 0) throw new AppError('User not found', 404);

  const avatarUrl = await saveImage('avatars', file);

  try {
    const { rows } = await pool.query(
      `UPDATE users SET avatar_url = $1 WHERE id = $2 RETURNING ${PUBLIC_COLUMNS}`,
      [avatarUrl, userId]
    );
    await deleteImage(before[0].avatar_url);
    return rows[0];
  } catch (err) {
    await deleteImage(avatarUrl);
    throw err;
  }
};

module.exports = { register, login, getProfile, setAvatar };