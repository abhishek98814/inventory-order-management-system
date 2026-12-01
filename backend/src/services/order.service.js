const pool = require('../config/db');
const AppError = require('../utils/AppError');

const toCents = (price) => Math.round(Number(price) * 100);

const mergeItems = (items) => {
  const totals = new Map();
  for (const { productId, quantity } of items) {
    totals.set(productId, (totals.get(productId) || 0) + quantity);
  }
  return [...totals.entries()]
    .map(([productId, quantity]) => ({ productId, quantity }))
    .sort((a, b) => a.productId - b.productId);
};

const getById = async (orderId, user) => {
  const { rows } = await pool.query(
    `SELECT id, customer_id, status, total_amount, created_at, updated_at
       FROM orders WHERE id = $1`,
    [orderId]
  );
  const order = rows[0];

  if (!order || (user.role === 'customer' && order.customer_id !== user.id)) {
    throw new AppError('Order not found', 404);
  }

  const { rows: items } = await pool.query(
    `SELECT oi.product_id, p.name, p.sku, oi.quantity, oi.unit_price
       FROM order_items oi
       JOIN products p ON p.id = oi.product_id
      WHERE oi.order_id = $1
      ORDER BY oi.id`,
    [orderId]
  );

  return { ...order, items };
};

const list = async ({ customerId, status, page, limit }) => {
  const conditions = [];
  const params = [];

  if (customerId) {
    params.push(customerId);
    conditions.push(`customer_id = $${params.length}`);
  }
  if (status) {
    params.push(status);
    conditions.push(`status = $${params.length}`);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const count = await pool.query(
    `SELECT COUNT(*)::int AS total FROM orders ${where}`,
    params
  );

  const dataParams = [...params, limit, (page - 1) * limit];
  const { rows } = await pool.query(
    `SELECT id, customer_id, status, total_amount, created_at, updated_at
       FROM orders ${where}
      ORDER BY created_at DESC
      LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams
  );

  return { orders: rows, pagination: { page, limit, total: count.rows[0].total } };
};

const placeOrder = async (customerId, items) => {
  const merged = mergeItems(items);
  const client = await pool.connect();
  let orderId;

  try {
    await client.query('BEGIN');

    const { rows } = await client.query(
      'INSERT INTO orders (customer_id, total_amount) VALUES ($1, 0) RETURNING id',
      [customerId]
    );
    orderId = rows[0].id;

    let totalCents = 0;

    for (const { productId, quantity } of merged) {
      const result = await client.query(
        `UPDATE products
            SET stock_quantity = stock_quantity - $1, updated_at = NOW()
          WHERE id = $2 AND is_active = true AND stock_quantity >= $1
          RETURNING price`,
        [quantity, productId]
      );

      if (result.rows.length === 0) {
        throw new AppError(
          `Product ${productId} is unavailable or has insufficient stock`,
          409
        );
      }

      const unitPrice = result.rows[0].price;
      totalCents += toCents(unitPrice) * quantity;

      await client.query(
        `INSERT INTO order_items (order_id, product_id, quantity, unit_price)
         VALUES ($1, $2, $3, $4)`,
        [orderId, productId, quantity, unitPrice]
      );

      await client.query(
        `INSERT INTO stock_movements (product_id, change, reason, user_id)
         VALUES ($1, $2, 'order', $3)`,
        [productId, -quantity, customerId]
      );
    }

    await client.query('UPDATE orders SET total_amount = $1 WHERE id = $2', [
      (totalCents / 100).toFixed(2),
      orderId,
    ]);

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK'); 
    throw err;
  } finally {
    client.release();
  }

  return getById(orderId, { id: customerId, role: 'customer' });
};

const cancel = async (orderId, user) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');


    const { rows } = await client.query(
      'SELECT id, customer_id, status FROM orders WHERE id = $1 FOR UPDATE',
      [orderId]
    );
    const order = rows[0];

    if (!order || (user.role === 'customer' && order.customer_id !== user.id)) {
      throw new AppError('Order not found', 404);
    }

    const cancellable = user.role === 'customer' ? ['pending'] : ['pending', 'confirmed'];
    if (!cancellable.includes(order.status)) {
      throw new AppError(`An order that is ${order.status} cannot be cancelled`, 409);
    }

    const { rows: items } = await client.query(
      'SELECT product_id, quantity FROM order_items WHERE order_id = $1 ORDER BY product_id',
      [orderId]
    );

    for (const { product_id, quantity } of items) {
      await client.query(
        `UPDATE products
            SET stock_quantity = stock_quantity + $1, updated_at = NOW()
          WHERE id = $2`,
        [quantity, product_id]
      );
      await client.query(
        `INSERT INTO stock_movements (product_id, change, reason, user_id)
         VALUES ($1, $2, 'cancel', $3)`,
        [product_id, quantity, user.id]
      );
    }

    await client.query(
      "UPDATE orders SET status = 'cancelled', updated_at = NOW() WHERE id = $1",
      [orderId]
    );

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  return getById(orderId, user);
};

const REQUIRED_PREVIOUS = { confirmed: 'pending', shipped: 'confirmed' };

const updateStatus = async (orderId, newStatus) => {
  const { rows } = await pool.query(
    `UPDATE orders SET status = $1, updated_at = NOW()
      WHERE id = $2 AND status = $3
      RETURNING id`,
    [newStatus, orderId, REQUIRED_PREVIOUS[newStatus]]
  );

  if (rows.length === 0) {
    const exists = await pool.query('SELECT status FROM orders WHERE id = $1', [orderId]);
    if (exists.rows.length === 0) throw new AppError('Order not found', 404);
    throw new AppError(
      `Cannot move an order from ${exists.rows[0].status} to ${newStatus}`,
      409
    );
  }

  return getById(orderId, { role: 'admin' });
};

module.exports = { placeOrder, getById, list, cancel, updateStatus };