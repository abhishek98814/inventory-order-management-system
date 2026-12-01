const request = require('supertest');
const { app, pool, resetData, createUser, login, createProduct, getStock } = require('./helpers');

let wholesalerA, wholesalerB, customer;
let tokenA, tokenB, tokenC;

const auth = (token) => ({ Authorization: `Bearer ${token}` });

beforeAll(async () => {
  await resetData();
  wholesalerA = await createUser('wholesaler', 'wa@test.com');
  wholesalerB = await createUser('wholesaler', 'wb@test.com');
  customer = await createUser('customer', 'c@test.com');
  tokenA = await login(wholesalerA);
  tokenB = await login(wholesalerB);
  tokenC = await login(customer);
});

afterAll(() => pool.end());

describe('products and permissions', () => {
  test('no token returns 401', async () => {
    const res = await request(app).get('/api/products');
    expect(res.status).toBe(401);
  });

  test('customer can browse products', async () => {
    const res = await request(app).get('/api/products').set(auth(tokenC));
    expect(res.status).toBe(200);
  });

  test('customer cannot create a product (403)', async () => {
    const res = await request(app)
      .post('/api/products')
      .set(auth(tokenC))
      .send({ name: 'Hack', sku: 'HACK-1', price: 1, stockQuantity: 1 });
    expect(res.status).toBe(403);
  });

  test('wholesaler creates a product and the SKU is uppercased', async () => {
    const res = await request(app)
      .post('/api/products')
      .set(auth(tokenA))
      .send({ name: 'Webcam', sku: 'cam-1', price: 39.9, stockQuantity: 20 });

    expect(res.status).toBe(201);
    expect(res.body.data.product.sku).toBe('CAM-1');
    expect(res.body.data.product.wholesaler_id).toBe(wholesalerA.id);
  });

  test('duplicate SKU returns 409', async () => {
    const res = await request(app)
      .post('/api/products')
      .set(auth(tokenA))
      .send({ name: 'Webcam 2', sku: 'CAM-1', price: 39.9, stockQuantity: 20 });
    expect(res.status).toBe(409);
  });

  test('a wholesaler cannot modify another wholesaler product (403)', async () => {
    const id = await createProduct(wholesalerA.id, { sku: 'OWN-1', stock: 10 });

    const res = await request(app)
      .patch(`/api/products/${id}/stock`)
      .set(auth(tokenB))
      .send({ change: 5 });

    expect(res.status).toBe(403);
    expect(await getStock(id)).toBe(10);
  });

  test('stock cannot be adjusted below zero (409) and is unchanged', async () => {
    const id = await createProduct(wholesalerA.id, { sku: 'LOW-1', stock: 3 });

    const res = await request(app)
      .patch(`/api/products/${id}/stock`)
      .set(auth(tokenA))
      .send({ change: -10 });

    expect(res.status).toBe(409);
    expect(await getStock(id)).toBe(3);
  });

  test('stock adjustment is applied and written to the audit log', async () => {
    const id = await createProduct(wholesalerA.id, { sku: 'ADJ-1', stock: 3 });

    const res = await request(app)
      .patch(`/api/products/${id}/stock`)
      .set(auth(tokenA))
      .send({ change: 7 });

    expect(res.status).toBe(200);
    expect(await getStock(id)).toBe(10);

    const { rows } = await pool.query(
      'SELECT change, reason FROM stock_movements WHERE product_id = $1',
      [id]
    );
    expect(rows).toEqual([{ change: 7, reason: 'manual_update' }]);
  });

  test('soft-deleted product is hidden from customers', async () => {
    const id = await createProduct(wholesalerA.id, { sku: 'DEL-1', stock: 3 });

    const del = await request(app).delete(`/api/products/${id}`).set(auth(tokenA));
    expect(del.status).toBe(204);

    const res = await request(app).get(`/api/products/${id}`).set(auth(tokenC));
    expect(res.status).toBe(404);
  });

  test('invalid id returns 400', async () => {
    const res = await request(app).get('/api/products/abc').set(auth(tokenC));
    expect(res.status).toBe(400);
  });
});
