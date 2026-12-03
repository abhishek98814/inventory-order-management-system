const pool = require('../config/db');
const AppError = require('../utils/AppError');

const MAX_QTY = 999;

const assertQuantity = (q) => {
  if (!Number.isInteger(q) || q < 1 || q > MAX_QTY) {
    throw new AppError(`Quantity must be a whole number between 1 and ${MAX_QTY}`, 400);
  }
};


const getCart = async (userId) => {
  const { rows } = await pool.query(
    `SELECT ci.product_id AS "productId", p.name, p.sku, p.price,
            p.stock_quantity AS stock, ci.quantity
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
      WHERE ci.user_id = $1 AND p.is_active = TRUE
      ORDER BY ci.created_at, ci.product_id`,
    [userId]
  );
  return { items: rows };
};

// Add to the cart (adds to the existing quantity), capped at available stock
const addItem = async (userId, productId, quantity) => {
  assertQuantity(quantity);

  const { rows } = await pool.query(
    `INSERT INTO cart_items (user_id, product_id, quantity)
     SELECT $1::int, p.id, LEAST($3::int, p.stock_quantity)
       FROM products p
      WHERE p.id = $2::int AND p.is_active = TRUE AND p.stock_quantity > 0
     ON CONFLICT (user_id, product_id) DO UPDATE
       SET quantity = LEAST(
             cart_items.quantity + $3::int,
             (SELECT stock_quantity FROM products WHERE id = $2::int)
           ),
           updated_at = NOW()
     RETURNING product_id`,
    [userId, productId, quantity]
  );

  if (rows.length === 0) throw new AppError('Product is unavailable or out of stock', 409);
  return getCart(userId);
};

// Set an exact quantity (used by the quantity input), capped at available stock
const setQuantity = async (userId, productId, quantity) => {
  assertQuantity(quantity);

  const { rowCount } = await pool.query(
    `UPDATE cart_items ci
        SET quantity = GREATEST(1, LEAST($3::int, p.stock_quantity)), updated_at = NOW()
       FROM products p
      WHERE ci.user_id = $1 AND ci.product_id = $2 AND p.id = ci.product_id`,
    [userId, productId, quantity]
  );

  if (rowCount === 0) throw new AppError('Item is not in your cart', 404);
  return getCart(userId);
};

const removeItem = async (userId, productId) => {
  await pool.query('DELETE FROM cart_items WHERE user_id = $1 AND product_id = $2', [
    userId,
    productId,
  ]);
  return getCart(userId);
};

const clear = async (userId) => {
  await pool.query('DELETE FROM cart_items WHERE user_id = $1', [userId]);
  return { items: [] };
};

module.exports = { getCart, addItem, setQuantity, removeItem, clear };