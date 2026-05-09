import { Router, Request, Response } from 'express';
import { TableService } from '../services/TableService';
import { validate } from '../middleware/validate';
import { requireHost } from '../middleware/authenticate';
import {
  createTableSchema,
  updateTableSchema,
  operatingHoursSchema,
  blockSlotSchema,
} from '../schemas/tableSchemas';

const router = Router();
const service = new TableService();

router.get('/', (req: Request, res: Response) => {
  res.json(service.getAllTables());
});

router.post('/', requireHost, validate(createTableSchema), (req: Request, res: Response) => {
  try {
    const table = service.createTable(req.body);
    res.status(201).json(table);
  } catch {
    res.status(500).json({ error: 'Failed to create table' });
  }
});

router.put('/:id', requireHost, validate(updateTableSchema), (req: Request, res: Response) => {
  try {
    const table = service.updateTable(req.params.id, req.body);
    res.json(table);
  } catch (err) {
    const msg = (err as Error).message;
    if (msg === 'NOT_FOUND') return res.status(404).json({ error: 'Table not found' });
    res.status(500).json({ error: 'Failed to update table' });
  }
});

router.delete('/:id', requireHost, (req: Request, res: Response) => {
  try {
    service.deleteTable(req.params.id);
    res.json({ message: 'Table deleted' });
  } catch (err) {
    const msg = (err as Error).message;
    if (msg === 'NOT_FOUND') return res.status(404).json({ error: 'Table not found' });
    if (msg.startsWith('HAS_RESERVATIONS:')) {
      return res.status(409).json({
        error: 'Cannot delete table with upcoming reservations',
        confirmations: msg.split(':')[1].split(','),
      });
    }
    res.status(500).json({ error: 'Failed to delete table' });
  }
});

router.get('/hours', (req: Request, res: Response) => {
  res.json(service.getOperatingHours());
});

router.put('/hours', requireHost, validate(operatingHoursSchema), (req: Request, res: Response) => {
  try {
    const hours = service.updateOperatingHours(req.body, req.user!.id);
    res.json(hours);
  } catch {
    res.status(500).json({ error: 'Failed to update operating hours' });
  }
});

router.get('/blocked', requireHost, (req: Request, res: Response) => {
  const { date } = req.query as { date?: string };
  res.json(service.getBlockedSlots(date));
});

router.post('/blocked', requireHost, validate(blockSlotSchema), (req: Request, res: Response) => {
  try {
    const slot = service.createBlockedSlot(req.body, req.user!.id);
    const status = (slot as { _conflict_count?: number })._conflict_count ? 207 : 201;
    res.status(status).json(slot);
  } catch {
    res.status(500).json({ error: 'Failed to block slot' });
  }
});

router.delete('/blocked/:id', requireHost, (req: Request, res: Response) => {
  try {
    service.deleteBlockedSlot(req.params.id);
    res.json({ message: 'Block removed' });
  } catch (err) {
    const msg = (err as Error).message;
    if (msg === 'NOT_FOUND') return res.status(404).json({ error: 'Blocked slot not found' });
    res.status(500).json({ error: 'Failed to remove block' });
  }
});

export default router;
