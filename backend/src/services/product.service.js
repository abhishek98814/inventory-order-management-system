const pool = require('../config/db');
const AppError = require('../utils/AppError');

const COLUMNS =
  'id, name, sku, description, price, stock_quantity, wholesaler_id, is_active, created_at, updated_at';

const isStaff = (user) => user.role === 'admin' || user.role === 'wholesaler';

const assertCanModify = async (productId, user) => {
  const { rows } = await pool.query(
    'SELECT wholesaler_id FROM products WHERE id = $1',
    [productId]
  );
  if (rows.length === 0) throw new AppError('Product not found', 404);

  if (user.role !== 'admin' && rows[0].wholesaler_id !== user.id) {
    throw new AppError('You can only modify your own products', 403);
  }
};

const list = async ({ user, page, limit, search }) => {
  const conditions = [];
  const params = [];

  if (!isStaff(user)) conditions.push('is_active = true');

  if (search) {
    params.push(`%${search}%`);
    conditions.push(`(name ILIKE $${params.length} OR sku ILIKE $${params.length})`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const countResult = await pool.query(
    `SELECT COUNT(*)::int AS total FROM products ${where}`,
    params
  );

  const offset = (page - 1) * limit;
  const dataParams = [...params, limit, offset];
  const { rows } = await pool.query(
    `SELECT ${COLUMNS} FROM products ${where}
     ORDER BY id
     LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams
  );

  return {
    products: rows,
    pagination: { page, limit, total: countResult.rows[0].total },
  };
};

const getById = async (id, user) => {
  const { rows } = await pool.query(
    `SELECT ${COLUMNS} FROM products WHERE id = $1`,
    [id]
  );
  const product = rows[0];

  if (!product || (!product.is_active && !isStaff(user))) {
    throw new AppError('Product not found', 404);
  }
  return product;
};

const create = async (data, user) => {
  const { rows } = await pool.query(
    `INSERT INTO products (name, sku, description, price, stock_quantity, wholesaler_id)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING ${COLUMNS}`,
    [data.name, data.sku, data.description || null, data.price, data.stockQuantity, user.id]
  );
  return rows[0];
};

const update = async (id, data, user) => {
  await assertCanModify(id, user);

  const { rows } = await pool.query(
    `UPDATE products
        SET name = $1, sku = $2, description = $3, price = $4,
            stock_quantity = $5, updated_at = NOW()
      WHERE id = $6
      RETURNING ${COLUMNS}`,
    [data.name, data.sku, data.description || null, data.price, data.stockQuantity, id]
  );
  return rows[0];
};

const remove = async (id, user) => {
  await assertCanModify(id, user);
  await pool.query(
    'UPDATE products SET is_active = false, updated_at = NOW() WHERE id = $1',
    [id]
  );
};

const adjustStock = async (id, change, user) => {
  await assertCanModify(id, user);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows } = await client.query(
      `UPDATE products
          SET stock_quantity = stock_quantity + $1, updated_at = NOW()
        WHERE id = $2
        RETURNING ${COLUMNS}`,
      [change, id]
    );

    await client.query(
      `INSERT INTO stock_movements (product_id, change, reason, user_id)
       VALUES ($1, $2, 'manual_update', $3)`,
      [id, change, user.id]
    );

    await client.query('COMMIT');
    return rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23514') {
      throw new AppError('Stock cannot go below zero', 409);
    }
    throw err;
  } finally {
    client.release();
  }
};

const stockHistory = async (id, user, { page, limit }) => {
  await assertCanModify(id, user); 

  const { rows } = await pool.query(
    `SELECT sm.id, sm.change, sm.reason, sm.user_id, u.name AS user_name, sm.created_at
       FROM stock_movements sm
       LEFT JOIN users u ON u.id = sm.user_id
      WHERE sm.product_id = $1
      ORDER BY sm.created_at DESC, sm.id DESC
      LIMIT $2 OFFSET $3`,
    [id, limit, (page - 1) * limit]
  );
  return { movements: rows, pagination: { page, limit } };
};

module.exports = { list, getById, create, update, remove, adjustStock, stockHistory };

