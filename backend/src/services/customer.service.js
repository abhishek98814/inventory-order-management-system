const pool = require('../config/db');
const AppError = require('../utils/AppError');

const list = async ({ search, page, limit }) => {
  const params = [];
  let searchClause = '';

  if (search) {
    params.push(`%${search}%`);
    searchClause = `AND (u.name ILIKE $${params.length} OR u.email ILIKE $${params.length})`;
  }

  const count = await pool.query(
    `SELECT COUNT(*)::int AS total
       FROM users u
      WHERE u.role = 'customer' ${searchClause}`,
    params
  );

  const dataParams = [...params, limit, (page - 1) * limit];
  const { rows } = await pool.query(
    `SELECT u.id, u.name, u.email, u.created_at,
            COUNT(o.id)::int AS order_count,
            COALESCE(SUM(o.total_amount) FILTER (WHERE o.status <> 'cancelled'), 0) AS total_spent
       FROM users u
       LEFT JOIN orders o ON o.customer_id = u.id
      WHERE u.role = 'customer' ${searchClause}
      GROUP BY u.id
      ORDER BY u.id
      LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams
  );

  return { customers: rows, pagination: { page, limit, total: count.rows[0].total } };
};

const getById = async (id) => {
  // Explicit column list: password_hash is never selected
  const { rows } = await pool.query(
    `SELECT id, name, email, created_at
       FROM users
      WHERE id = $1 AND role = 'customer'`,
    [id]
  );
  if (rows.length === 0) throw new AppError('Customer not found', 404);

  const { rows: orders } = await pool.query(
    `SELECT id, status, total_amount, created_at
       FROM orders
      WHERE customer_id = $1
      ORDER BY created_at DESC
      LIMIT 50`,
    [id]
  );

  return { ...rows[0], orders };
};

module.exports = { list, getById };
