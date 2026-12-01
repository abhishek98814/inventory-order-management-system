const bcrypt = require('bcrypt');
const pool = require('../config/db');
const AppError = require('../utils/AppError');

const SALT_ROUNDS = 12;
const SAFE_COLUMNS = 'id, name, email, role, created_at'; // never password_hash

const list = async ({ role, page, limit }) => {
  const params = [];
  let where = '';

  if (role) {
    params.push(role);
    where = `WHERE role = $${params.length}`;
  }

  const count = await pool.query(
    `SELECT COUNT(*)::int AS total FROM users ${where}`,
    params
  );

  const dataParams = [...params, limit, (page - 1) * limit];
  const { rows } = await pool.query(
    `SELECT ${SAFE_COLUMNS} FROM users ${where}
      ORDER BY id
      LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams
  );

  return { users: rows, pagination: { page, limit, total: count.rows[0].total } };
};

const create = async ({ name, email, password, role }) => {
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const { rows } = await pool.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, $4)
     RETURNING ${SAFE_COLUMNS}`,
    [name, email, passwordHash, role]
  );
  return rows[0];
};

const updateRole = async (id, role, actingUser) => {
  if (id === actingUser.id) {
    throw new AppError('You cannot change your own role', 409);
  }

  const { rows } = await pool.query(
    `UPDATE users SET role = $1 WHERE id = $2 RETURNING ${SAFE_COLUMNS}`,
    [role, id]
  );
  if (rows.length === 0) throw new AppError('User not found', 404);
  return rows[0];
};

module.exports = { list, create, updateRole };
