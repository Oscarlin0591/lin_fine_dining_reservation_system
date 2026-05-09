import { RESERVATION_DURATION_MINUTES, CUTOFF_HOURS } from '../models/types';

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

export function minutesToTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

export function timesConflict(existingTime: string, newTime: string): boolean {
  const existing = timeToMinutes(existingTime);
  const newT = timeToMinutes(newTime);
  return newT < existing + RESERVATION_DURATION_MINUTES && newT + RESERVATION_DURATION_MINUTES > existing;
}

export function isPastCutoff(date: string, time: string): boolean {
  const reservationDateTime = new Date(`${date}T${time}:00`);
  const cutoff = new Date(reservationDateTime.getTime() - CUTOFF_HOURS * 60 * 60 * 1000);
  return new Date() >= cutoff;
}

export function generateConfirmationNumber(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';
  for (let i = 0; i < 8; i++) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
}
