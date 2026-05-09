export interface User {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: 'guest' | 'host';
  phone: string | null;
  dietary_preferences: string | null;
  failed_login_attempts: number;
  locked_until: number | null;
  created_at: number;
}

export interface RestaurantTable {
  id: string;
  label: string;
  capacity: number;
  location: string;
  is_active: number;
  created_at: number;
}

export type ReservationStatus = 'confirmed' | 'seated' | 'completed' | 'no_show' | 'cancelled';

export interface Reservation {
  id: string;
  user_id: string | null;
  table_id: string;
  guest_name: string;
  guest_phone: string | null;
  date: string;
  time: string;
  party_size: number;
  special_requests: string | null;
  status: ReservationStatus;
  confirmation_number: string;
  created_by_host: number;
  created_by_host_id: string | null;
  reminder_sent: number;
  created_at: number;
  updated_at: number;
}

export interface ReservationWithTable extends Reservation {
  table_label: string;
  table_location: string;
  table_capacity: number;
}

export interface GuestNote {
  id: string;
  user_id: string;
  note: string;
  created_by: string;
  created_at: number;
  updated_at: number;
}

export interface GuestNoteWithHost extends GuestNote {
  host_name: string;
}

export interface BlockedSlot {
  id: string;
  table_id: string | null;
  date: string;
  reason: string | null;
  created_by: string;
  created_at: number;
}

export interface OperatingHours {
  id: string;
  open_time: string;
  close_time: string;
  slot_duration_minutes: number;
  updated_by: string | null;
  updated_at: number;
}

export interface StatusLog {
  id: string;
  reservation_id: string;
  old_status: string;
  new_status: string;
  changed_by: string;
  changed_at: number;
}

export interface JwtPayload {
  userId: string;
  role: 'guest' | 'host';
}

export const VALID_TRANSITIONS: Record<ReservationStatus, ReservationStatus[]> = {
  confirmed: ['seated', 'no_show', 'cancelled'],
  seated: ['completed'],
  completed: [],
  no_show: [],
  cancelled: [],
};

export const RESERVATION_DURATION_MINUTES = 90;
export const CUTOFF_HOURS = 2;
export const REMINDER_HOURS = 24;
export const MAX_FAILED_LOGINS = 5;
export const LOCKOUT_MINUTES = 15;
export const MAX_SPECIAL_REQUESTS_LENGTH = 300;
export const MAX_NOTE_LENGTH = 500;

declare global {
  namespace Express {
    interface User {
      id: string;
      role: 'guest' | 'host';
      email: string;
      name: string;
    }
  }
}
