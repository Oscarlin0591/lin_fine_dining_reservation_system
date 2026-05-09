import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { tableService } from '../services/tableService';
import { OperatingHours, BlockedSlot } from '../models/types';
import LoadingSpinner from '../components/common/LoadingSpinner';
import BlockSlotModal from '../components/host/BlockSlotModal';

const schema = z.object({
  open_time: z.string().regex(/^\d{2}:\d{2}$/, 'Required'),
  close_time: z.string().regex(/^\d{2}:\d{2}$/, 'Required'),
  slot_duration_minutes: z.coerce.number().int().min(15).max(120),
});

type FormData = z.infer<typeof schema>;

const OperatingHoursPage: React.FC = () => {
  const [hours, setHours] = useState<OperatingHours | null>(null);
  const [blockedSlots, setBlockedSlots] = useState<BlockedSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState(false);
  const [serverError, setServerError] = useState('');
  const [showBlockModal, setShowBlockModal] = useState(false);

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const load = () => {
    setLoading(true);
    Promise.all([tableService.getHours(), tableService.getBlockedSlots()])
      .then(([h, b]) => { setHours(h); setBlockedSlots(b); reset(h); })
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const onSubmit = async (data: FormData) => {
    setSuccess(false);
    setServerError('');
    try {
      const updated = await tableService.updateHours(data);
      setHours(updated);
      setSuccess(true);
    } catch {
      setServerError('Failed to update operating hours.');
    }
  };

  const handleRemoveBlock = async (id: string) => {
    if (!window.confirm('Remove this block?')) return;
    try {
      await tableService.unblockSlot(id);
      load();
    } catch {
      alert('Failed to remove block.');
    }
  };

  if (loading) return <LoadingSpinner fullPage />;

  return (
    <div className="container py-4" style={{ maxWidth: '700px' }}>
      <div className="mb-4">
        <h1 className="page-title mb-0" style={{ fontSize: '1.4rem' }}>Operating Hours</h1>
        <div className="section-divider" style={{ margin: '0.5rem 0 0', marginLeft: 0 }} />
      </div>

      <div className="card card-elegant p-4 mb-4">
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="row g-3">
            <div className="col-md-4">
              <label className="form-label" style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                Opening Time
              </label>
              <input type="time" className={`form-control ${errors.open_time ? 'is-invalid' : ''}`} {...register('open_time')} />
              {errors.open_time && <div className="invalid-feedback">{errors.open_time.message}</div>}
            </div>
            <div className="col-md-4">
              <label className="form-label" style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                Closing Time
              </label>
              <input type="time" className={`form-control ${errors.close_time ? 'is-invalid' : ''}`} {...register('close_time')} />
              {errors.close_time && <div className="invalid-feedback">{errors.close_time.message}</div>}
            </div>
            <div className="col-md-4">
              <label className="form-label" style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                Slot (mins)
              </label>
              <select className={`form-select ${errors.slot_duration_minutes ? 'is-invalid' : ''}`} {...register('slot_duration_minutes')}>
                {[15, 30, 45, 60].map((m) => <option key={m} value={m}>{m} min</option>)}
              </select>
            </div>
          </div>

          {success && <div className="alert alert-success py-2 mt-3 mb-0" style={{ fontSize: '0.85rem' }}>Hours updated.</div>}
          {serverError && <div className="alert alert-danger py-2 mt-3 mb-0" style={{ fontSize: '0.85rem' }}>{serverError}</div>}

          <button type="submit" className="btn btn-gold mt-3" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : 'Save Hours'}
          </button>
        </form>
      </div>

      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2 style={{ fontSize: '1rem', textTransform: 'uppercase', letterSpacing: '0.08em', margin: 0 }}>Blocked Dates</h2>
        <button className="btn btn-outline-secondary btn-sm" onClick={() => setShowBlockModal(true)}>+ Block Date</button>
      </div>

      {blockedSlots.length === 0 ? (
        <p className="text-muted" style={{ fontSize: '0.88rem' }}>No dates or tables are currently blocked.</p>
      ) : (
        <div className="card card-elegant">
          <div className="table-responsive">
            <table className="table table-elegant align-middle mb-0">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Table</th>
                  <th>Reason</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {blockedSlots.map((b) => (
                  <tr key={b.id}>
                    <td>{b.date}</td>
                    <td>{b.table_id ? b.table_id : <span className="text-muted fst-italic">All tables</span>}</td>
                    <td className="text-muted" style={{ fontSize: '0.85rem' }}>{b.reason ?? '—'}</td>
                    <td>
                      <button
                        className="btn btn-sm btn-outline-danger"
                        style={{ fontSize: '0.72rem', padding: '0.2rem 0.5rem' }}
                        onClick={() => handleRemoveBlock(b.id)}
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showBlockModal && (
        <BlockSlotModal onClose={() => setShowBlockModal(false)} onBlocked={load} />
      )}
    </div>
  );
};

export default OperatingHoursPage;
