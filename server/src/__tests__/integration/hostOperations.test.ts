import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../../app';
import db from '../../config/database';
import {
  seedTestData,
  TEST_HOST_ID,
  TEST_GUEST_2_ID,
  TABLE_IDS,
  FUTURE_DATE,
  FUTURE_DATE_2,
  RES_CONFIRMED_ID,
  RES_SEATED_ID,
  RES_COMPLETED_ID,
  RES_NOSHOW_ID,
  RES_CANCELLED_ID,
} from '../helpers/seed';

const JWT_SECRET = process.env.JWT_SECRET!;
const hostToken = () => jwt.sign({ userId: TEST_HOST_ID, role: 'host' }, JWT_SECRET);

beforeEach(() => seedTestData(db));

describe('GET /api/host/reservations/daily (US-013)', () => {
  it('200 — returns all reservations for a given date', async () => {
    const res = await request(app)
      .get('/api/host/reservations/daily')
      .set('Authorization', `Bearer ${hostToken()}`)
      .query({ date: FUTURE_DATE });
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
    for (const r of res.body) {
      expect(r.date).toBe(FUTURE_DATE);
    }
  });

  it('200 — search filter returns matching reservation by guest name', async () => {
    const res = await request(app)
      .get('/api/host/reservations/daily')
      .set('Authorization', `Bearer ${hostToken()}`)
      .query({ date: FUTURE_DATE, search: 'Test Guest Two' });
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body[0].guest_name).toContain('Test Guest');
  });

  it('200 — returns empty array when no reservations on date', async () => {
    const res = await request(app)
      .get('/api/host/reservations/daily')
      .set('Authorization', `Bearer ${hostToken()}`)
      .query({ date: '2099-12-31' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });
});

describe('POST /api/host/reservations (US-015)', () => {
  it('201 — host creates a manual reservation with null user_id', async () => {
    const res = await request(app)
      .post('/api/host/reservations')
      .set('Authorization', `Bearer ${hostToken()}`)
      .send({
        guest_name: 'Walk-in Guest',
        guest_phone: '555-0101',
        table_id: TABLE_IDS.t3,
        date: FUTURE_DATE_2,
        time: '17:30',
        party_size: 3,
      });
    expect(res.status).toBe(201);
    expect(res.body.guest_name).toBe('Walk-in Guest');
    expect(res.body.user_id).toBeNull();
    expect(res.body.created_by_host).toBe(1);
    expect(res.body.status).toBe('confirmed');
  });

  it('409 — host cannot create reservation on already-booked table/time', async () => {
    const res = await request(app)
      .post('/api/host/reservations')
      .set('Authorization', `Bearer ${hostToken()}`)
      .send({
        guest_name: 'Walk-in',
        table_id: TABLE_IDS.t1,
        date: FUTURE_DATE,
        time: '18:00',
        party_size: 2,
      });
    expect(res.status).toBe(409);
  });

  it('400 — missing guest_name returns validation error', async () => {
    const res = await request(app)
      .post('/api/host/reservations')
      .set('Authorization', `Bearer ${hostToken()}`)
      .send({
        table_id: TABLE_IDS.t3,
        date: FUTURE_DATE_2,
        time: '17:30',
        party_size: 2,
      });
    expect(res.status).toBe(400);
  });
});

describe('PATCH /api/host/reservations/:id/status (US-014)', () => {
  it('200 — host transitions confirmed → seated', async () => {
    const res = await request(app)
      .patch(`/api/host/reservations/${RES_CONFIRMED_ID}/status`)
      .set('Authorization', `Bearer ${hostToken()}`)
      .send({ status: 'seated' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('seated');
    const log = db
      .prepare('SELECT * FROM status_log WHERE reservation_id = ?')
      .get(RES_CONFIRMED_ID) as { old_status: string; new_status: string; changed_by: string };
    expect(log.old_status).toBe('confirmed');
    expect(log.new_status).toBe('seated');
    expect(log.changed_by).toBe(TEST_HOST_ID);
  });

  it('200 — host transitions confirmed → no_show', async () => {
    const res = await request(app)
      .patch(`/api/host/reservations/${RES_CONFIRMED_ID}/status`)
      .set('Authorization', `Bearer ${hostToken()}`)
      .send({ status: 'no_show' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('no_show');
  });

  it('200 — host transitions seated → completed', async () => {
    const res = await request(app)
      .patch(`/api/host/reservations/${RES_SEATED_ID}/status`)
      .set('Authorization', `Bearer ${hostToken()}`)
      .send({ status: 'completed' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('completed');
  });

  it('400 — invalid transition confirmed → completed (must go through seated)', async () => {
    const res = await request(app)
      .patch(`/api/host/reservations/${RES_CONFIRMED_ID}/status`)
      .set('Authorization', `Bearer ${hostToken()}`)
      .send({ status: 'completed' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/cannot transition/i);
  });

  it('400 — completed is terminal: no further transitions allowed', async () => {
    const res = await request(app)
      .patch(`/api/host/reservations/${RES_COMPLETED_ID}/status`)
      .set('Authorization', `Bearer ${hostToken()}`)
      .send({ status: 'cancelled' });
    expect(res.status).toBe(400);
  });

  it('400 — no_show is terminal: no further transitions allowed', async () => {
    const res = await request(app)
      .patch(`/api/host/reservations/${RES_NOSHOW_ID}/status`)
      .set('Authorization', `Bearer ${hostToken()}`)
      .send({ status: 'confirmed' });
    expect(res.status).toBe(400);
  });

  it('400 — invalid status value returns validation error', async () => {
    const res = await request(app)
      .patch(`/api/host/reservations/${RES_CONFIRMED_ID}/status`)
      .set('Authorization', `Bearer ${hostToken()}`)
      .send({ status: 'flying' });
    expect(res.status).toBe(400);
  });

  it('404 — non-existent reservation id returns 404', async () => {
    const res = await request(app)
      .patch('/api/host/reservations/does-not-exist/status')
      .set('Authorization', `Bearer ${hostToken()}`)
      .send({ status: 'seated' });
    expect(res.status).toBe(404);
  });
});

describe('DELETE /api/host/reservations/:id (US-016)', () => {
  it('200 — host can cancel a confirmed reservation', async () => {
    const res = await request(app)
      .delete(`/api/host/reservations/${RES_CONFIRMED_ID}`)
      .set('Authorization', `Bearer ${hostToken()}`);
    expect(res.status).toBe(200);
    const row = db
      .prepare('SELECT status FROM reservations WHERE id = ?')
      .get(RES_CONFIRMED_ID) as { status: string };
    expect(row.status).toBe('cancelled');
  });

  it('400 — cannot cancel an already-cancelled reservation', async () => {
    const res = await request(app)
      .delete(`/api/host/reservations/${RES_CANCELLED_ID}`)
      .set('Authorization', `Bearer ${hostToken()}`);
    expect(res.status).toBe(400);
  });

  it('404 — non-existent reservation returns 404', async () => {
    const res = await request(app)
      .delete('/api/host/reservations/no-such-id')
      .set('Authorization', `Bearer ${hostToken()}`);
    expect(res.status).toBe(404);
  });
});

describe('PUT /api/host/reservations/:id (US-017)', () => {
  it('TC-023 — host can update within cutoff window and audit log entry is created (architectural deficiency)', async () => {
    const oneHour = new Date(Date.now() + 60 * 60 * 1000);
    const date = localDate(oneHour);
    const time = localTime(oneHour);
    db.prepare(
      `INSERT INTO reservations (id, user_id, table_id, guest_name, date, time, party_size,
       confirmation_number, status, created_by_host) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`
    ).run('host-edit-res', TEST_GUEST_2_ID, TABLE_IDS.t3, 'Test Guest Two', date, time, 2, 'HOSTEDIT', 'confirmed');

    const res = await request(app)
      .put('/api/host/reservations/host-edit-res')
      .set('Authorization', `Bearer ${hostToken()}`)
      .send({ special_requests: 'Host override update' });
    expect(res.status).toBe(200);
    expect(res.body.special_requests).toBe('Host override update');

    const log = db
      .prepare('SELECT * FROM status_log WHERE reservation_id = ?')
      .get('host-edit-res') as { old_status: string; new_status: string; changed_by: string } | undefined;
    expect(log).toBeDefined();
    expect(log!.old_status).toBe('confirmed');
    expect(log!.new_status).toBe('confirmed');
    expect(log!.changed_by).toBe(TEST_HOST_ID);
  });

  it('400 — cannot modify a completed reservation', async () => {
    const res = await request(app)
      .put(`/api/host/reservations/${RES_COMPLETED_ID}`)
      .set('Authorization', `Bearer ${hostToken()}`)
      .send({ special_requests: 'Too late' });
    expect(res.status).toBe(400);
  });
});

describe('Guest notes (US-020)', () => {
  it('201 — host adds a note to a guest profile', async () => {
    const res = await request(app)
      .post(`/api/host/${TEST_GUEST_2_ID}/notes`)
      .set('Authorization', `Bearer ${hostToken()}`)
      .send({ note: 'VIP guest — wine preference noted' });
    expect(res.status).toBe(201);
    expect(res.body.note).toBe('VIP guest — wine preference noted');
    expect(res.body.host_name).toBe('Test Host');
  });

  it('400 — note at 501 characters is rejected (BVA: above max)', async () => {
    const res = await request(app)
      .post(`/api/host/${TEST_GUEST_2_ID}/notes`)
      .set('Authorization', `Bearer ${hostToken()}`)
      .send({ note: 'a'.repeat(501) });
    expect(res.status).toBe(400);
  });

  it('201 — note at exactly 500 characters is accepted (BVA: at max)', async () => {
    const res = await request(app)
      .post(`/api/host/${TEST_GUEST_2_ID}/notes`)
      .set('Authorization', `Bearer ${hostToken()}`)
      .send({ note: 'a'.repeat(500) });
    expect(res.status).toBe(201);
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
