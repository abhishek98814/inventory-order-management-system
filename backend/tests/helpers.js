const bcrypt = require('bcrypt');
const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/config/db');

const resetData = () =>
  pool.query(
    'TRUNCATE stock_movements, order_items, orders, products, users RESTART IDENTITY CASCADE'
  );

const createUser = async (role, email, password = 'Password123') => {
  const hash = await bcrypt.hash(password, 4); // low cost: tests only, keeps them fast
  const { rows } = await pool.query(
    'INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id',
    [`${role} user`, email, hash, role]
  );
  return { id: rows[0].id, email, password };
};

const login = async ({ email, password }) => {
  const res = await request(app).post('/api/auth/login').send({ email, password });
  return res.body.data.token;
};

const createProduct = async (wholesalerId, { sku, price = 10, stock = 5 }) => {
  const { rows } = await pool.query(
    `INSERT INTO products (name, sku, price, stock_quantity, wholesaler_id)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [`Product ${sku}`, sku, price, stock, wholesalerId]
  );
  return rows[0].id;
};

const getStock = async (productId) => {
  const { rows } = await pool.query('SELECT stock_quantity FROM products WHERE id = $1', [productId]);
  return rows[0].stock_quantity;
};

module.exports = { app, pool, resetData, createUser, login, createProduct, getStock };
