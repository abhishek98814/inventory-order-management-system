const bcrypt = require('bcrypt');
const pool = require('../config/db');

const SALT_ROUNDS = 12;

const users = [
  { key: 'admin', name: 'Admin User', email: 'admin@example.com', password: 'Admin@12345', role: 'admin' },
  { key: 'wholesaler', name: 'Wholesaler One', email: 'wholesaler@example.com', password: 'Wholesaler@12345', role: 'wholesaler' },
  { key: 'customer', name: 'Customer One', email: 'customer@example.com', password: 'Customer@12345', role: 'customer' },
];

const products = [
  { name: 'Wireless Mouse', sku: 'MOUSE-001', description: '2.4GHz wireless mouse', price: 15.99, stock: 100 },
  { name: 'Mechanical Keyboard', sku: 'KEYB-001', description: 'Blue switch keyboard', price: 49.5, stock: 50 },
  { name: 'USB-C Cable 1m', sku: 'CABLE-001', description: 'Fast charging cable', price: 6.25, stock: 200 },
  { name: 'Laptop Stand', sku: 'STAND-001', description: 'Adjustable aluminium stand', price: 29.99, stock: 5 },
];

const seed = async () => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const ids = {};
    for (const u of users) {
      const hash = await bcrypt.hash(u.password, SALT_ROUNDS);
      const { rows } = await client.query(
        `INSERT INTO users (name, email, password_hash, role)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
         RETURNING id`,
        [u.name, u.email, hash, u.role]
      );
      ids[u.key] = rows[0].id;
    }

    for (const p of products) {
      await client.query(
        `INSERT INTO products (name, sku, description, price, stock_quantity, wholesaler_id)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (sku) DO NOTHING`,
        [p.name, p.sku, p.description, p.price, p.stock, ids.wholesaler]
      );
    }

    await client.query('COMMIT');
    console.log('Seed complete.');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
};

seed();