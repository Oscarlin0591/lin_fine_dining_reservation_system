import { z } from 'zod';

export const createTableSchema = z.object({
  label: z.string().min(1).max(50),
  capacity: z.number().int().min(1).max(30),
  location: z.string().min(1).max(50),
});

export const updateTableSchema = z.object({
  label: z.string().min(1).max(50).optional(),
  capacity: z.number().int().min(1).max(30).optional(),
  location: z.string().min(1).max(50).optional(),
  is_active: z.boolean().optional(),
});

export const operatingHoursSchema = z.object({
  open_time: z.string().regex(/^\d{2}:\d{2}$/, 'Time must be in HH:MM format'),
  close_time: z.string().regex(/^\d{2}:\d{2}$/, 'Time must be in HH:MM format'),
  slot_duration_minutes: z.number().int().min(15).max(120),
});

export const blockSlotSchema = z.object({
  table_id: z.string().optional().nullable(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'),
  reason: z.string().max(200).optional().nullable(),
});

export const guestNoteSchema = z.object({
  note: z.string().min(1).max(500),
});

export type CreateTableInput = z.infer<typeof createTableSchema>;
export type UpdateTableInput = z.infer<typeof updateTableSchema>;
export type OperatingHoursInput = z.infer<typeof operatingHoursSchema>;
export type BlockSlotInput = z.infer<typeof blockSlotSchema>;
export type GuestNoteInput = z.infer<typeof guestNoteSchema>;
