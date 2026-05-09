import { v4 as uuidv4 } from 'uuid';
import db from '../config/database';
import { RestaurantTable, OperatingHours, BlockedSlot } from '../models/types';
import { CreateTableInput, UpdateTableInput, OperatingHoursInput, BlockSlotInput } from '../schemas/tableSchemas';

export class TableService {
  getAllTables(): RestaurantTable[] {
    return db.prepare('SELECT * FROM restaurant_tables ORDER BY label ASC').all() as RestaurantTable[];
  }

  getTableById(id: string): RestaurantTable | undefined {
    return db.prepare('SELECT * FROM restaurant_tables WHERE id = ?').get(id) as RestaurantTable | undefined;
  }

  createTable(input: CreateTableInput): RestaurantTable {
    const id = uuidv4();
    db.prepare(
      'INSERT INTO restaurant_tables (id, label, capacity, location) VALUES (?, ?, ?, ?)'
    ).run(id, input.label, input.capacity, input.location);
    return this.getTableById(id) as RestaurantTable;
  }

  updateTable(id: string, input: UpdateTableInput): RestaurantTable {
    const table = this.getTableById(id);
    if (!table) throw new Error('NOT_FOUND');

    const fields: string[] = [];
    const values: unknown[] = [];

    if (input.label !== undefined) { fields.push('label = ?'); values.push(input.label); }
    if (input.capacity !== undefined) { fields.push('capacity = ?'); values.push(input.capacity); }
    if (input.location !== undefined) { fields.push('location = ?'); values.push(input.location); }
    if (input.is_active !== undefined) { fields.push('is_active = ?'); values.push(input.is_active ? 1 : 0); }

    if (fields.length === 0) throw new Error('NO_CHANGES');

    values.push(id);
    db.prepare(`UPDATE restaurant_tables SET ${fields.join(', ')} WHERE id = ?`).run(...values);
    return this.getTableById(id) as RestaurantTable;
  }

  deleteTable(id: string): void {
    const table = this.getTableById(id);
    if (!table) throw new Error('NOT_FOUND');

    const today = new Date().toISOString().split('T')[0];
    const conflicting = db
      .prepare(
        "SELECT id, confirmation_number FROM reservations WHERE table_id = ? AND date >= ? AND status NOT IN ('cancelled')"
      )
      .all(id, today) as { id: string; confirmation_number: string }[];

    if (conflicting.length > 0) {
      throw new Error(`HAS_RESERVATIONS:${conflicting.map((r) => r.confirmation_number).join(',')}`);
    }

    db.prepare('DELETE FROM restaurant_tables WHERE id = ?').run(id);
  }

  getOperatingHours(): OperatingHours {
    return db.prepare('SELECT * FROM operating_hours WHERE id = ?').get('default') as OperatingHours;
  }

  updateOperatingHours(input: OperatingHoursInput, hostId: string): OperatingHours {
    db.prepare(
      'UPDATE operating_hours SET open_time = ?, close_time = ?, slot_duration_minutes = ?, updated_by = ?, updated_at = unixepoch() WHERE id = ?'
    ).run(input.open_time, input.close_time, input.slot_duration_minutes, hostId, 'default');
    return this.getOperatingHours();
  }

  getBlockedSlots(date?: string): BlockedSlot[] {
    if (date) {
      return db
        .prepare('SELECT * FROM blocked_slots WHERE date = ? ORDER BY created_at DESC')
        .all(date) as BlockedSlot[];
    }
    return db
      .prepare('SELECT * FROM blocked_slots ORDER BY date DESC, created_at DESC')
      .all() as BlockedSlot[];
  }

  createBlockedSlot(input: BlockSlotInput, hostId: string): BlockedSlot {
    const existing = db
      .prepare(
        "SELECT id FROM reservations WHERE (table_id = ? OR ? IS NULL) AND date = ? AND status NOT IN ('cancelled')"
      )
      .all(input.table_id ?? null, input.table_id ?? null, input.date) as { id: string }[];

    const id = uuidv4();
    db.prepare(
      'INSERT INTO blocked_slots (id, table_id, date, reason, created_by) VALUES (?, ?, ?, ?, ?)'
    ).run(id, input.table_id ?? null, input.date, input.reason ?? null, hostId);

    const slot = db.prepare('SELECT * FROM blocked_slots WHERE id = ?').get(id) as BlockedSlot & { _conflict_count?: number };

    if (existing.length > 0) {
      slot._conflict_count = existing.length;
    }

    return slot;
  }

  deleteBlockedSlot(id: string): void {
    const slot = db.prepare('SELECT id FROM blocked_slots WHERE id = ?').get(id);
    if (!slot) throw new Error('NOT_FOUND');
    db.prepare('DELETE FROM blocked_slots WHERE id = ?').run(id);
  }
}
