import Database from 'better-sqlite3';
import path from 'path';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';

const DB_PATH = process.env.TEST_DB_PATH ?? path.join(__dirname, '../../restaurant.db');

const db = new Database(DB_PATH);

db.pragma('journal_mode = WAL');

db.pragma('foreign_keys = ON');

const schema = `
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'guest',
    phone TEXT,
    dietary_preferences TEXT,
    failed_login_attempts INTEGER NOT NULL DEFAULT 0,
    locked_until INTEGER,
    created_at INTEGER NOT NULL DEFAULT (unixepoch())
  );

  CREATE TABLE IF NOT EXISTS restaurant_tables (
    id TEXT PRIMARY KEY,
    label TEXT NOT NULL,
    capacity INTEGER NOT NULL,
    location TEXT NOT NULL,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at INTEGER NOT NULL DEFAULT (unixepoch())
  );

  CREATE TABLE IF NOT EXISTS reservations (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    table_id TEXT NOT NULL,
    guest_name TEXT NOT NULL,
    guest_phone TEXT,
    date TEXT NOT NULL,
    time TEXT NOT NULL,
    party_size INTEGER NOT NULL,
    special_requests TEXT,
    status TEXT NOT NULL DEFAULT 'confirmed',
    confirmation_number TEXT UNIQUE NOT NULL,
    created_by_host INTEGER NOT NULL DEFAULT 0,
    created_by_host_id TEXT,
    reminder_sent INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    updated_at INTEGER NOT NULL DEFAULT (unixepoch()),
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (table_id) REFERENCES restaurant_tables(id)
  );

  CREATE TABLE IF NOT EXISTS status_log (
    id TEXT PRIMARY KEY,
    reservation_id TEXT NOT NULL,
    old_status TEXT NOT NULL,
    new_status TEXT NOT NULL,
    changed_by TEXT NOT NULL,
    changed_at INTEGER NOT NULL DEFAULT (unixepoch()),
    FOREIGN KEY (reservation_id) REFERENCES reservations(id)
  );

  CREATE TABLE IF NOT EXISTS guest_notes (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    note TEXT NOT NULL,
    created_by TEXT NOT NULL,
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    updated_at INTEGER NOT NULL DEFAULT (unixepoch()),
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (created_by) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS blocked_slots (
    id TEXT PRIMARY KEY,
    table_id TEXT,
    date TEXT NOT NULL,
    reason TEXT,
    created_by TEXT NOT NULL,
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    FOREIGN KEY (table_id) REFERENCES restaurant_tables(id)
  );

  CREATE TABLE IF NOT EXISTS operating_hours (
    id TEXT PRIMARY KEY,
    open_time TEXT NOT NULL DEFAULT '17:00',
    close_time TEXT NOT NULL DEFAULT '22:00',
    slot_duration_minutes INTEGER NOT NULL DEFAULT 30,
    updated_by TEXT,
    updated_at INTEGER NOT NULL DEFAULT (unixepoch())
  );
`;

db.exec(schema);

const seedDatabase = () => {
  const existing = db.prepare('SELECT COUNT(*) as count FROM operating_hours').get() as { count: number };
  if (existing.count > 0) return;

  db.prepare(
    'INSERT OR IGNORE INTO operating_hours (id, open_time, close_time, slot_duration_minutes) VALUES (?, ?, ?, ?)'
  ).run('default', '17:00', '22:00', 30);

  const hostPassword = bcrypt.hashSync('Host@123!', 10);
  db.prepare(
    'INSERT OR IGNORE INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)'
  ).run('host-seed-001', 'Restaurant Host', 'host@restaurant.com', hostPassword, 'host');

  const guestPassword = bcrypt.hashSync('Guest@123!', 10);
  db.prepare(
    'INSERT OR IGNORE INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)'
  ).run('guest-seed-001', 'Demo Guest', 'guest@restaurant.com', guestPassword, 'guest');

  const tables = [
    { id: uuidv4(), label: 'Table 1', capacity: 2, location: 'Interior' },
    { id: uuidv4(), label: 'Table 2', capacity: 2, location: 'Interior' },
    { id: uuidv4(), label: 'Table 3', capacity: 4, location: 'Interior' },
    { id: uuidv4(), label: 'Table 4', capacity: 4, location: 'Interior' },
    { id: uuidv4(), label: 'Table 5', capacity: 4, location: 'Interior' },
    { id: uuidv4(), label: 'Table 6', capacity: 6, location: 'Interior' },
    { id: uuidv4(), label: 'Table 7', capacity: 2, location: 'Patio' },
    { id: uuidv4(), label: 'Table 8', capacity: 4, location: 'Patio' },
    { id: uuidv4(), label: 'Table 9', capacity: 6, location: 'Patio' },
    { id: uuidv4(), label: 'Table 10', capacity: 8, location: 'Private Room' },
  ];

  const insertTable = db.prepare(
    'INSERT OR IGNORE INTO restaurant_tables (id, label, capacity, location) VALUES (?, ?, ?, ?)'
  );
  tables.forEach((t) => insertTable.run(t.id, t.label, t.capacity, t.location));

  console.log('[DB] Seed data inserted — host@restaurant.com / Host@123! | guest@restaurant.com / Guest@123!');
};

if (process.env.NODE_ENV !== 'test') {
  seedDatabase();
}

export default db;
