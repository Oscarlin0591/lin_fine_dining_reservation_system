import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../../app';
import db from '../../config/database';
import {
  seedTestData,
  TEST_HOST_ID,
  TEST_GUEST_1_ID,
  TABLE_IDS,
  FUTURE_DATE,
  FUTURE_DATE_2,
  RES_CONFIRMED_ID,
} from '../helpers/seed';

const JWT_SECRET = process.env.JWT_SECRET!;
const hostToken = () => jwt.sign({ userId: TEST_HOST_ID, role: 'host' }, JWT_SECRET);
const guestToken = () => jwt.sign({ userId: TEST_GUEST_1_ID, role: 'guest' }, JWT_SECRET);
const expiredToken = jwt.sign({ userId: TEST_GUEST_1_ID, role: 'guest' }, JWT_SECRET, {
  expiresIn: '-1s',
});

beforeEach(() => seedTestData(db));

describe('Authentication guard — no token (US-012)', () => {
  it('GET /api/auth/me without token → 401', async () => {
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
  });

  it('POST /api/reservations without token → 401', async () => {
    const res = await request(app).post('/api/reservations').send({
      table_id: TABLE_IDS.t3, date: FUTURE_DATE_2, time: '17:00', party_size: 2,
    });
    expect(res.status).toBe(401);
  });

  it('GET /api/reservations/my without token → 401', async () => {
    expect((await request(app).get('/api/reservations/my')).status).toBe(401);
  });

  it('GET /api/host/reservations/daily without token → 401', async () => {
    expect(
      (await request(app).get('/api/host/reservations/daily').query({ date: FUTURE_DATE })).status
    ).toBe(401);
  });

  it('expired JWT token → 401', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`);
    expect(res.status).toBe(401);
  });
});

describe('Role enforcement — guest accessing host-only routes (US-012)', () => {
  it('GET /api/host/reservations/daily as guest → 403', async () => {
    const res = await request(app)
      .get('/api/host/reservations/daily')
      .set('Authorization', `Bearer ${guestToken()}`)
      .query({ date: FUTURE_DATE });
    expect(res.status).toBe(403);
    expect(res.body.error).toMatch(/host access required/i);
  });

  it('POST /api/host/reservations as guest → 403', async () => {
    const res = await request(app)
      .post('/api/host/reservations')
      .set('Authorization', `Bearer ${guestToken()}`)
      .send({
        guest_name: 'Sneaky Guest',
        table_id: TABLE_IDS.t3,
        date: FUTURE_DATE_2,
        time: '17:00',
        party_size: 2,
      });
    expect(res.status).toBe(403);
  });

  it('PATCH /api/host/reservations/:id/status as guest → 403', async () => {
    const res = await request(app)
      .patch(`/api/host/reservations/${RES_CONFIRMED_ID}/status`)
      .set('Authorization', `Bearer ${guestToken()}`)
      .send({ status: 'seated' });
    expect(res.status).toBe(403);
  });

  it('DELETE /api/host/reservations/:id as guest → 403', async () => {
    const res = await request(app)
      .delete(`/api/host/reservations/${RES_CONFIRMED_ID}`)
      .set('Authorization', `Bearer ${guestToken()}`);
    expect(res.status).toBe(403);
  });

  it('GET /api/tables/blocked (host-protected) as guest → 403', async () => {
    const res = await request(app)
      .get('/api/tables/blocked')
      .set('Authorization', `Bearer ${guestToken()}`);
    expect(res.status).toBe(403);
  });
});

describe('Role enforcement — host accessing guest-only routes', () => {
  it('POST /api/reservations as host → 403 (requireGuest)', async () => {
    const res = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${hostToken()}`)
      .send({
        table_id: TABLE_IDS.t3,
        date: FUTURE_DATE_2,
        time: '17:00',
        party_size: 2,
      });
    expect(res.status).toBe(403);
    expect(res.body.error).toMatch(/guest access required/i);
  });

  it('GET /api/reservations/my as host → 403', async () => {
    const res = await request(app)
      .get('/api/reservations/my')
      .set('Authorization', `Bearer ${hostToken()}`);
    expect(res.status).toBe(403);
  });

  it('DELETE /api/reservations/:id as host → 403 (use host cancel endpoint instead)', async () => {
    const res = await request(app)
      .delete(`/api/reservations/${RES_CONFIRMED_ID}`)
      .set('Authorization', `Bearer ${hostToken()}`);
    expect(res.status).toBe(403);
  });
});

describe('Health check', () => {
  it('GET /api/health returns 200 without auth', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});
