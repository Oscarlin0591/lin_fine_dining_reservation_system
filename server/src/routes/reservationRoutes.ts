import { Router, Request, Response } from 'express';
import { ReservationService } from '../services/ReservationService';
import { validate } from '../middleware/validate';
import { requireAuth, requireGuest } from '../middleware/authenticate';
import {
  availabilitySchema,
  createReservationSchema,
  updateReservationSchema,
} from '../schemas/reservationSchemas';

const router = Router();
const service = new ReservationService();

router.get('/availability', validate(availabilitySchema, 'query'), (req: Request, res: Response) => {
  try {
    const { date, party_size } = req.query as { date: string; party_size: string };
    const result = service.getAvailability(date, Number(party_size));
    res.json(result);
  } catch {
    res.status(500).json({ error: 'Failed to fetch availability' });
  }
});

router.get('/confirmation/:number', requireAuth, (req: Request, res: Response) => {
  const reservation = service.getReservationByConfirmation(req.params.number);
  if (!reservation) return res.status(404).json({ error: 'Reservation not found' });

  if (req.user!.role !== 'host' && reservation.user_id !== req.user!.id) {
    return res.status(403).json({ error: 'Access denied' });
  }
  res.json(reservation);
});

router.get('/my', requireGuest, (req: Request, res: Response) => {
  const reservations = service.getGuestReservations(req.user!.id);
  res.json(reservations);
});

router.post('/', requireGuest, validate(createReservationSchema), (req: Request, res: Response) => {
  try {
    const reservation = service.createReservation(req.body, req.user!.id, req.user!.name);
    res.status(201).json(reservation);
  } catch (err) {
    const msg = (err as Error).message;
    if (msg === 'TABLE_UNAVAILABLE') return res.status(409).json({ error: 'This table is no longer available for the selected time' });
    if (msg === 'TABLE_NOT_FOUND') return res.status(404).json({ error: 'Table not found' });
    if (msg === 'TABLE_TOO_SMALL') return res.status(400).json({ error: 'Table capacity is too small for your party size' });
    res.status(500).json({ error: 'Failed to create reservation' });
  }
});

router.put('/:id', requireGuest, validate(updateReservationSchema), (req: Request, res: Response) => {
  try {
    const reservation = service.updateGuestReservation(req.params.id, req.user!.id, req.body);
    res.json(reservation);
  } catch (err) {
    const msg = (err as Error).message;
    if (msg === 'NOT_FOUND') return res.status(404).json({ error: 'Reservation not found' });
    if (msg === 'FORBIDDEN') return res.status(403).json({ error: 'Access denied' });
    if (msg === 'PAST_CUTOFF') return res.status(400).json({ error: 'Reservations cannot be modified within 2 hours of the booking time' });
    if (msg === 'CANNOT_MODIFY') return res.status(400).json({ error: 'This reservation cannot be modified in its current state' });
    if (msg === 'TABLE_UNAVAILABLE') return res.status(409).json({ error: 'The requested table and time is not available' });
    res.status(500).json({ error: 'Failed to update reservation' });
  }
});

router.delete('/:id', requireGuest, (req: Request, res: Response) => {
  try {
    service.cancelGuestReservation(req.params.id, req.user!.id);
    res.json({ message: 'Reservation cancelled successfully' });
  } catch (err) {
    const msg = (err as Error).message;
    if (msg === 'NOT_FOUND') return res.status(404).json({ error: 'Reservation not found' });
    if (msg === 'FORBIDDEN') return res.status(403).json({ error: 'Access denied' });
    if (msg === 'PAST_CUTOFF') return res.status(400).json({ error: 'Reservations cannot be cancelled within 2 hours of the booking time' });
    if (msg === 'ALREADY_CANCELLED') return res.status(400).json({ error: 'Reservation is already cancelled' });
    res.status(500).json({ error: 'Failed to cancel reservation' });
  }
});

export default router;
