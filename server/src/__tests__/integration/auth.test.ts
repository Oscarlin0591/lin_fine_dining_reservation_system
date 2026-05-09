import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../../app';
import db from '../../config/database';
import {
  seedTestData,
  TEST_GUEST_1_ID,
  HOST_EMAIL, HOST_PASSWORD,
  GUEST_1_EMAIL, GUEST_PASSWORD,
  LOCKED_EMAIL,
} from '../helpers/seed';

const JWT_SECRET = process.env.JWT_SECRET!;

beforeEach(() => seedTestData(db));

describe('POST /api/auth/register (US-001)', () => {
  it('201 — registers a new guest and returns token + user', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'New User',
      email: 'newuser@test.com',
      password: 'NewPass1!',
    });
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('token');
    expect(res.body.user.email).toBe('newuser@test.com');
    expect(res.body.user.role).toBe('guest');
    expect(res.body.user).not.toHaveProperty('password_hash');
  });

  it('409 — duplicate email returns conflict', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Dupe User',
      email: GUEST_1_EMAIL,
      password: 'NewPass1!',
    });
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/already exists/i);
  });

  it('400 — invalid password (missing uppercase) returns validation error', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Bad Pass',
      email: 'bad@test.com',
      password: 'nouppercase1!',
    });
    expect(res.status).toBe(400);
  });

  it('400 — invalid name (contains number) returns validation error', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'John123',
      email: 'john123@test.com',
      password: 'Valid1!xx',
    });
    expect(res.status).toBe(400);
  });

  it('400 — invalid email format returns validation error', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Valid Name',
      email: 'not-an-email',
      password: 'Valid1!xx',
    });
    expect(res.status).toBe(400);
  });
});

describe('POST /api/auth/login (US-002)', () => {
  it('200 — valid credentials return token and user', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: HOST_EMAIL,
      password: HOST_PASSWORD,
    });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('token');
    const payload = jwt.verify(res.body.token, JWT_SECRET) as { userId: string; role: string };
    expect(payload.role).toBe('host');
  });

  it('401 — wrong password returns unauthorized', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: GUEST_1_EMAIL,
      password: 'wrongpassword',
    });
    expect(res.status).toBe(401);
  });

  it('401 — non-existent email returns unauthorized', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'nobody@test.com',
      password: GUEST_PASSWORD,
    });
    expect(res.status).toBe(401);
  });

  it('423 — locked account returns 423 with minutes remaining (US-002)', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: LOCKED_EMAIL,
      password: GUEST_PASSWORD,
    });
    expect(res.status).toBe(423);
    expect(res.body.error).toMatch(/locked/i);
  });

  it('increments failed_login_attempts on wrong password', async () => {
    await request(app).post('/api/auth/login').send({
      email: GUEST_1_EMAIL,
      password: 'wrongpassword',
    });
    const row = db
      .prepare('SELECT failed_login_attempts FROM users WHERE email = ?')
      .get(GUEST_1_EMAIL) as { failed_login_attempts: number };
    expect(row.failed_login_attempts).toBe(1);
  });

  it('resets failed_login_attempts to 0 on successful login', async () => {
    db.prepare('UPDATE users SET failed_login_attempts = 3 WHERE email = ?').run(GUEST_1_EMAIL);
    await request(app).post('/api/auth/login').send({
      email: GUEST_1_EMAIL,
      password: GUEST_PASSWORD,
    });
    const row = db
      .prepare('SELECT failed_login_attempts FROM users WHERE email = ?')
      .get(GUEST_1_EMAIL) as { failed_login_attempts: number };
    expect(row.failed_login_attempts).toBe(0);
  });

  it('BVA — 4th consecutive failed attempt does NOT trigger lock (TC-015: just inside B2 boundary)', async () => {
    db.prepare('UPDATE users SET failed_login_attempts = 3 WHERE email = ?').run(GUEST_1_EMAIL);
    const res = await request(app).post('/api/auth/login').send({
      email: GUEST_1_EMAIL,
      password: 'wrongpassword',
    });
    expect(res.status).toBe(401);
    const row = db
      .prepare('SELECT failed_login_attempts, locked_until FROM users WHERE email = ?')
      .get(GUEST_1_EMAIL) as { failed_login_attempts: number; locked_until: number | null };
    expect(row.failed_login_attempts).toBe(4);
    expect(row.locked_until).toBeNull();
  });

  it('BVA — locks account on 5th consecutive failed attempt', async () => {
    db.prepare('UPDATE users SET failed_login_attempts = 4 WHERE email = ?').run(GUEST_1_EMAIL);
    const res = await request(app).post('/api/auth/login').send({
      email: GUEST_1_EMAIL,
      password: 'wrongpassword',
    });
    expect(res.status).toBe(423);
    const row = db
      .prepare('SELECT failed_login_attempts, locked_until FROM users WHERE email = ?')
      .get(GUEST_1_EMAIL) as { failed_login_attempts: number; locked_until: number | null };
    expect(row.failed_login_attempts).toBe(5);
    expect(row.locked_until).not.toBeNull();
    expect(row.locked_until!).toBeGreaterThan(Math.floor(Date.now() / 1000));
  });
});

describe('GET /api/auth/me', () => {
  it('200 — returns current user profile with valid JWT', async () => {
    const token = jwt.sign({ userId: TEST_GUEST_1_ID, role: 'guest' }, JWT_SECRET);
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.email).toBe(GUEST_1_EMAIL);
    expect(res.body).not.toHaveProperty('password_hash');
  });

  it('401 — no token returns unauthorized', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('401 — malformed token returns unauthorized', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.token.here');
    expect(res.status).toBe(401);
  });
});

describe('PUT /api/auth/me (US-003)', () => {
  it('200 — updates profile name and phone', async () => {
    const token = jwt.sign({ userId: TEST_GUEST_1_ID, role: 'guest' }, JWT_SECRET);
    const res = await request(app)
      .put('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Updated Name', phone: '555-1234' });
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Updated Name');
    expect(res.body.phone).toBe('555-1234');
  });

  it('400 — invalid phone format returns validation error', async () => {
    const token = jwt.sign({ userId: TEST_GUEST_1_ID, role: 'guest' }, JWT_SECRET);
    const res = await request(app)
      .put('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ phone: 'not-a-phone' });
    expect(res.status).toBe(400);
  });
});
