export interface User {
  id: string;
  name: string;
  email: string;
  role: 'guest' | 'host';
  phone: string | null;
  dietary_preferences: string | null;
  created_at: number;
}

export interface AuthResponse {
  token: string;
  user: User;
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
  reminder_sent: number;
  created_at: number;
  updated_at: number;
  table_label?: string;
  table_location?: string;
  table_capacity?: number;
}

export interface RestaurantTable {
  id: string;
  label: string;
  capacity: number;
  location: string;
  is_active: number;
}

export interface AvailableTable {
  id: string;
  label: string;
  capacity: number;
  location: string;
}

export interface AvailabilitySlot {
  time: string;
  available_tables: AvailableTable[];
}

export interface AvailabilityResponse {
  date: string;
  party_size: number;
  slots: AvailabilitySlot[];
}

export interface GuestNote {
  id: string;
  user_id: string;
  note: string;
  created_by: string;
  host_name: string;
  created_at: number;
  updated_at: number;
}

export interface OperatingHours {
  id: string;
  open_time: string;
  close_time: string;
  slot_duration_minutes: number;
  updated_at: number;
}

export interface BlockedSlot {
  id: string;
  table_id: string | null;
  date: string;
  reason: string | null;
  created_by: string;
  created_at: number;
}

export interface GuestProfile extends User {
  reservation_count: number;
  notes: GuestNote[];
  reservations: Reservation[];
}

export const STATUS_LABELS: Record<ReservationStatus, string> = {
  confirmed: 'Confirmed',
  seated: 'Seated',
  completed: 'Completed',
  no_show: 'No Show',
  cancelled: 'Cancelled',
};

export const STATUS_VARIANTS: Record<ReservationStatus, string> = {
  confirmed: 'success',
  seated: 'primary',
  completed: 'secondary',
  no_show: 'warning',
  cancelled: 'danger',
};

export const VALID_TRANSITIONS: Record<ReservationStatus, ReservationStatus[]> = {
  confirmed: ['seated', 'no_show', 'cancelled'],
  seated:    ['completed'],
  completed: [],
  no_show:   [],
  cancelled: [],
};
