import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';

export const TEST_HOST_ID = 'test-host-id-001';
export const TEST_GUEST_1_ID = 'test-guest-id-001';
export const TEST_GUEST_2_ID = 'test-guest-id-002';
export const TEST_LOCKED_ID = 'test-locked-id-001';

export const TABLE_IDS = {
  t1: 'test-table-001',
  t2: 'test-table-002',
  t3: 'test-table-003',
  t4: 'test-table-004',
  t5: 'test-table-005',
};

export const HOST_EMAIL = 'host@test.com';
export const HOST_PASSWORD = 'Host@123!';
export const GUEST_1_EMAIL = 'guest1@test.com';
export const GUEST_2_EMAIL = 'guest2@test.com';
export const LOCKED_EMAIL = 'locked@test.com';
export const GUEST_PASSWORD = 'Guest@123!';

export const FUTURE_DATE = '2099-06-15';
export const FUTURE_DATE_2 = '2099-06-16';

export const RES_CONFIRMED_ID = 'test-res-confirmed-001';
export const RES_SEATED_ID = 'test-res-seated-001';
export const RES_CANCELLED_ID = 'test-res-cancelled-001';
export const RES_COMPLETED_ID = 'test-res-completed-001';
export const RES_NOSHOW_ID = 'test-res-noshow-001';

const HASH_COST = 1;

export function seedTestData(db: Database.Database): void {
  db.exec(`
    DELETE FROM status_log;
    DELETE FROM guest_notes;
    DELETE FROM blocked_slots;
    DELETE FROM reservations;
    DELETE FROM restaurant_tables;
    DELETE FROM users;
    DELETE FROM operating_hours;
  `);

  db.prepare(
    'INSERT INTO operating_hours (id, open_time, close_time, slot_duration_minutes) VALUES (?, ?, ?, ?)'
  ).run('default', '17:00', '22:00', 30);

  const hostHash = bcrypt.hashSync(HOST_PASSWORD, HASH_COST);
  const guestHash = bcrypt.hashSync(GUEST_PASSWORD, HASH_COST);
  const futureTs = Math.floor(Date.now() / 1000) + 3600;

  db.prepare(
    'INSERT INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)'
  ).run(TEST_HOST_ID, 'Test Host', HOST_EMAIL, hostHash, 'host');

  db.prepare(
    'INSERT INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)'
  ).run(TEST_GUEST_1_ID, 'Test Guest One', GUEST_1_EMAIL, guestHash, 'guest');

  db.prepare(
    'INSERT INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)'
  ).run(TEST_GUEST_2_ID, 'Test Guest Two', GUEST_2_EMAIL, guestHash, 'guest');

  db.prepare(
    'INSERT INTO users (id, name, email, password_hash, role, failed_login_attempts, locked_until) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(TEST_LOCKED_ID, 'Locked Guest', LOCKED_EMAIL, guestHash, 'guest', 5, futureTs);

  db.prepare(
    'INSERT INTO restaurant_tables (id, label, capacity, location) VALUES (?, ?, ?, ?)'
  ).run(TABLE_IDS.t1, 'Table A', 2, 'Interior');
  db.prepare(
    'INSERT INTO restaurant_tables (id, label, capacity, location) VALUES (?, ?, ?, ?)'
  ).run(TABLE_IDS.t2, 'Table B', 2, 'Interior');
  db.prepare(
    'INSERT INTO restaurant_tables (id, label, capacity, location) VALUES (?, ?, ?, ?)'
  ).run(TABLE_IDS.t3, 'Table C', 4, 'Interior');
  db.prepare(
    'INSERT INTO restaurant_tables (id, label, capacity, location) VALUES (?, ?, ?, ?)'
  ).run(TABLE_IDS.t4, 'Table D', 4, 'Patio');
  db.prepare(
    'INSERT INTO restaurant_tables (id, label, capacity, location) VALUES (?, ?, ?, ?)'
  ).run(TABLE_IDS.t5, 'Table E', 6, 'Private Room');

  db.prepare(
    `INSERT INTO reservations (id, user_id, table_id, guest_name, date, time, party_size,
     confirmation_number, status, created_by_host) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`
  ).run(RES_CONFIRMED_ID, TEST_GUEST_2_ID, TABLE_IDS.t1, 'Test Guest Two', FUTURE_DATE, '18:00', 2, 'TESTCNF1', 'confirmed');

  db.prepare(
    `INSERT INTO reservations (id, user_id, table_id, guest_name, date, time, party_size,
     confirmation_number, status, created_by_host) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`
  ).run(RES_SEATED_ID, TEST_GUEST_2_ID, TABLE_IDS.t2, 'Test Guest Two', FUTURE_DATE, '18:00', 2, 'TESTCNF2', 'seated');

  db.prepare(
    `INSERT INTO reservations (id, user_id, table_id, guest_name, date, time, party_size,
     confirmation_number, status, created_by_host) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`
  ).run(RES_CANCELLED_ID, TEST_GUEST_2_ID, TABLE_IDS.t3, 'Test Guest Two', FUTURE_DATE, '19:00', 2, 'TESTCNF3', 'cancelled');

  db.prepare(
    `INSERT INTO reservations (id, user_id, table_id, guest_name, date, time, party_size,
     confirmation_number, status, created_by_host) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`
  ).run(RES_COMPLETED_ID, TEST_GUEST_2_ID, TABLE_IDS.t4, 'Test Guest Two', FUTURE_DATE, '20:00', 4, 'TESTCNF4', 'completed');

  db.prepare(
    `INSERT INTO reservations (id, user_id, table_id, guest_name, date, time, party_size,
     confirmation_number, status, created_by_host) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`
  ).run(RES_NOSHOW_ID, TEST_GUEST_2_ID, TABLE_IDS.t5, 'Test Guest Two', FUTURE_DATE, '20:00', 4, 'TESTCNF5', 'no_show');
}
