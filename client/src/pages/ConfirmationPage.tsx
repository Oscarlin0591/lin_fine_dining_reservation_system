import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { reservationService } from '../services/reservationService';
import { Reservation } from '../models/types';
import LoadingSpinner from '../components/common/LoadingSpinner';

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

const ConfirmationPage: React.FC = () => {
  const { number } = useParams<{ number: string }>();
  const [reservation, setReservation] = useState<Reservation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!number) return;
    reservationService.getByConfirmation(number)
      .then(setReservation)
      .catch(() => setError('Reservation not found.'))
      .finally(() => setLoading(false));
  }, [number]);

  if (loading) return <div className="py-5"><LoadingSpinner fullPage /></div>;
  if (error || !reservation) {
    return (
      <div className="container py-5 text-center">
        <p className="text-danger">{error || 'Reservation not found.'}</p>
        <Link to="/search" className="btn btn-gold mt-3">Make a Reservation</Link>
      </div>
    );
  }

  return (
    <div className="container py-5" style={{ maxWidth: '560px' }}>
      <div className="text-center mb-4">
        <div style={{ color: 'var(--gold)', fontSize: '2.5rem', marginBottom: '0.5rem' }}>
          <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" fill="currentColor" viewBox="0 0 16 16">
            <path d="M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0zm-3.97-3.03a.75.75 0 0 0-1.08.022L7.477 9.417 5.384 7.323a.75.75 0 0 0-1.06 1.06L6.97 11.03a.75.75 0 0 0 1.079-.02l3.992-4.99a.75.75 0 0 0-.01-1.05z"/>
          </svg>
        </div>
        <h1 className="page-title" style={{ fontSize: '1.5rem' }}>Reservation Confirmed</h1>
        <div className="section-divider" />
      </div>

      <div className="confirmation-box card p-4 mb-4">
        <div className="text-center mb-3">
          <div className="text-muted" style={{ fontSize: '0.75rem', letterSpacing: '0.12em', textTransform: 'uppercase' }}>
            Confirmation Number
          </div>
          <div style={{ fontSize: '1.8rem', letterSpacing: '0.2em', color: 'var(--gold)', fontFamily: 'monospace' }}>
            {reservation.confirmation_number}
          </div>
        </div>

        <hr style={{ borderColor: 'rgba(201,168,76,0.2)' }} />

        <table className="table table-borderless mb-0" style={{ fontSize: '0.9rem' }}>
          <tbody>
            <tr>
              <td className="text-muted ps-0" style={{ width: '40%' }}>Guest</td>
              <td>{reservation.guest_name}</td>
            </tr>
            <tr>
              <td className="text-muted ps-0">Date</td>
              <td>{formatDate(reservation.date)}</td>
            </tr>
            <tr>
              <td className="text-muted ps-0">Time</td>
              <td>{formatTime(reservation.time)}</td>
            </tr>
            <tr>
              <td className="text-muted ps-0">Party Size</td>
              <td>{reservation.party_size} {reservation.party_size === 1 ? 'guest' : 'guests'}</td>
            </tr>
            <tr>
              <td className="text-muted ps-0">Table</td>
              <td>{reservation.table_label} &mdash; {reservation.table_location}</td>
            </tr>
            {reservation.special_requests && (
              <tr>
                <td className="text-muted ps-0">Requests</td>
                <td className="fst-italic">{reservation.special_requests}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <p className="text-center text-muted" style={{ fontSize: '0.85rem' }}>
        A reminder will be sent 24 hours before your reservation. Please arrive 10 minutes early.
      </p>

      <p className="text-center text-muted" style={{ fontSize: '0.82rem' }}>
        Reservations may be modified or cancelled up to 2 hours before your booking time.
      </p>

      <div className="d-flex gap-3 justify-content-center mt-4">
        <Link to="/reservations" className="btn btn-outline-gold">My Reservations</Link>
        <Link to="/search" className="btn btn-gold">Book Another Table</Link>
      </div>
    </div>
  );
};

export default ConfirmationPage;
