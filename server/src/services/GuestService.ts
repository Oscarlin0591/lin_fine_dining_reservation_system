import { v4 as uuidv4 } from 'uuid';
import db from '../config/database';
import { GuestNoteWithHost, ReservationWithTable } from '../models/types';
import { GuestNoteInput } from '../schemas/tableSchemas';

export class GuestService {
  getGuestProfile(userId: string) {
    const user = db
      .prepare('SELECT id, name, email, role, phone, dietary_preferences, created_at FROM users WHERE id = ? AND role = ?')
      .get(userId, 'guest') as {
        id: string; name: string; email: string; role: string;
        phone: string | null; dietary_preferences: string | null; created_at: number;
      } | undefined;

    if (!user) throw new Error('NOT_FOUND');

    const reservations = db
      .prepare(
        `SELECT r.*, t.label as table_label, t.location as table_location, t.capacity as table_capacity
         FROM reservations r JOIN restaurant_tables t ON r.table_id = t.id
         WHERE r.user_id = ?
         ORDER BY r.date DESC, r.time DESC`
      )
      .all(userId) as ReservationWithTable[];

    const notes = db
      .prepare(
        `SELECT gn.*, u.name as host_name
         FROM guest_notes gn JOIN users u ON gn.created_by = u.id
         WHERE gn.user_id = ?
         ORDER BY gn.created_at DESC`
      )
      .all(userId) as GuestNoteWithHost[];

    return { ...user, reservations, notes };
  }

  searchGuests(query: string) {
    return db
      .prepare(
        `SELECT id, name, email, phone, created_at,
           (SELECT COUNT(*) FROM reservations WHERE user_id = users.id) as reservation_count
         FROM users
         WHERE role = 'guest' AND (name LIKE ? OR email LIKE ?)
         ORDER BY name ASC
         LIMIT 30`
      )
      .all(`%${query}%`, `%${query}%`);
  }

  getAllGuests() {
    return db
      .prepare(
        `SELECT id, name, email, phone, created_at,
           (SELECT COUNT(*) FROM reservations WHERE user_id = users.id) as reservation_count
         FROM users
         WHERE role = 'guest'
         ORDER BY name ASC`
      )
      .all();
  }

  addNote(userId: string, input: GuestNoteInput, hostId: string): GuestNoteWithHost {
    const user = db.prepare('SELECT id FROM users WHERE id = ? AND role = ?').get(userId, 'guest');
    if (!user) throw new Error('GUEST_NOT_FOUND');

    const id = uuidv4();
    db.prepare(
      'INSERT INTO guest_notes (id, user_id, note, created_by) VALUES (?, ?, ?, ?)'
    ).run(id, userId, input.note, hostId);

    return db
      .prepare(
        `SELECT gn.*, u.name as host_name
         FROM guest_notes gn JOIN users u ON gn.created_by = u.id
         WHERE gn.id = ?`
      )
      .get(id) as GuestNoteWithHost;
  }

  updateNote(noteId: string, input: GuestNoteInput, hostId: string): GuestNoteWithHost {
    const note = db.prepare('SELECT * FROM guest_notes WHERE id = ?').get(noteId) as { id: string; created_by: string } | undefined;
    if (!note) throw new Error('NOT_FOUND');
    if (note.created_by !== hostId) throw new Error('FORBIDDEN');

    db.prepare('UPDATE guest_notes SET note = ?, updated_at = unixepoch() WHERE id = ?').run(input.note, noteId);

    return db
      .prepare(
        `SELECT gn.*, u.name as host_name
         FROM guest_notes gn JOIN users u ON gn.created_by = u.id
         WHERE gn.id = ?`
      )
      .get(noteId) as GuestNoteWithHost;
  }

  deleteNote(noteId: string, _hostId: string): void {
    const note = db.prepare('SELECT * FROM guest_notes WHERE id = ?').get(noteId) as { created_by: string } | undefined;
    if (!note) throw new Error('NOT_FOUND');
    db.prepare('DELETE FROM guest_notes WHERE id = ?').run(noteId);
  }
}
