import React, { useState } from 'react';
import { Reservation } from '../../models/types';
import StatusBadge from '../common/StatusBadge';
import { reservationService } from '../../services/reservationService';

interface ReservationCardProps {
  reservation: Reservation;
  onUpdated: () => void;
}

function formatDate(date: string) {
  return new Date(date + 'T00:00:00').toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });
}

function formatTime(time: string) {
  const [h, m] = time.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour = h > 12 ? h - 12 : h === 0 ? 12 : h;
  return `${hour}:${m.toString().padStart(2, '0')} ${period}`;
}

function isPastCutoff(date: string, time: string): boolean {
  const dt = new Date(`${date}T${time}:00`);
  return new Date() >= new Date(dt.getTime() - 2 * 60 * 60 * 1000);
}

const ReservationCard: React.FC<ReservationCardProps> = ({ reservation, onUpdated }) => {
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState('');

  const isUpcoming = !['cancelled', 'completed', 'no_show'].includes(reservation.status);
  const cutoffPassed = isPastCutoff(reservation.date, reservation.time);
  const canModify = isUpcoming && !cutoffPassed;

  const handleCancel = async () => {
    if (!window.confirm('Are you sure you want to cancel this reservation?')) return;
    setCancelling(true);
    setError('');
    try {
      await reservationService.cancel(reservation.id);
      onUpdated();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Failed to cancel';
      setError(msg);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="card card-elegant mb-3">
      <div className="card-body">
        <div className="d-flex justify-content-between align-items-start flex-wrap gap-2">
          <div>
            <div className="d-flex align-items-center gap-2 mb-1">
              <StatusBadge status={reservation.status} />
              {reservation.reminder_sent === 1 && (
                <span className="reminder-badge">Reminder sent</span>
              )}
            </div>
            <h6 className="mb-1" style={{ letterSpacing: '0.04em' }}>
              {reservation.table_label ?? 'Table'} &mdash; {reservation.table_location}
            </h6>
            <p className="mb-1 text-muted" style={{ fontSize: '0.9rem' }}>
              {formatDate(reservation.date)} at {formatTime(reservation.time)}
            </p>
            <p className="mb-1 text-muted" style={{ fontSize: '0.85rem' }}>
              Party of {reservation.party_size}
              {reservation.special_requests && (
                <span className="ms-2 fst-italic">— {reservation.special_requests}</span>
              )}
            </p>
            <p className="mb-0" style={{ fontSize: '0.78rem', color: 'var(--gold)', letterSpacing: '0.1em' }}>
              Confirmation: {reservation.confirmation_number}
            </p>
          </div>

          {canModify && (
            <div className="d-flex gap-2">
              <button
                className="btn btn-outline-secondary btn-sm"
                style={{ fontSize: '0.78rem' }}
                onClick={handleCancel}
                disabled={cancelling}
              >
                {cancelling ? 'Cancelling...' : 'Cancel'}
              </button>
            </div>
          )}

          {isUpcoming && cutoffPassed && (
            <span className="text-muted" style={{ fontSize: '0.78rem' }}>
              Within cutoff window
            </span>
          )}
        </div>

        {error && <div className="alert alert-danger mt-2 mb-0 py-1 px-2" style={{ fontSize: '0.82rem' }}>{error}</div>}
      </div>
    </div>
  );
};

export default ReservationCard;
