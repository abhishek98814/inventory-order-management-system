const pool = require('../config/db');
const AppError = require('../utils/AppError');

const ROLES = ['admin', 'wholesaler', 'customer'];
const LOW_STOCK = 10;

const getStats = async () => {
  const [users, products, orders] = await Promise.all([
    pool.query('SELECT role, COUNT(*)::int AS count FROM users GROUP BY role'),
    pool.query(
      `SELECT
         COUNT(*) FILTER (WHERE is_active)::int AS active,
         COUNT(*) FILTER (WHERE is_active AND stock_quantity > 0 AND stock_quantity <= $1)::int AS low_stock,
         COUNT(*) FILTER (WHERE is_active AND stock_quantity = 0)::int AS out_of_stock
       FROM products`,
      [LOW_STOCK]
    ),
    pool.query(
      `SELECT status, COUNT(*)::int AS count, COALESCE(SUM(total_amount), 0)::float AS amount
         FROM orders GROUP BY status`
    ),
  ]);

  const usersByRole = { admin: 0, wholesaler: 0, customer: 0 };
  users.rows.forEach((r) => { usersByRole[r.role] = r.count; });

  const ordersByStatus = { pending: 0, confirmed: 0, shipped: 0, cancelled: 0 };
  let revenue = 0;
  orders.rows.forEach((r) => {
    ordersByStatus[r.status] = r.count;
    if (r.status !== 'cancelled') revenue += r.amount;
  });

  return {
    users: { total: Object.values(usersByRole).reduce((a, b) => a + b, 0), byRole: usersByRole },
    products: products.rows[0],
    orders: {
      total: Object.values(ordersByStatus).reduce((a, b) => a + b, 0),
      byStatus: ordersByStatus,
      revenue,
    },
  };
};

const listUsers = async ({ page, limit, search, role }) => {
  const conditions = [];
  const params = [];

  if (search) {
    params.push(`%${search}%`);
    conditions.push(`(name ILIKE $${params.length} OR email ILIKE $${params.length})`);
  }
  if (role && ROLES.includes(role)) {
    params.push(role);
    conditions.push(`role = $${params.length}`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const count = await pool.query(`SELECT COUNT(*)::int AS total FROM users ${where}`, params);

  const dataParams = [...params, limit, (page - 1) * limit];
  const { rows } = await pool.query(
    `SELECT id, name, email, role, created_at
       FROM users ${where}
      ORDER BY id
      LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams
  );

  return { users: rows, pagination: { page, limit, total: count.rows[0].total } };
};

const updateRole = async (id, role, actor) => {
  if (!ROLES.includes(role)) throw new AppError('Invalid role', 400);
  if (id === actor.id) throw new AppError('You cannot change your own role', 400);

  const { rows } = await pool.query(
    'UPDATE users SET role = $1 WHERE id = $2 RETURNING id, name, email, role, created_at',
    [role, id]
  );
  if (rows.length === 0) throw new AppError('User not found', 404);
  return rows[0];
};

module.exports = { getStats, listUsers, updateRole };