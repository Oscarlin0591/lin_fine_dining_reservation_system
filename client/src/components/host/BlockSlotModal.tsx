import React, { useState, useEffect } from 'react';
import { Modal, Button } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { tableService } from '../../services/tableService';
import { RestaurantTable } from '../../models/types';

const schema = z.object({
  table_id: z.string().optional(),
  date: z.string().min(1, 'Date is required'),
  reason: z.string().max(200).optional(),
});

type FormData = z.infer<typeof schema>;

interface BlockSlotModalProps {
  onClose: () => void;
  onBlocked: () => void;
}

const BlockSlotModal: React.FC<BlockSlotModalProps> = ({ onClose, onBlocked }) => {
  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [error, setError] = useState('');
  const [warning, setWarning] = useState('');
  const today = new Date().toISOString().split('T')[0];

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { date: today },
  });

  useEffect(() => {
    tableService.getAll().then((t) => setTables(t.filter((tbl) => tbl.is_active)));
  }, []);

  const onSubmit = async (data: FormData) => {
    setError('');
    setWarning('');
    try {
      const result = await tableService.blockSlot({
        table_id: data.table_id || null,
        date: data.date,
        reason: data.reason || undefined,
      });
      if ((result as { _conflict_count?: number })._conflict_count) {
        setWarning(`Warning: ${(result as { _conflict_count?: number })._conflict_count} existing reservation(s) exist for this date. The slot has been blocked; please review affected reservations.`);
        setTimeout(() => { onBlocked(); onClose(); }, 2500);
        return;
      }
      onBlocked();
      onClose();
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Failed to block slot');
    }
  };

  return (
    <Modal show onHide={onClose} centered>
      <Modal.Header closeButton style={{ backgroundColor: 'var(--dark-navy)', borderBottom: '1px solid rgba(201,168,76,0.2)' }}>
        <Modal.Title style={{ color: 'var(--gold)', fontSize: '0.9rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
          Block Date / Table
        </Modal.Title>
      </Modal.Header>
      <form onSubmit={handleSubmit(onSubmit)}>
        <Modal.Body>
          <div className="mb-3">
            <label className="form-label" style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.07em' }}>Date *</label>
            <input type="date" className={`form-control ${errors.date ? 'is-invalid' : ''}`} {...register('date')} />
            {errors.date && <div className="invalid-feedback">{errors.date.message}</div>}
          </div>
          <div className="mb-3">
            <label className="form-label" style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
              Table <span className="text-muted fw-normal">(leave blank to block all tables)</span>
            </label>
            <select className="form-select" {...register('table_id')}>
              <option value="">All Tables</option>
              {tables.map((t) => <option key={t.id} value={t.id}>{t.label} — {t.location}</option>)}
            </select>
          </div>
          <div className="mb-3">
            <label className="form-label" style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.07em' }}>Reason</label>
            <input className="form-control" placeholder="e.g. Private event" {...register('reason')} />
          </div>
          {warning && <div className="alert alert-warning py-2" style={{ fontSize: '0.85rem' }}>{warning}</div>}
          {error && <div className="alert alert-danger py-2" style={{ fontSize: '0.85rem' }}>{error}</div>}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" size="sm" onClick={onClose}>Cancel</Button>
          <button type="submit" className="btn btn-gold btn-sm" disabled={isSubmitting}>
            {isSubmitting ? 'Blocking...' : 'Block'}
          </button>
        </Modal.Footer>
      </form>
    </Modal>
  );
};

export default BlockSlotModal;
