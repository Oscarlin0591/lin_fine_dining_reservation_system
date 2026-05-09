import { Router, Request, Response } from 'express';
import { GuestService } from '../services/GuestService';
import { ReservationService } from '../services/ReservationService';
import { validate } from '../middleware/validate';
import { requireHost } from '../middleware/authenticate';
import { guestNoteSchema } from '../schemas/tableSchemas';
import { hostCreateReservationSchema, updateReservationSchema, updateStatusSchema } from '../schemas/reservationSchemas';

const router = Router();
const guestService = new GuestService();
const reservationService = new ReservationService();

router.get('/', requireHost, (req: Request, res: Response) => {
  const { q } = req.query as { q?: string };
  if (q) return res.json(guestService.searchGuests(q));
  res.json(guestService.getAllGuests());
});

router.get('/:userId', requireHost, (req: Request, res: Response) => {
  try {
    const profile = guestService.getGuestProfile(req.params.userId);
    res.json(profile);
  } catch (err) {
    const msg = (err as Error).message;
    if (msg === 'NOT_FOUND') return res.status(404).json({ error: 'Guest not found' });
    res.status(500).json({ error: 'Failed to fetch guest profile' });
  }
});

router.post('/:userId/notes', requireHost, validate(guestNoteSchema), (req: Request, res: Response) => {
  try {
    const note = guestService.addNote(req.params.userId, req.body, req.user!.id);
    res.status(201).json(note);
  } catch (err) {
    const msg = (err as Error).message;
    if (msg === 'GUEST_NOT_FOUND') return res.status(404).json({ error: 'Guest not found' });
    res.status(500).json({ error: 'Failed to add note' });
  }
});

router.put('/:userId/notes/:noteId', requireHost, validate(guestNoteSchema), (req: Request, res: Response) => {
  try {
    const note = guestService.updateNote(req.params.noteId, req.body, req.user!.id);
    res.json(note);
  } catch (err) {
    const msg = (err as Error).message;
    if (msg === 'NOT_FOUND') return res.status(404).json({ error: 'Note not found' });
    if (msg === 'FORBIDDEN') return res.status(403).json({ error: 'Access denied' });
    res.status(500).json({ error: 'Failed to update note' });
  }
});

router.delete('/:userId/notes/:noteId', requireHost, (req: Request, res: Response) => {
  try {
    guestService.deleteNote(req.params.noteId, req.user!.id);
    res.json({ message: 'Note deleted' });
  } catch (err) {
    const msg = (err as Error).message;
    if (msg === 'NOT_FOUND') return res.status(404).json({ error: 'Note not found' });
    res.status(500).json({ error: 'Failed to delete note' });
  }
});

router.get('/reservations/daily', requireHost, (req: Request, res: Response) => {
  const { date, search } = req.query as { date?: string; search?: string };
  const today = new Date().toISOString().split('T')[0];
  const reservations = reservationService.getDailyReservations(date ?? today, search);
  res.json(reservations);
});

router.get('/reservations/search', requireHost, (req: Request, res: Response) => {
  const { q } = req.query as { q?: string };
  if (!q) return res.json([]);
  res.json(reservationService.searchReservations(q));
});

router.post('/reservations', requireHost, validate(hostCreateReservationSchema), (req: Request, res: Response) => {
  try {
    const reservation = reservationService.createReservationByHost(req.body, req.user!.id);
    res.status(201).json(reservation);
  } catch (err) {
    const msg = (err as Error).message;
    if (msg === 'TABLE_UNAVAILABLE') return res.status(409).json({ error: 'Table is not available for the selected time' });
    if (msg === 'TABLE_NOT_FOUND') return res.status(404).json({ error: 'Table not found' });
    res.status(500).json({ error: 'Failed to create reservation' });
  }
});

router.put('/reservations/:id', requireHost, validate(updateReservationSchema), (req: Request, res: Response) => {
  try {
    const reservation = reservationService.updateHostReservation(req.params.id, req.body, req.user!.id);
    res.json(reservation);
  } catch (err) {
    const msg = (err as Error).message;
    if (msg === 'NOT_FOUND') return res.status(404).json({ error: 'Reservation not found' });
    if (msg === 'CANNOT_MODIFY') return res.status(400).json({ error: 'Reservation cannot be modified in its current state' });
    if (msg === 'TABLE_UNAVAILABLE') return res.status(409).json({ error: 'Table is not available' });
    res.status(500).json({ error: 'Failed to update reservation' });
  }
});

router.patch('/reservations/:id/status', requireHost, validate(updateStatusSchema), (req: Request, res: Response) => {
  try {
    const reservation = reservationService.updateStatus(req.params.id, req.body.status, req.user!.id);
    res.json(reservation);
  } catch (err) {
    const msg = (err as Error).message;
    if (msg === 'NOT_FOUND') return res.status(404).json({ error: 'Reservation not found' });
    if (msg.startsWith('INVALID_TRANSITION:')) {
      const [, from, to] = msg.split(':');
      return res.status(400).json({ error: `Cannot transition from '${from}' to '${to}'` });
    }
    res.status(500).json({ error: 'Failed to update status' });
  }
});

router.delete('/reservations/:id', requireHost, (req: Request, res: Response) => {
  try {
    reservationService.cancelHostReservation(req.params.id, req.user!.id);
    res.json({ message: 'Reservation cancelled' });
  } catch (err) {
    const msg = (err as Error).message;
    if (msg === 'NOT_FOUND') return res.status(404).json({ error: 'Reservation not found' });
    if (msg === 'ALREADY_CANCELLED') return res.status(400).json({ error: 'Reservation is already cancelled' });
    res.status(500).json({ error: 'Failed to cancel reservation' });
  }
});

export default router;
