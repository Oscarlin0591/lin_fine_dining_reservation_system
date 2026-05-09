import { v4 as uuidv4 } from 'uuid';
import db from '../config/database';
import {
  Reservation,
  ReservationWithTable,
  OperatingHours,
  ReservationStatus,
  VALID_TRANSITIONS,
  RESERVATION_DURATION_MINUTES,
  REMINDER_HOURS,
} from '../models/types';
import {
  CreateReservationInput,
  HostCreateReservationInput,
  UpdateReservationInput,
} from '../schemas/reservationSchemas';
import {
  timeToMinutes,
  minutesToTime,
  timesConflict,
  isPastCutoff,
  generateConfirmationNumber,
} from '../utils/reservationUtils';

export class ReservationService {
  getAvailability(date: string, partySize: number) {
    const hours = db
      .prepare('SELECT * FROM operating_hours WHERE id = ?')
      .get('default') as OperatingHours;

    const allSlots: string[] = [];
    let current = timeToMinutes(hours.open_time);
    const close = timeToMinutes(hours.close_time);
    while (current + RESERVATION_DURATION_MINUTES <= close) {
      allSlots.push(minutesToTime(current));
      current += hours.slot_duration_minutes;
    }

    const tables = db
      .prepare('SELECT * FROM restaurant_tables WHERE is_active = 1 AND capacity >= ? ORDER BY capacity ASC')
      .all(partySize) as { id: string; label: string; capacity: number; location: string }[];

    const existingReservations = db
      .prepare("SELECT table_id, time FROM reservations WHERE date = ? AND status NOT IN ('cancelled')")
      .all(date) as { table_id: string; time: string }[];

    const blockedAll = db
      .prepare('SELECT table_id FROM blocked_slots WHERE date = ?')
      .all(date) as { table_id: string | null }[];

    const blockedTableIds = new Set(blockedAll.filter((b) => b.table_id).map((b) => b.table_id));
    const allTablesBlocked = blockedAll.some((b) => b.table_id === null);

    const slots = allSlots.map((slotTime) => {
      const bookedTableIds = new Set(
        existingReservations.filter((r) => timesConflict(r.time, slotTime)).map((r) => r.table_id)
      );

      const available_tables = allTablesBlocked
        ? []
        : tables.filter((t) => !bookedTableIds.has(t.id) && !blockedTableIds.has(t.id));

      return { time: slotTime, available_tables };
    });

    return { date, party_size: partySize, slots };
  }

  createReservation(
    input: CreateReservationInput,
    userId: string,
    guestName: string
  ): ReservationWithTable {
    return db.transaction(() => {
      const rows = db
        .prepare(
          "SELECT time FROM reservations WHERE table_id = ? AND date = ? AND status NOT IN ('cancelled')"
        )
        .all(input.table_id, input.date) as { time: string }[];

      for (const r of rows) {
        if (timesConflict(r.time, input.time)) {
          throw new Error('TABLE_UNAVAILABLE');
        }
      }

      const table = db
        .prepare('SELECT * FROM restaurant_tables WHERE id = ? AND is_active = 1')
        .get(input.table_id) as { id: string; label: string; capacity: number; location: string } | undefined;

      if (!table) throw new Error('TABLE_NOT_FOUND');
      if (table.capacity < input.party_size) throw new Error('TABLE_TOO_SMALL');

      let confirmationNumber = generateConfirmationNumber();
      while (db.prepare('SELECT id FROM reservations WHERE confirmation_number = ?').get(confirmationNumber)) {
        confirmationNumber = generateConfirmationNumber();
      }

      const id = uuidv4();
      db.prepare(
        `INSERT INTO reservations
          (id, user_id, table_id, guest_name, date, time, party_size, special_requests,
           confirmation_number, status, created_by_host)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', 0)`
      ).run(
        id, userId, input.table_id, guestName,
        input.date, input.time, input.party_size,
        input.special_requests ?? null,
        confirmationNumber
      );

      return this.getReservationById(id) as ReservationWithTable;
    })();
  }

  createReservationByHost(input: HostCreateReservationInput, hostId: string): ReservationWithTable {
    return db.transaction(() => {
      const rows = db
        .prepare(
          "SELECT time FROM reservations WHERE table_id = ? AND date = ? AND status NOT IN ('cancelled')"
        )
        .all(input.table_id, input.date) as { time: string }[];

      for (const r of rows) {
        if (timesConflict(r.time, input.time)) throw new Error('TABLE_UNAVAILABLE');
      }

      const table = db
        .prepare('SELECT * FROM restaurant_tables WHERE id = ? AND is_active = 1')
        .get(input.table_id) as { capacity: number } | undefined;

      if (!table) throw new Error('TABLE_NOT_FOUND');

      let confirmationNumber = generateConfirmationNumber();
      while (db.prepare('SELECT id FROM reservations WHERE confirmation_number = ?').get(confirmationNumber)) {
        confirmationNumber = generateConfirmationNumber();
      }

      const id = uuidv4();
      db.prepare(
        `INSERT INTO reservations
          (id, user_id, table_id, guest_name, guest_phone, date, time, party_size, special_requests,
           confirmation_number, status, created_by_host, created_by_host_id)
         VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', 1, ?)`
      ).run(
        id, input.table_id, input.guest_name, input.guest_phone ?? null,
        input.date, input.time, input.party_size,
        input.special_requests ?? null,
        confirmationNumber, hostId
      );

      return this.getReservationById(id) as ReservationWithTable;
    })();
  }

  getReservationById(id: string): ReservationWithTable | undefined {
    return db
      .prepare(
        `SELECT r.*, t.label as table_label, t.location as table_location, t.capacity as table_capacity
         FROM reservations r JOIN restaurant_tables t ON r.table_id = t.id
         WHERE r.id = ?`
      )
      .get(id) as ReservationWithTable | undefined;
  }

  getReservationByConfirmation(confirmationNumber: string): ReservationWithTable | undefined {
    return db
      .prepare(
        `SELECT r.*, t.label as table_label, t.location as table_location, t.capacity as table_capacity
         FROM reservations r JOIN restaurant_tables t ON r.table_id = t.id
         WHERE r.confirmation_number = ?`
      )
      .get(confirmationNumber) as ReservationWithTable | undefined;
  }

  getGuestReservations(userId: string): ReservationWithTable[] {
    return db
      .prepare(
        `SELECT r.*, t.label as table_label, t.location as table_location, t.capacity as table_capacity
         FROM reservations r JOIN restaurant_tables t ON r.table_id = t.id
         WHERE r.user_id = ?
         ORDER BY r.date DESC, r.time DESC`
      )
      .all(userId) as ReservationWithTable[];
  }

  updateGuestReservation(
    id: string,
    userId: string,
    input: UpdateReservationInput
  ): ReservationWithTable {
    const reservation = this.getReservationById(id);
    if (!reservation) throw new Error('NOT_FOUND');
    if (reservation.user_id !== userId) throw new Error('FORBIDDEN');
    if (reservation.status === 'cancelled' || reservation.status === 'completed') {
      throw new Error('CANNOT_MODIFY');
    }
    if (isPastCutoff(reservation.date, reservation.time)) throw new Error('PAST_CUTOFF');

    return this.applyUpdate(id, input);
  }

  cancelGuestReservation(id: string, userId: string): void {
    const reservation = this.getReservationById(id);
    if (!reservation) throw new Error('NOT_FOUND');
    if (reservation.user_id !== userId) throw new Error('FORBIDDEN');
    if (reservation.status === 'cancelled') throw new Error('ALREADY_CANCELLED');
    if (isPastCutoff(reservation.date, reservation.time)) throw new Error('PAST_CUTOFF');

    db.prepare("UPDATE reservations SET status = 'cancelled', updated_at = unixepoch() WHERE id = ?").run(id);
    db.prepare('INSERT INTO status_log (id, reservation_id, old_status, new_status, changed_by) VALUES (?, ?, ?, ?, ?)').run(
      uuidv4(), id, reservation.status, 'cancelled', userId
    );
  }

  updateStatus(id: string, newStatus: ReservationStatus, hostId: string): ReservationWithTable {
    const reservation = this.getReservationById(id);
    if (!reservation) throw new Error('NOT_FOUND');

    const allowed = VALID_TRANSITIONS[reservation.status];
    if (!allowed.includes(newStatus)) {
      throw new Error(`INVALID_TRANSITION:${reservation.status}:${newStatus}`);
    }

    db.prepare('UPDATE reservations SET status = ?, updated_at = unixepoch() WHERE id = ?').run(newStatus, id);
    db.prepare('INSERT INTO status_log (id, reservation_id, old_status, new_status, changed_by) VALUES (?, ?, ?, ?, ?)').run(
      uuidv4(), id, reservation.status, newStatus, hostId
    );

    return this.getReservationById(id) as ReservationWithTable;
  }

  updateHostReservation(id: string, input: UpdateReservationInput, hostId: string): ReservationWithTable {
    const reservation = this.getReservationById(id);
    if (!reservation) throw new Error('NOT_FOUND');
    if (['cancelled', 'completed'].includes(reservation.status)) throw new Error('CANNOT_MODIFY');

    const result = this.applyUpdate(id, input);
    db.prepare('INSERT INTO status_log (id, reservation_id, old_status, new_status, changed_by) VALUES (?, ?, ?, ?, ?)').run(
      uuidv4(), id, reservation.status, reservation.status, hostId
    );
    return result;
  }

  cancelHostReservation(id: string, hostId: string): void {
    const reservation = this.getReservationById(id);
    if (!reservation) throw new Error('NOT_FOUND');
    if (reservation.status === 'cancelled') throw new Error('ALREADY_CANCELLED');

    db.prepare("UPDATE reservations SET status = 'cancelled', updated_at = unixepoch() WHERE id = ?").run(id);
    db.prepare('INSERT INTO status_log (id, reservation_id, old_status, new_status, changed_by) VALUES (?, ?, ?, ?, ?)').run(
      uuidv4(), id, reservation.status, 'cancelled', hostId
    );
  }

  getDailyReservations(date: string, search?: string): ReservationWithTable[] {
    if (search) {
      return db
        .prepare(
          `SELECT r.*, t.label as table_label, t.location as table_location, t.capacity as table_capacity
           FROM reservations r JOIN restaurant_tables t ON r.table_id = t.id
           WHERE r.date = ? AND (
             r.guest_name LIKE ? OR r.confirmation_number = ?
           )
           ORDER BY r.time ASC`
        )
        .all(date, `%${search}%`, search.toUpperCase()) as ReservationWithTable[];
    }
    return db
      .prepare(
        `SELECT r.*, t.label as table_label, t.location as table_location, t.capacity as table_capacity
         FROM reservations r JOIN restaurant_tables t ON r.table_id = t.id
         WHERE r.date = ?
         ORDER BY r.time ASC`
      )
      .all(date) as ReservationWithTable[];
  }

  searchReservations(query: string): ReservationWithTable[] {
    return db
      .prepare(
        `SELECT r.*, t.label as table_label, t.location as table_location, t.capacity as table_capacity
         FROM reservations r JOIN restaurant_tables t ON r.table_id = t.id
         WHERE r.guest_name LIKE ? OR r.confirmation_number = ?
         ORDER BY r.date DESC, r.time ASC
         LIMIT 50`
      )
      .all(`%${query}%`, query.toUpperCase()) as ReservationWithTable[];
  }

  processReminders(): number {
    const now = Math.floor(Date.now() / 1000);
    const in24h = now + REMINDER_HOURS * 3600;

    const due = db
      .prepare(
        `SELECT id, guest_name, date, time FROM reservations
         WHERE reminder_sent = 0
           AND status = 'confirmed'
           AND (date || 'T' || time) >= datetime(?, 'unixepoch')
           AND (date || 'T' || time) <= datetime(?, 'unixepoch')`
      )
      .all(now, in24h) as { id: string; guest_name: string; date: string; time: string }[];

    if (due.length > 0) {
      const ids = due.map((r) => `'${r.id}'`).join(',');
      db.exec(`UPDATE reservations SET reminder_sent = 1 WHERE id IN (${ids})`);
      due.forEach((r) => {
        console.log(`[REMINDER] Sending reminder to ${r.guest_name} for ${r.date} at ${r.time}`);
      });
    }

    return due.length;
  }

  private applyUpdate(id: string, input: UpdateReservationInput): ReservationWithTable {
    return db.transaction(() => {
      const reservation = this.getReservationById(id)!;
      const newTableId = input.table_id ?? reservation.table_id;
      const newDate = input.date ?? reservation.date;
      const newTime = input.time ?? reservation.time;
      const newPartySize = input.party_size ?? reservation.party_size;

      if (newTableId !== reservation.table_id || newDate !== reservation.date || newTime !== reservation.time) {
        const rows = db
          .prepare(
            "SELECT time FROM reservations WHERE table_id = ? AND date = ? AND status NOT IN ('cancelled') AND id != ?"
          )
          .all(newTableId, newDate, id) as { time: string }[];

        for (const r of rows) {
          if (timesConflict(r.time, newTime)) throw new Error('TABLE_UNAVAILABLE');
        }
      }

      db.prepare(
        `UPDATE reservations SET
          table_id = ?, date = ?, time = ?, party_size = ?, special_requests = ?,
          updated_at = unixepoch()
         WHERE id = ?`
      ).run(newTableId, newDate, newTime, newPartySize, input.special_requests ?? reservation.special_requests, id);

      return this.getReservationById(id) as ReservationWithTable;
    })();
  }
}
