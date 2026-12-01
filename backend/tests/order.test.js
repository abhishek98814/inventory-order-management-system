const request = require('supertest');
const { app, pool, resetData, createUser, login, createProduct, getStock } = require('./helpers');

let wholesaler, customer, other;
let wToken, cToken, oToken;

const auth = (token) => ({ Authorization: `Bearer ${token}` });
const placeOrder = (token, items) =>
  request(app).post('/api/orders').set(auth(token)).send({ items });

beforeAll(async () => {
  await resetData();
  wholesaler = await createUser('wholesaler', 'w@test.com');
  customer = await createUser('customer', 'c@test.com');
  other = await createUser('customer', 'o@test.com');
  wToken = await login(wholesaler);
  cToken = await login(customer);
  oToken = await login(other);
});

afterAll(() => pool.end());

describe('order placement', () => {
  test('server calculates the total and reduces stock; a client-sent price is ignored', async () => {
    const p1 = await createProduct(wholesaler.id, { sku: 'P-1', price: 10, stock: 10 });
    const p2 = await createProduct(wholesaler.id, { sku: 'P-2', price: 6.25, stock: 10 });

    const res = await placeOrder(cToken, [
      { productId: p1, quantity: 2, price: 0.01 }, // fake price must be stripped
      { productId: p2, quantity: 1 },
    ]);

    expect(res.status).toBe(201);
    expect(res.body.data.order.total_amount).toBe('26.25'); // 10*2 + 6.25
    expect(res.body.data.order.items).toHaveLength(2);
    expect(await getStock(p1)).toBe(8);
    expect(await getStock(p2)).toBe(9);
  });

  test('wholesaler cannot place an order (403)', async () => {
    const p = await createProduct(wholesaler.id, { sku: 'P-3', stock: 5 });
    const res = await placeOrder(wToken, [{ productId: p, quantity: 1 }]);
    expect(res.status).toBe(403);
  });

  test('insufficient stock returns 409 and rolls back the WHOLE order', async () => {
    const plenty = await createProduct(wholesaler.id, { sku: 'P-4', stock: 10 });
    const scarce = await createProduct(wholesaler.id, { sku: 'P-5', stock: 1 });

    // plenty has the lower id, so it is decremented first, then scarce fails
    const res = await placeOrder(cToken, [
      { productId: plenty, quantity: 3 },
      { productId: scarce, quantity: 5 },
    ]);

    expect(res.status).toBe(409);
    expect(await getStock(plenty)).toBe(10); // rolled back
    expect(await getStock(scarce)).toBe(1);

    const { rows } = await pool.query(
      'SELECT COUNT(*)::int AS n FROM order_items WHERE product_id = ANY($1)',
      [[plenty, scarce]]
    );
    expect(rows[0].n).toBe(0);
  });

  test('inactive product cannot be ordered', async () => {
    const p = await createProduct(wholesaler.id, { sku: 'P-6', stock: 5 });
    await pool.query('UPDATE products SET is_active = false WHERE id = $1', [p]);

    const res = await placeOrder(cToken, [{ productId: p, quantity: 1 }]);
    expect(res.status).toBe(409);
  });

  test('invalid quantity is rejected with 400', async () => {
    const p = await createProduct(wholesaler.id, { sku: 'P-7', stock: 5 });
    const res = await placeOrder(cToken, [{ productId: p, quantity: -1 }]);
    expect(res.status).toBe(400);
  });
});

describe('order access and cancellation', () => {
  let orderId, productId;

  beforeAll(async () => {
    productId = await createProduct(wholesaler.id, { sku: 'C-1', stock: 10 });
    const res = await placeOrder(cToken, [{ productId, quantity: 4 }]);
    orderId = res.body.data.order.id;
  });

  test('a customer cannot see another customer order (404)', async () => {
    const res = await request(app).get(`/api/orders/${orderId}`).set(auth(oToken));
    expect(res.status).toBe(404);
  });

  test('owner can see their order, and /my lists only their own', async () => {
    const one = await request(app).get(`/api/orders/${orderId}`).set(auth(cToken));
    expect(one.status).toBe(200);

    const mine = await request(app).get('/api/orders/my').set(auth(oToken));
    expect(mine.body.data.orders.every((o) => o.customer_id === other.id)).toBe(true);
  });

  test('a customer cannot list all orders (403)', async () => {
    const res = await request(app).get('/api/orders').set(auth(cToken));
    expect(res.status).toBe(403);
  });

  test('another customer cannot cancel it (404)', async () => {
    const res = await request(app).patch(`/api/orders/${orderId}/cancel`).set(auth(oToken));
    expect(res.status).toBe(404);
    expect(await getStock(productId)).toBe(6);
  });

  test('cancel restores stock, and cancelling twice does not restore it twice', async () => {
    expect(await getStock(productId)).toBe(6);

    const first = await request(app).patch(`/api/orders/${orderId}/cancel`).set(auth(cToken));
    expect(first.status).toBe(200);
    expect(first.body.data.order.status).toBe('cancelled');
    expect(await getStock(productId)).toBe(10);

    const second = await request(app).patch(`/api/orders/${orderId}/cancel`).set(auth(cToken));
    expect(second.status).toBe(409);
    expect(await getStock(productId)).toBe(10);
  });

  test('status must follow pending -> confirmed -> shipped', async () => {
    const res = await placeOrder(cToken, [{ productId, quantity: 1 }]);
    const id = res.body.data.order.id;

    const skip = await request(app)
      .patch(`/api/orders/${id}/status`).set(auth(wToken)).send({ status: 'shipped' });
    expect(skip.status).toBe(409);

    const confirm = await request(app)
      .patch(`/api/orders/${id}/status`).set(auth(wToken)).send({ status: 'confirmed' });
    expect(confirm.status).toBe(200);

    const asCustomer = await request(app)
      .patch(`/api/orders/${id}/status`).set(auth(cToken)).send({ status: 'shipped' });
    expect(asCustomer.status).toBe(403);
  });
});

describe('concurrency (synchronised ordering)', () => {
  test('10 simultaneous orders for 5 units: exactly 5 succeed and stock ends at 0', async () => {
    const pid = await createProduct(wholesaler.id, { sku: 'RACE-1', price: 10, stock: 5 });

    const results = await Promise.all(
      Array.from({ length: 10 }, () => placeOrder(cToken, [{ productId: pid, quantity: 1 }]))
    );
    const statuses = results.map((r) => r.status);

    expect(statuses.filter((s) => s === 201)).toHaveLength(5);
    expect(statuses.filter((s) => s === 409)).toHaveLength(5);
    expect(await getStock(pid)).toBe(0);

    const { rows } = await pool.query(
      'SELECT COUNT(*)::int AS n FROM order_items WHERE product_id = $1',
      [pid]
    );
    expect(rows[0].n).toBe(5);
  });

  test('orders listing the same products in opposite order do not deadlock', async () => {
    const a = await createProduct(wholesaler.id, { sku: 'DL-A', stock: 100 });
    const b = await createProduct(wholesaler.id, { sku: 'DL-B', stock: 100 });

    const results = await Promise.all(
      Array.from({ length: 10 }, (_, i) =>
        placeOrder(
          cToken,
          i % 2 === 0
            ? [{ productId: a, quantity: 1 }, { productId: b, quantity: 1 }]
            : [{ productId: b, quantity: 1 }, { productId: a, quantity: 1 }]
        )
      )
    );

    expect(results.every((r) => r.status === 201)).toBe(true);
    expect(await getStock(a)).toBe(90);
    expect(await getStock(b)).toBe(90);
  });
});
