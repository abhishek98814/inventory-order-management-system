const request = require('supertest');
const { app, pool, resetData, createUser } = require('./helpers');

beforeAll(resetData);
afterAll(() => pool.end());

describe('authentication', () => {
  test('register always creates a customer, even if a role is sent', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Eve', email: 'eve@test.com', password: 'Password123', role: 'admin' });

    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe('customer');
    expect(res.body.data.user.password_hash).toBeUndefined();
  });

  test('registering the same email twice returns 409', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Eve', email: 'eve@test.com', password: 'Password123' });
    expect(res.status).toBe(409);
  });

  test('weak password is rejected with 400', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Bob', email: 'bob@test.com', password: '123' });
    expect(res.status).toBe(400);
  });

  test('login succeeds and returns a token', async () => {
    const user = await createUser('customer', 'login@test.com');
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: user.email, password: user.password });

    expect(res.status).toBe(200);
    expect(res.body.data.token).toEqual(expect.any(String));
    expect(res.body.data.user.password_hash).toBeUndefined();
  });

  test('wrong password and unknown email give the same 401 message', async () => {
    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: 'login@test.com', password: 'WrongPassword1' });
    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@test.com', password: 'WrongPassword1' });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body.message).toBe(unknownEmail.body.message);
  });

  test('protected route without a token returns 401', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  test('a tampered token is rejected', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer not.a.real.token');
    expect(res.status).toBe(401);
  });
});
