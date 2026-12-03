const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const AppError = require('../utils/AppError');

const ROLES = ['admin', 'wholesaler', 'customer'];
const USER_STATUSES = ['pending', 'active', 'suspended'];
const LOW_STOCK = 10;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USER_COLUMNS = 'id, name, email, role, status, created_at';

/* ---------- Stats (shape matches the Overview page) ---------- */

const getStats = async () => {
  const [users, products, orders] = await Promise.all([
    pool.query(
      `SELECT
         COUNT(*)::int AS total,
         COUNT(*) FILTER (WHERE role = 'admin')::int AS admins,
         COUNT(*) FILTER (WHERE role = 'wholesaler' AND status = 'active')::int AS wholesalers,
         COUNT(*) FILTER (WHERE role = 'wholesaler' AND status = 'pending')::int AS pending_wholesalers,
         COUNT(*) FILTER (WHERE role = 'customer')::int AS customers,
         COUNT(*) FILTER (WHERE status = 'suspended')::int AS suspended
       FROM users`
    ),
    pool.query(
      `SELECT
         COUNT(*)::int AS total,
         COUNT(*) FILTER (WHERE is_active)::int AS active,
         COUNT(*) FILTER (WHERE NOT is_active)::int AS inactive,
         COUNT(*) FILTER (WHERE is_active AND stock_quantity > 0 AND stock_quantity <= $1)::int AS low_stock,
         COUNT(*) FILTER (WHERE is_active AND stock_quantity = 0)::int AS out_of_stock
       FROM products`,
      [LOW_STOCK]
    ),
    pool.query(
      `SELECT
         COUNT(*)::int AS total,
         COUNT(*) FILTER (WHERE status = 'pending')::int AS pending,
         COUNT(*) FILTER (WHERE status = 'confirmed')::int AS confirmed,
         COUNT(*) FILTER (WHERE status = 'shipped')::int AS shipped,
         COUNT(*) FILTER (WHERE status = 'cancelled')::int AS cancelled,
         COALESCE(SUM(total_amount) FILTER (WHERE status <> 'cancelled'), 0)::float AS revenue
       FROM orders`
    ),
  ]);

  return {
    users: users.rows[0],
    products: products.rows[0],
    orders: orders.rows[0],
  };
};

/* ---------- Users ---------- */

const listUsers = async ({ page, limit, search, role, status }) => {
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
  if (status && USER_STATUSES.includes(status)) {
    params.push(status);
    conditions.push(`status = $${params.length}`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const count = await pool.query(`SELECT COUNT(*)::int AS total FROM users ${where}`, params);

  const dataParams = [...params, limit, (page - 1) * limit];
  const { rows } = await pool.query(
    `SELECT ${USER_COLUMNS}
       FROM users ${where}
      ORDER BY (status = 'pending') DESC, id
      LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams
  );

  return { users: rows, pagination: { page, limit, total: count.rows[0].total } };
};

const createUser = async ({ name, email, password, role }) => {
  const cleanName = String(name || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();

  if (cleanName.length < 2 || cleanName.length > 100) {
    throw new AppError('Name must be 2 to 100 characters', 400);
  }
  if (!EMAIL_RE.test(cleanEmail) || cleanEmail.length > 255) {
    throw new AppError('Enter a valid email address', 400);
  }
  if (typeof password !== 'string' || password.length < 8 || password.length > 72) {
    throw new AppError('Password must be 8 to 72 characters', 400);
  }
  if (!ROLES.includes(role)) throw new AppError('Invalid role', 400);

  const passwordHash = await bcrypt.hash(password, 12);

  try {
    const { rows } = await pool.query(
      `INSERT INTO users (name, email, password_hash, role, status)
       VALUES ($1, $2, $3, $4, 'active')
       RETURNING ${USER_COLUMNS}`,
      [cleanName, cleanEmail, passwordHash, role]
    );
    return rows[0];
  } catch (err) {
    if (err.code === '23505') throw new AppError('Email is already in use', 409);
    throw err;
  }
};

const updateRole = async (id, role, actor) => {
  if (!ROLES.includes(role)) throw new AppError('Invalid role', 400);
  if (id === actor.id) throw new AppError('You cannot change your own role', 400);

  const { rows } = await pool.query(
    `UPDATE users SET role = $1 WHERE id = $2 RETURNING ${USER_COLUMNS}`,
    [role, id]
  );
  if (rows.length === 0) throw new AppError('User not found', 404);
  return rows[0];
};

// Approve / reject / suspend / reactivate. "Approve" = status "active".
const updateStatus = async (id, status, actor) => {
  if (!['active', 'suspended'].includes(status)) throw new AppError('Invalid status', 400);
  if (id === actor.id) throw new AppError('You cannot change your own status', 400);

  const { rows } = await pool.query(
    `UPDATE users SET status = $1 WHERE id = $2 RETURNING ${USER_COLUMNS}`,
    [status, id]
  );
  if (rows.length === 0) throw new AppError('User not found', 404);
  return rows[0];
};

/* ---------- Products (moderation) ---------- */

const listProducts = async ({ page, limit, search, status }) => {
  const conditions = [];
  const params = [];

  if (search) {
    params.push(`%${search}%`);
    conditions.push(`(p.name ILIKE $${params.length} OR p.sku ILIKE $${params.length})`);
  }
  if (status === 'active') conditions.push('p.is_active = TRUE');
  if (status === 'inactive') conditions.push('p.is_active = FALSE');

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const count = await pool.query(`SELECT COUNT(*)::int AS total FROM products p ${where}`, params);

  const dataParams = [...params, limit, (page - 1) * limit];
  const { rows } = await pool.query(
    `SELECT p.id, p.name, p.sku, p.price, p.stock_quantity, p.is_active, p.image_url,
            p.wholesaler_id, u.name AS wholesaler_name
       FROM products p
       LEFT JOIN users u ON u.id = p.wholesaler_id
       ${where}
      ORDER BY p.id DESC
      LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams
  );

  return { products: rows, pagination: { page, limit, total: count.rows[0].total } };
};

const setProductActive = async (id, isActive) => {
  if (typeof isActive !== 'boolean') throw new AppError('isActive must be true or false', 400);

  const { rows } = await pool.query(
    `UPDATE products SET is_active = $1, updated_at = NOW()
      WHERE id = $2
      RETURNING id, name, is_active`,
    [isActive, id]
  );
  if (rows.length === 0) throw new AppError('Product not found', 404);
  return rows[0];
};

module.exports = {
  getStats,
  listUsers,
  createUser,
  updateRole,
  updateStatus,
  listProducts,
  setProductActive,
};