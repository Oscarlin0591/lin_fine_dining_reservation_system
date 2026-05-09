import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../../app';
import db from '../../config/database';
import {
  seedTestData,
  TEST_GUEST_1_ID,
  TEST_GUEST_2_ID,
  TABLE_IDS,
  FUTURE_DATE,
  FUTURE_DATE_2,
  RES_CONFIRMED_ID,
  RES_CANCELLED_ID,
  GUEST_1_EMAIL,
} from '../helpers/seed';

const JWT_SECRET = process.env.JWT_SECRET!;
const guest1Token = () => jwt.sign({ userId: TEST_GUEST_1_ID, role: 'guest' }, JWT_SECRET);
const guest2Token = () => jwt.sign({ userId: TEST_GUEST_2_ID, role: 'guest' }, JWT_SECRET);

beforeEach(() => seedTestData(db));

describe('GET /api/reservations/availability (US-004)', () => {
  it('200 — returns slots with available tables for a future date', async () => {
    const res = await request(app)
      .get('/api/reservations/availability')
      .query({ date: FUTURE_DATE_2, party_size: 2 });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('slots');
    expect(Array.isArray(res.body.slots)).toBe(true);
    expect(res.body.slots.length).toBeGreaterThan(0);
    expect(res.body.slots[0]).toHaveProperty('time');
    expect(res.body.slots[0]).toHaveProperty('available_tables');
  });

  it('400 — missing date parameter returns validation error', async () => {
    const res = await request(app)
      .get('/api/reservations/availability')
      .query({ party_size: 2 });
    expect(res.status).toBe(400);
  });

  it('400 — missing party_size returns validation error', async () => {
    const res = await request(app)
      .get('/api/reservations/availability')
      .query({ date: FUTURE_DATE_2 });
    expect(res.status).toBe(400);
  });

  it('400 — invalid date format returns validation error', async () => {
    const res = await request(app)
      .get('/api/reservations/availability')
      .query({ date: '06/15/2099', party_size: 2 });
    expect(res.status).toBe(400);
  });

  it('excludes tables already booked in conflicting 90-min window', async () => {
    const res = await request(app)
      .get('/api/reservations/availability')
      .query({ date: FUTURE_DATE, party_size: 2 });
    const slot1800 = res.body.slots.find((s: { time: string }) => s.time === '18:00');
    expect(slot1800).toBeDefined();
    const ids = slot1800.available_tables.map((t: { id: string }) => t.id);
    expect(ids).not.toContain(TABLE_IDS.t1);
    expect(ids).not.toContain(TABLE_IDS.t2);
  });
});

describe('POST /api/reservations (US-005)', () => {
  it('201 — guest creates a reservation and receives confirmation number', async () => {
    const res = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${guest1Token()}`)
      .send({
        table_id: TABLE_IDS.t3,
        date: FUTURE_DATE_2,
        time: '17:00',
        party_size: 2,
      });
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('confirmation_number');
    expect(res.body.confirmation_number).toHaveLength(8);
    expect(res.body.status).toBe('confirmed');
    expect(res.body.table_label).toBe('Table C');
  });

  it('409 — booking a conflicting table returns 409 (US-005 conflict AC)', async () => {
    const res = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${guest1Token()}`)
      .send({
        table_id: TABLE_IDS.t1,
        date: FUTURE_DATE,
        time: '18:00',
        party_size: 2,
      });
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/available/i);
  });

  it('409 — booking within 90-min overlap window conflicts (BVA: 89-min offset)', async () => {
    const res = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${guest1Token()}`)
      .send({
        table_id: TABLE_IDS.t1,
        date: FUTURE_DATE,
        time: '19:29',
        party_size: 2,
      });
    expect(res.status).toBe(409);
  });

  it('201 — booking at exactly 90-min offset does not conflict (BVA: boundary)', async () => {
    const res = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${guest1Token()}`)
      .send({
        table_id: TABLE_IDS.t1,
        date: FUTURE_DATE,
        time: '19:30',
        party_size: 2,
      });
    expect(res.status).toBe(201);
  });

  it('201 — accepts special_requests at exactly 300 characters (BVA: max boundary, US-011)', async () => {
    const res = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${guest1Token()}`)
      .send({
        table_id: TABLE_IDS.t3,
        date: FUTURE_DATE_2,
        time: '19:00',
        party_size: 2,
        special_requests: 'a'.repeat(300),
      });
    expect(res.status).toBe(201);
  });

  it('400 — rejects special_requests at 301 characters (BVA: above boundary, US-011)', async () => {
    const res = await request(app)
      .post('/api/reservations')
      .set('Authorization', `Bearer ${guest1Token()}`)
      .send({
        table_id: TABLE_IDS.t3,
        date: FUTURE_DATE_2,
        time: '19:00',
        party_size: 2,
        special_requests: 'a'.repeat(301),
      });
    expect(res.status).toBe(400);
  });

  it('TC-021 — concurrent booking race condition: exactly one request succeeds (architectural deficiency)', async () => {
    const payload = {
      table_id: TABLE_IDS.t3,
      date: FUTURE_DATE_2,
      time: '20:00',
      party_size: 2,
    };
    const [res1, res2] = await Promise.all([
      request(app).post('/api/reservations').set('Authorization', `Bearer ${guest1Token()}`).send(payload),
      request(app).post('/api/reservations').set('Authorization', `Bearer ${guest2Token()}`).send(payload),
    ]);
    const statuses = [res1.status, res2.status].sort();
    expect(statuses).toEqual([201, 409]);
    const rows = db
      .prepare("SELECT id FROM reservations WHERE table_id = ? AND date = ? AND time = ? AND status = 'confirmed'")
      .all(TABLE_IDS.t3, FUTURE_DATE_2, '20:00') as { id: string }[];
    expect(rows).toHaveLength(1);
  });

  it('401 — unauthenticated request is rejected', async () => {
    const res = await request(app).post('/api/reservations').send({
      table_id: TABLE_IDS.t3,
      date: FUTURE_DATE_2,
      time: '19:00',
      party_size: 2,
    });
    expect(res.status).toBe(401);
  });
});

describe('GET /api/reservations/my (US-007)', () => {
  it('200 — returns only reservations belonging to the authenticated guest', async () => {
    const res = await request(app)
      .get('/api/reservations/my')
      .set('Authorization', `Bearer ${guest2Token()}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
    for (const r of res.body) {
      expect(r.user_id).toBe(TEST_GUEST_2_ID);
    }
  });

  it('200 — returns empty array when guest has no reservations', async () => {
    const res = await request(app)
      .get('/api/reservations/my')
      .set('Authorization', `Bearer ${guest1Token()}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });
});

describe('GET /api/reservations/confirmation/:number (US-006)', () => {
  it('200 — guest can fetch their own reservation by confirmation number', async () => {
    const res = await request(app)
      .get('/api/reservations/confirmation/TESTCNF1')
      .set('Authorization', `Bearer ${guest2Token()}`);
    expect(res.status).toBe(200);
    expect(res.body.confirmation_number).toBe('TESTCNF1');
  });

  it('403 — guest cannot fetch another guest\'s reservation', async () => {
    const res = await request(app)
      .get('/api/reservations/confirmation/TESTCNF1')
      .set('Authorization', `Bearer ${guest1Token()}`);
    expect(res.status).toBe(403);
  });
});

describe('DELETE /api/reservations/:id (US-008)', () => {
  it('200 — guest can cancel their own confirmed reservation', async () => {
    const res = await request(app)
      .delete(`/api/reservations/${RES_CONFIRMED_ID}`)
      .set('Authorization', `Bearer ${guest2Token()}`);
    expect(res.status).toBe(200);
    const updated = db
      .prepare('SELECT status FROM reservations WHERE id = ?')
      .get(RES_CONFIRMED_ID) as { status: string };
    expect(updated.status).toBe('cancelled');
  });

  it('400 — cannot cancel an already-cancelled reservation', async () => {
    const res = await request(app)
      .delete(`/api/reservations/${RES_CANCELLED_ID}`)
      .set('Authorization', `Bearer ${guest2Token()}`);
    expect(res.status).toBe(400);
  });

  it('403 — guest cannot cancel another guest\'s reservation', async () => {
    const res = await request(app)
      .delete(`/api/reservations/${RES_CONFIRMED_ID}`)
      .set('Authorization', `Bearer ${guest1Token()}`);
    expect(res.status).toBe(403);
  });

  it('400 — cannot cancel within 2-hour cutoff window (US-008)', async () => {
    const oneHour = new Date(Date.now() + 60 * 60 * 1000);
    const date = localDate(oneHour);
    const time = localTime(oneHour);
    db.prepare(
      `INSERT INTO reservations (id, user_id, table_id, guest_name, date, time, party_size,
       confirmation_number, status, created_by_host) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`
    ).run('cutoff-res', TEST_GUEST_1_ID, TABLE_IDS.t3, 'Test Guest One', date, time, 2, 'CUTOFFR1', 'confirmed');

    const res = await request(app)
      .delete('/api/reservations/cutoff-res')
      .set('Authorization', `Bearer ${guest1Token()}`);
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/2 hours/i);
  });
});

describe('PUT /api/reservations/:id (US-009)', () => {
  it('200 — guest can modify special_requests on a future reservation', async () => {
    const res = await request(app)
      .put(`/api/reservations/${RES_CONFIRMED_ID}`)
      .set('Authorization', `Bearer ${guest2Token()}`)
      .send({ special_requests: 'Window seat please' });
    expect(res.status).toBe(200);
    expect(res.body.special_requests).toBe('Window seat please');
  });

  it('403 — guest cannot modify another guest\'s reservation', async () => {
    const res = await request(app)
      .put(`/api/reservations/${RES_CONFIRMED_ID}`)
      .set('Authorization', `Bearer ${guest1Token()}`)
      .send({ special_requests: 'Nope' });
    expect(res.status).toBe(403);
  });
});

function localDate(d: Date): string {
  return (
    d.getFullYear() +
    '-' +
    String(d.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(d.getDate()).padStart(2, '0')
  );
}

function localTime(d: Date): string {
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}
