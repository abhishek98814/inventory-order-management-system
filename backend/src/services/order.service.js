const pool = require('../config/db');
const AppError = require('../utils/AppError');

const toCents = (price) => Math.round(Number(price) * 100);

// Merge duplicate products and sort by id (prevents deadlocks)
const mergeItems = (items) => {
  const totals = new Map();
  for (const { productId, quantity } of items) {
    totals.set(productId, (totals.get(productId) || 0) + quantity);
  }
  return [...totals.entries()]
    .map(([productId, quantity]) => ({ productId, quantity }))
    .sort((a, b) => a.productId - b.productId);
};

// Does this order contain at least one product owned by this wholesaler?
const ownsItemInOrder = async (db, orderId, wholesalerId) => {
  const { rows } = await db.query(
    `SELECT 1
       FROM order_items oi
       JOIN products p ON p.id = oi.product_id
      WHERE oi.order_id = $1 AND p.wholesaler_id = $2
      LIMIT 1`,
    [orderId, wholesalerId]
  );
  return rows.length > 0;
};

const getById = async (orderId, user) => {
  const { rows } = await pool.query(
    `SELECT o.id, o.customer_id, u.name AS customer_name, u.email AS customer_email,
            o.status, o.total_amount, o.created_at, o.updated_at
       FROM orders o
       JOIN users u ON u.id = o.customer_id
      WHERE o.id = $1`,
    [orderId]
  );
  const order = rows[0];

  // A customer asking for someone else's order gets 404, same as a missing one,
  // so they can't learn that the order exists.
  if (!order || (user.role === 'customer' && order.customer_id !== user.id)) {
    throw new AppError('Order not found', 404);
  }

  // A wholesaler only sees orders (and lines) that contain their own products
  const scopeId = user.role === 'wholesaler' ? user.id : null;
  if (scopeId && !(await ownsItemInOrder(pool, orderId, scopeId))) {
    throw new AppError('Order not found', 404);
  }

  const { rows: items } = await pool.query(
    `SELECT oi.product_id, p.name, p.sku, oi.quantity, oi.unit_price
       FROM order_items oi
       JOIN products p ON p.id = oi.product_id
      WHERE oi.order_id = $1
        AND ($2::int IS NULL OR p.wholesaler_id = $2::int)
      ORDER BY oi.id`,
    [orderId, scopeId]
  );

  const itemsCents = items.reduce((sum, i) => sum + toCents(i.unit_price) * i.quantity, 0);

  return { ...order, items, items_total: (itemsCents / 100).toFixed(2) };
};

const list = async ({ customerId, wholesalerId, status, page, limit }) => {
  const conditions = [];
  const params = [];
  let lineScope = ''; // narrows item_count / items_total to the wholesaler's own lines

  // Columns are prefixed with "o." because users also has a "status" column
  if (customerId) {
    params.push(customerId);
    conditions.push(`o.customer_id = $${params.length}`);
  }
  if (wholesalerId) {
    params.push(wholesalerId);
    const ph = `$${params.length}`;
    conditions.push(
      `EXISTS (SELECT 1
                 FROM order_items x
                 JOIN products xp ON xp.id = x.product_id
                WHERE x.order_id = o.id AND xp.wholesaler_id = ${ph})`
    );
    lineScope = `AND p.wholesaler_id = ${ph}`;
  }
  if (status) {
    params.push(status);
    conditions.push(`o.status = $${params.length}`);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const count = await pool.query(
    `SELECT COUNT(*)::int AS total FROM orders o ${where}`,
    params
  );

  const dataParams = [...params, limit, (page - 1) * limit];
  const { rows } = await pool.query(
    `SELECT o.id, o.customer_id, u.name AS customer_name, o.status, o.total_amount,
            o.created_at, o.updated_at,
            (SELECT COALESCE(SUM(oi.quantity), 0)::int
               FROM order_items oi
               JOIN products p ON p.id = oi.product_id
              WHERE oi.order_id = o.id ${lineScope}) AS item_count,
            (SELECT COALESCE(SUM(oi.quantity * oi.unit_price), 0)::float
               FROM order_items oi
               JOIN products p ON p.id = oi.product_id
              WHERE oi.order_id = o.id ${lineScope}) AS items_total
       FROM orders o
       JOIN users u ON u.id = o.customer_id
       ${where}
      ORDER BY o.created_at DESC, o.id DESC
      LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams
  );

  return { orders: rows, pagination: { page, limit, total: count.rows[0].total } };
};

// THE KEY FUNCTION: the whole order succeeds, or nothing changes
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
      // Check AND decrement in ONE atomic statement.
      // Postgres locks the row during UPDATE, so simultaneous orders queue up
      // and the second one re-checks the already-reduced stock.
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

      // Price is saved on the order line so later price changes don't alter history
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
    await client.query('ROLLBACK'); // undoes every stock change made above
    throw err;
  } finally {
    client.release(); // always return the connection to the pool
  }

  return getById(orderId, { id: customerId, role: 'customer' });
};

const cancel = async (orderId, user) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // FOR UPDATE locks this order row. A double-click on "cancel" makes the
    // second request wait, then see status = 'cancelled' and get rejected,
    // so stock is never restored twice.
    const { rows } = await client.query(
      'SELECT id, customer_id, status FROM orders WHERE id = $1 FOR UPDATE',
      [orderId]
    );
    const order = rows[0];

    if (!order || (user.role === 'customer' && order.customer_id !== user.id)) {
      throw new AppError('Order not found', 404);
    }
    if (user.role === 'wholesaler' && !(await ownsItemInOrder(client, orderId, user.id))) {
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

// Allowed moves: pending -> confirmed -> shipped
const REQUIRED_PREVIOUS = { confirmed: 'pending', shipped: 'confirmed' };

const updateStatus = async (orderId, newStatus, user) => {
  if (user.role === 'wholesaler' && !(await ownsItemInOrder(pool, orderId, user.id))) {
    throw new AppError('Order not found', 404);
  }

  // One atomic statement: only updates if the order is currently in the right state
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

  return getById(orderId, user);
};

module.exports = { placeOrder, getById, list, cancel, updateStatus };