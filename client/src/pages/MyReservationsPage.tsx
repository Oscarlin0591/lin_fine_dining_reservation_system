import React, { useEffect, useState, useCallback } from 'react';
import { reservationService } from '../services/reservationService';
import { Reservation } from '../models/types';
import ReservationCard from '../components/guest/ReservationCard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { Link } from 'react-router-dom';

const MyReservationsPage: React.FC = () => {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    reservationService.getMyReservations()
      .then(setReservations)
      .catch(() => setError('Failed to load reservations.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const today = new Date().toISOString().split('T')[0];

  const upcoming = reservations.filter(
    (r) => !['cancelled', 'completed', 'no_show'].includes(r.status) && r.date >= today
  ).sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));

  const past = reservations.filter(
    (r) => ['cancelled', 'completed', 'no_show'].includes(r.status) || r.date < today
  ).sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time));

  return (
    <div className="container py-5" style={{ maxWidth: '720px' }}>
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3">
        <div>
          <h1 className="page-title mb-0" style={{ fontSize: '1.4rem' }}>My Reservations</h1>
          <div className="section-divider" style={{ margin: '0.6rem 0 0' }} />
        </div>
        <Link to="/search" className="btn btn-gold btn-sm">New Reservation</Link>
      </div>

      {loading && <LoadingSpinner fullPage />}
      {error && <div className="alert alert-danger">{error}</div>}

      {!loading && !error && (
        <>
          <h2 style={{ fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--gold)', marginBottom: '1rem' }}>
            Upcoming
          </h2>
          {upcoming.length === 0 ? (
            <div className="text-center py-4 text-muted mb-4">
              <p>No upcoming reservations.</p>
              <Link to="/search" className="btn btn-outline-gold btn-sm">Reserve a Table</Link>
            </div>
          ) : (
            upcoming.map((r) => <ReservationCard key={r.id} reservation={r} onUpdated={load} />)
          )}

          {past.length > 0 && (
            <>
              <h2 style={{ fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted-custom)', marginTop: '2rem', marginBottom: '1rem' }}>
                Past
              </h2>
              {past.map((r) => <ReservationCard key={r.id} reservation={r} onUpdated={load} />)}
            </>
          )}
        </>
      )}
    </div>
  );
};

export default MyReservationsPage;
