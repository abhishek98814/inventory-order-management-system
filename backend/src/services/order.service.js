
const pool = require('../config/db');
const AppError = require('../utils/AppError');

const toCents = (price) => Math.round(Number(price) * 100);

// Merge duplicate products and sort by ID to reduce deadlock risk
const mergeItems = (items) => {
  const totals = new Map();

  for (const { productId, quantity } of items) {
    if (
      !Number.isInteger(productId) ||
      productId <= 0 ||
      !Number.isInteger(quantity) ||
      quantity <= 0
    ) {
      throw new AppError('Invalid product ID or quantity', 400);
    }

    const total = (totals.get(productId) || 0) + quantity;

    if (!Number.isSafeInteger(total)) {
      throw new AppError('Invalid total quantity', 400);
    }

    totals.set(productId, total);
  }

  return [...totals.entries()]
    .map(([productId, quantity]) => ({ productId, quantity }))
    .sort((a, b) => a.productId - b.productId);
};

// Check whether an order contains products owned by a wholesaler
const ownsItemInOrder = async (db, orderId, wholesalerId) => {
  const { rows } = await db.query(
    `SELECT 1
       FROM order_items oi
       JOIN products p ON p.id = oi.product_id
      WHERE oi.order_id = $1
        AND p.wholesaler_id = $2
      LIMIT 1`,
    [orderId, wholesalerId]
  );

  return rows.length > 0;
};

// Get a single order
const getById = async (orderId, user) => {
  const { rows } = await pool.query(
    `SELECT o.id, o.customer_id,
            u.name AS customer_name,
            u.email AS customer_email,
            o.status, o.total_amount,
            o.created_at, o.updated_at
       FROM orders o
       JOIN users u ON u.id = o.customer_id
      WHERE o.id = $1`,
    [orderId]
  );

  const order = rows[0];

  if (!order || (user.role === 'customer' && order.customer_id !== user.id)) {
    throw new AppError('Order not found', 404);
  }

  const scopeId = user.role === 'wholesaler' ? user.id : null;

  if (scopeId && !(await ownsItemInOrder(pool, orderId, scopeId))) {
    throw new AppError('Order not found', 404);
  }

  const { rows: items } = await pool.query(
    `SELECT oi.product_id, p.name, p.sku,
            oi.quantity, oi.unit_price
       FROM order_items oi
       JOIN products p ON p.id = oi.product_id
      WHERE oi.order_id = $1
        AND ($2::int IS NULL OR p.wholesaler_id = $2::int)
      ORDER BY oi.id`,
    [orderId, scopeId]
  );

  const itemsCents = items.reduce(
    (sum, item) => sum + toCents(item.unit_price) * item.quantity,
    0
  );

  return {
    ...order,
    items,
    items_total: (itemsCents / 100).toFixed(2),
  };
};

// List orders with pagination and role-based filtering
const list = async ({
  customerId,
  wholesalerId,
  status,
  page,
  limit,
}) => {
  const conditions = [];
  const params = [];
  let lineScope = '';

  if (customerId) {
    params.push(customerId);
    conditions.push(`o.customer_id = $${params.length}`);
  }

  if (wholesalerId) {
    params.push(wholesalerId);
    const ph = `$${params.length}`;

    conditions.push(
      `EXISTS (
        SELECT 1
          FROM order_items x
          JOIN products xp ON xp.id = x.product_id
         WHERE x.order_id = o.id
           AND xp.wholesaler_id = ${ph}
      )`
    );

    lineScope = `AND p.wholesaler_id = ${ph}`;
  }

  if (status) {
    params.push(status);
    conditions.push(`o.status = $${params.length}`);
  }

  const where = conditions.length
    ? `WHERE ${conditions.join(' AND ')}`
    : '';

  const count = await pool.query(
    `SELECT COUNT(*)::int AS total
       FROM orders o
       ${where}`,
    params
  );

  const dataParams = [...params, limit, (page - 1) * limit];

  const { rows } = await pool.query(
    `SELECT o.id, o.customer_id,
            u.name AS customer_name,
            o.status, o.total_amount,
            o.created_at, o.updated_at,

            (
              SELECT COALESCE(SUM(oi.quantity), 0)::int
                FROM order_items oi
                JOIN products p ON p.id = oi.product_id
               WHERE oi.order_id = o.id ${lineScope}
            ) AS item_count,

            (
              SELECT COALESCE(SUM(oi.quantity * oi.unit_price), 0)::float
                FROM order_items oi
                JOIN products p ON p.id = oi.product_id
               WHERE oi.order_id = o.id ${lineScope}
            ) AS items_total

       FROM orders o
       JOIN users u ON u.id = o.customer_id
       ${where}
      ORDER BY o.created_at DESC, o.id DESC
      LIMIT $${dataParams.length - 1}
      OFFSET $${dataParams.length}`,
    dataParams
  );

  return {
    orders: rows,
    pagination: {
      page,
      limit,
      total: count.rows[0].total,
    },
  };
};

// Place order using an atomic database transaction
const placeOrder = async (customerId, items) => {
  const merged = mergeItems(items);

  if (merged.length === 0) {
    throw new AppError('Order must contain at least one product', 400);
  }

  const client = await pool.connect();
  let orderId;

  try {
    await client.query('BEGIN');

    const { rows } = await client.query(
      `INSERT INTO orders (customer_id, total_amount)
       VALUES ($1, 0)
       RETURNING id`,
      [customerId]
    );

    orderId = rows[0].id;

    let totalCents = 0;

    for (const { productId, quantity } of merged) {
      // Atomic stock validation and decrement
      const result = await client.query(
        `UPDATE products
            SET stock_quantity = stock_quantity - $1,
                updated_at = NOW()
          WHERE id = $2
            AND is_active = true
            AND stock_quantity >= $1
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

      // Save historical product price
      await client.query(
        `INSERT INTO order_items
          (order_id, product_id, quantity, unit_price)
         VALUES ($1, $2, $3, $4)`,
        [orderId, productId, quantity, unitPrice]
      );

      // Record inventory movement
      await client.query(
        `INSERT INTO stock_movements
          (product_id, change, reason, user_id)
         VALUES ($1, $2, 'order', $3)`,
        [productId, -quantity, customerId]
      );
    }

    // Update final order amount
    await client.query(
      `UPDATE orders
          SET total_amount = $1,
              updated_at = NOW()
        WHERE id = $2`,
      [(totalCents / 100).toFixed(2), orderId]
    );

    // Clear customer's cart only after successful order processing
    await client.query(
      'DELETE FROM cart_items WHERE user_id = $1',
      [customerId]
    );

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  return getById(orderId, {
    id: customerId,
    role: 'customer',
  });
};

// Cancel order and restore inventory
const cancel = async (orderId, user) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const { rows } = await client.query(
      `SELECT id, customer_id, status
         FROM orders
        WHERE id = $1
        FOR UPDATE`,
      [orderId]
    );

    const order = rows[0];

    if (
      !order ||
      (user.role === 'customer' && order.customer_id !== user.id)
    ) {
      throw new AppError('Order not found', 404);
    }

    if (
      user.role === 'wholesaler' &&
      !(await ownsItemInOrder(client, orderId, user.id))
    ) {
      throw new AppError('Order not found', 404);
    }

    const cancellable =
      user.role === 'customer'
        ? ['pending']
        : ['pending', 'confirmed'];

    if (!cancellable.includes(order.status)) {
      throw new AppError(
        `An order that is ${order.status} cannot be cancelled`,
        409
      );
    }

    const { rows: items } = await client.query(
      `SELECT product_id, quantity
         FROM order_items
        WHERE order_id = $1
        ORDER BY product_id`,
      [orderId]
    );

    for (const { product_id, quantity } of items) {
      await client.query(
        `UPDATE products
            SET stock_quantity = stock_quantity + $1,
                updated_at = NOW()
          WHERE id = $2`,
        [quantity, product_id]
      );

      await client.query(
        `INSERT INTO stock_movements
          (product_id, change, reason, user_id)
         VALUES ($1, $2, 'cancel', $3)`,
        [product_id, quantity, user.id]
      );
    }

    await client.query(
      `UPDATE orders
          SET status = 'cancelled',
              updated_at = NOW()
        WHERE id = $1`,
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

// Allowed transitions: pending -> confirmed -> shipped
const REQUIRED_PREVIOUS = {
  confirmed: 'pending',
  shipped: 'confirmed',
};

const updateStatus = async (orderId, newStatus, user) => {
  if (!REQUIRED_PREVIOUS[newStatus]) {
    throw new AppError('Invalid order status transition', 400);
  }

  if (
    user.role === 'wholesaler' &&
    !(await ownsItemInOrder(pool, orderId, user.id))
  ) {
    throw new AppError('Order not found', 404);
  }

  const { rows } = await pool.query(
    `UPDATE orders
        SET status = $1,
            updated_at = NOW()
      WHERE id = $2
        AND status = $3
      RETURNING id`,
    [newStatus, orderId, REQUIRED_PREVIOUS[newStatus]]
  );

  if (rows.length === 0) {
    const exists = await pool.query(
      'SELECT status FROM orders WHERE id = $1',
      [orderId]
    );

    if (exists.rows.length === 0) {
      throw new AppError('Order not found', 404);
    }

    throw new AppError(
      `Cannot move an order from ${exists.rows[0].status} to ${newStatus}`,
      409
    );
  }

  return getById(orderId, user);
};

module.exports = {
  placeOrder,
  getById,
  list,
  cancel,
  updateStatus,
};
