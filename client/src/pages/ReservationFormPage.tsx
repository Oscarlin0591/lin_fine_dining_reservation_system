import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../contexts/AuthContext';
import { reservationService } from '../services/reservationService';

const schema = z.object({
  special_requests: z.string().max(300, 'Maximum 300 characters').optional(),
});

type FormData = z.infer<typeof schema>;

function formatTime(time: string) {
  const [h, m] = time.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour = h > 12 ? h - 12 : h === 0 ? 12 : h;
  return `${hour}:${m.toString().padStart(2, '0')} ${period}`;
}

function formatDate(date: string) {
  return new Date(date + 'T00:00:00').toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });
}

const ReservationFormPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [serverError, setServerError] = useState('');

  const tableId = searchParams.get('tableId') ?? '';
  const date = searchParams.get('date') ?? '';
  const time = searchParams.get('time') ?? '';
  const partySize = Number(searchParams.get('partySize') ?? 2);

  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const specialRequests = watch('special_requests') ?? '';

  const onSubmit = async (data: FormData) => {
    setServerError('');
    try {
      const reservation = await reservationService.create({
        table_id: tableId,
        date,
        time,
        party_size: partySize,
        special_requests: data.special_requests || undefined,
      });
      navigate(`/reservations/confirmation/${reservation.confirmation_number}`);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      setServerError(msg ?? 'Failed to complete reservation. Please try again.');
    }
  };

  if (!tableId || !date || !time) {
    return (
      <div className="container py-5 text-center">
        <p className="text-muted">Missing reservation details. Please start from the search page.</p>
        <Link to="/search" className="btn btn-gold mt-3">Search Tables</Link>
      </div>
    );
  }

  return (
    <div className="container py-5" style={{ maxWidth: '520px' }}>
      <div className="text-center mb-4">
        <h1 className="page-title" style={{ fontSize: '1.5rem' }}>Confirm Reservation</h1>
        <div className="section-divider" />
      </div>

      <div className="card card-elegant p-4 mb-3">
        <div className="mb-2" style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--gold)' }}>
          Reservation Details
        </div>
        <table className="table table-borderless mb-0" style={{ fontSize: '0.9rem' }}>
          <tbody>
            <tr>
              <td className="text-muted ps-0" style={{ width: '40%' }}>Guest</td>
              <td>{user?.name}</td>
            </tr>
            <tr>
              <td className="text-muted ps-0">Date</td>
              <td>{formatDate(date)}</td>
            </tr>
            <tr>
              <td className="text-muted ps-0">Time</td>
              <td>{formatTime(time)}</td>
            </tr>
            <tr>
              <td className="text-muted ps-0">Party Size</td>
              <td>{partySize} {partySize === 1 ? 'guest' : 'guests'}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="card card-elegant p-4">
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="mb-4">
            <label className="form-label" style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Special Requests{' '}
              <span className="text-muted fw-normal" style={{ textTransform: 'none', letterSpacing: 0 }}>
                (optional — max 300 characters)
              </span>
            </label>
            <textarea
              className={`form-control ${errors.special_requests ? 'is-invalid' : ''}`}
              rows={3}
              maxLength={300}
              placeholder="Dietary restrictions, seating preferences, occasion notes..."
              {...register('special_requests')}
            />
            <div className="d-flex justify-content-between mt-1">
              {errors.special_requests
                ? <div className="text-danger" style={{ fontSize: '0.82rem' }}>{errors.special_requests.message}</div>
                : <span />
              }
              <span className="text-muted" style={{ fontSize: '0.78rem' }}>{specialRequests.length}/300</span>
            </div>
          </div>

          {serverError && (
            <div className="alert alert-danger py-2 mb-3" style={{ fontSize: '0.85rem' }}>{serverError}</div>
          )}

          <div className="d-grid gap-2">
            <button type="submit" className="btn btn-gold" disabled={isSubmitting}>
              {isSubmitting ? 'Confirming...' : 'Confirm Reservation'}
            </button>
            <Link to="/search" className="btn btn-outline-secondary btn-sm">Back to Search</Link>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ReservationFormPage;
