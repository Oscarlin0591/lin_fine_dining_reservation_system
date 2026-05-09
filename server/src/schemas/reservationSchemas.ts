import { z } from 'zod';

export const availabilitySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'),
  party_size: z.coerce.number().int().min(1).max(20),
});

export const createReservationSchema = z.object({
  table_id: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'),
  time: z.string().regex(/^\d{2}:\d{2}$/, 'Time must be in HH:MM format'),
  party_size: z.number().int().min(1).max(20),
  special_requests: z.string().max(300).optional().nullable(),
});

export const hostCreateReservationSchema = createReservationSchema.extend({
  guest_name: z.string().min(1).max(100),
  guest_phone: z
    .string()
    .regex(/^\+?[\d\s\-().]{7,20}$/, 'Invalid phone number format')
    .optional()
    .nullable(),
});

export const updateReservationSchema = z.object({
  table_id: z.string().min(1).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  time: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  party_size: z.number().int().min(1).max(20).optional(),
  special_requests: z.string().max(300).optional().nullable(),
});

export const updateStatusSchema = z.object({
  status: z.enum(['seated', 'completed', 'no_show', 'cancelled']),
});

export type AvailabilityInput = z.infer<typeof availabilitySchema>;
export type CreateReservationInput = z.infer<typeof createReservationSchema>;
export type HostCreateReservationInput = z.infer<typeof hostCreateReservationSchema>;
export type UpdateReservationInput = z.infer<typeof updateReservationSchema>;
export type UpdateStatusInput = z.infer<typeof updateStatusSchema>;
