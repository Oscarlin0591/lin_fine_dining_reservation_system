import React, { useState, useEffect } from 'react';
import { Modal, Button } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { tableService } from '../../services/tableService';
import { reservationService } from '../../services/reservationService';
import { RestaurantTable } from '../../models/types';

const schema = z.object({
  guest_name: z.string().min(1, 'Guest name is required').max(100),
  guest_phone: z.string().regex(/^\+?[\d\s\-().]{7,20}$/, 'Invalid phone').optional().or(z.literal('')),
  table_id: z.string().min(1, 'Table is required'),
  date: z.string().min(1, 'Date is required'),
  time: z.string().min(1, 'Time is required'),
  party_size: z.coerce.number().int().min(1).max(20),
  special_requests: z.string().max(300).optional(),
});

type FormData = z.infer<typeof schema>;

interface ManualReservationModalProps {
  onClose: () => void;
  onCreated: () => void;
}

const ManualReservationModal: React.FC<ManualReservationModalProps> = ({ onClose, onCreated }) => {
  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [error, setError] = useState('');
  const today = new Date().toISOString().split('T')[0];

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { date: today, party_size: 2 },
  });

  useEffect(() => {
    tableService.getAll().then((t) => setTables(t.filter((tbl) => tbl.is_active)));
  }, []);

  const onSubmit = async (data: FormData) => {
    setError('');
    try {
      await reservationService.hostCreate({
        ...data,
        guest_phone: data.guest_phone || undefined,
        special_requests: data.special_requests || undefined,
      });
      onCreated();
      onClose();
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Failed to create reservation');
    }
  };

  return (
    <Modal show onHide={onClose} centered size="lg">
      <Modal.Header closeButton style={{ backgroundColor: 'var(--dark-navy)', borderBottom: '1px solid rgba(201,168,76,0.2)' }}>
        <Modal.Title style={{ color: 'var(--gold)', fontSize: '0.9rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
          Create Reservation
        </Modal.Title>
      </Modal.Header>
      <form onSubmit={handleSubmit(onSubmit)}>
        <Modal.Body>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label" style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.07em' }}>Guest Name *</label>
              <input className={`form-control ${errors.guest_name ? 'is-invalid' : ''}`} {...register('guest_name')} />
              {errors.guest_name && <div className="invalid-feedback">{errors.guest_name.message}</div>}
            </div>
            <div className="col-md-6">
              <label className="form-label" style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.07em' }}>Phone</label>
              <input className={`form-control ${errors.guest_phone ? 'is-invalid' : ''}`} {...register('guest_phone')} />
              {errors.guest_phone && <div className="invalid-feedback">{errors.guest_phone.message}</div>}
            </div>
            <div className="col-md-4">
              <label className="form-label" style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.07em' }}>Date *</label>
              <input type="date" className={`form-control ${errors.date ? 'is-invalid' : ''}`} {...register('date')} />
              {errors.date && <div className="invalid-feedback">{errors.date.message}</div>}
            </div>
            <div className="col-md-4">
              <label className="form-label" style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.07em' }}>Time *</label>
              <input type="time" className={`form-control ${errors.time ? 'is-invalid' : ''}`} {...register('time')} />
              {errors.time && <div className="invalid-feedback">{errors.time.message}</div>}
            </div>
            <div className="col-md-4">
              <label className="form-label" style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.07em' }}>Party Size *</label>
              <input type="number" min="1" max="20" className={`form-control ${errors.party_size ? 'is-invalid' : ''}`} {...register('party_size')} />
              {errors.party_size && <div className="invalid-feedback">{errors.party_size.message}</div>}
            </div>
            <div className="col-12">
              <label className="form-label" style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.07em' }}>Table *</label>
              <select className={`form-select ${errors.table_id ? 'is-invalid' : ''}`} {...register('table_id')}>
                <option value="">Select a table</option>
                {tables.map((t) => (
                  <option key={t.id} value={t.id}>{t.label} — {t.location} (seats {t.capacity})</option>
                ))}
              </select>
              {errors.table_id && <div className="invalid-feedback">{errors.table_id.message}</div>}
            </div>
            <div className="col-12">
              <label className="form-label" style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                Special Requests <span className="text-muted fw-normal">(max 300 chars)</span>
              </label>
              <textarea
                className={`form-control ${errors.special_requests ? 'is-invalid' : ''}`}
                rows={2}
                maxLength={300}
                {...register('special_requests')}
              />
            </div>
          </div>

          {error && <div className="alert alert-danger mt-3 py-2" style={{ fontSize: '0.85rem' }}>{error}</div>}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" size="sm" onClick={onClose}>Cancel</Button>
          <button type="submit" className="btn btn-gold btn-sm" disabled={isSubmitting}>
            {isSubmitting ? 'Creating...' : 'Create Reservation'}
          </button>
        </Modal.Footer>
      </form>
    </Modal>
  );
};

export default ManualReservationModal;
