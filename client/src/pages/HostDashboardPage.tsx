import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import DashboardTable from '../components/host/DashboardTable';
import StatusUpdateModal from '../components/host/StatusUpdateModal';
import ManualReservationModal from '../components/host/ManualReservationModal';
import BlockSlotModal from '../components/host/BlockSlotModal';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { reservationService } from '../services/reservationService';
import { Reservation } from '../models/types';

const HostDashboardPage: React.FC = () => {
  const today = new Date().toISOString().split('T')[0];
  const [date, setDate] = useState(today);
  const [search, setSearch] = useState('');
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [statusTarget, setStatusTarget] = useState<Reservation | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [showBlock, setShowBlock] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    reservationService.getDailyReservations(date, search || undefined)
      .then(setReservations)
      .catch(() => setError('Failed to load reservations.'))
      .finally(() => setLoading(false));
  }, [date, search]);

  useEffect(() => { load(); }, [load]);

  const handleCancel = async (r: Reservation) => {
    if (!window.confirm(`Cancel reservation for ${r.guest_name}?`)) return;
    try {
      await reservationService.hostCancel(r.id);
      load();
    } catch (err: unknown) {
      alert((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Cancel failed');
    }
  };

  const formatDisplayDate = (d: string) =>
    new Date(d + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

  const counts = {
    confirmed: reservations.filter((r) => r.status === 'confirmed').length,
    seated: reservations.filter((r) => r.status === 'seated').length,
    completed: reservations.filter((r) => r.status === 'completed').length,
    no_show: reservations.filter((r) => r.status === 'no_show').length,
  };

  return (
    <div className="container-fluid py-4" style={{ maxWidth: '1200px' }}>
      <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-3">
        <div>
          <h1 className="page-title mb-0" style={{ fontSize: '1.4rem' }}>Dashboard</h1>
          <p className="text-muted mb-0 mt-1" style={{ fontSize: '0.85rem', letterSpacing: '0.04em' }}>
            {formatDisplayDate(date)}
          </p>
        </div>
        <div className="d-flex gap-2 flex-wrap">
          <button className="btn btn-outline-secondary btn-sm" onClick={() => setShowBlock(true)}>
            Block Date / Table
          </button>
          <button className="btn btn-gold btn-sm" onClick={() => setShowCreate(true)}>
            + New Reservation
          </button>
        </div>
      </div>

      <div className="row g-2 mb-3">
        {[
          { label: 'Confirmed', value: counts.confirmed, color: '#198754' },
          { label: 'Seated', value: counts.seated, color: '#0d6efd' },
          { label: 'Completed', value: counts.completed, color: '#6c757d' },
          { label: 'No Show', value: counts.no_show, color: '#ffc107' },
        ].map((stat) => (
          <div className="col-6 col-md-3" key={stat.label}>
            <div className="card card-elegant p-3 text-center">
              <div style={{ fontSize: '1.6rem', fontWeight: 300, color: stat.color }}>{stat.value}</div>
              <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: '#6c757d' }}>{stat.label}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="card card-elegant">
        <div className="card-header-elegant d-flex justify-content-between align-items-center flex-wrap gap-2">
          <span>Reservations</span>
          <div className="d-flex gap-2">
            <input
              type="date"
              className="form-control form-control-sm"
              style={{ width: '160px', backgroundColor: 'rgba(255,255,255,0.1)', borderColor: 'rgba(201,168,76,0.3)', color: '#fff' }}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
            <input
              type="text"
              className="form-control form-control-sm"
              placeholder="Search guest or confirmation..."
              style={{ width: '220px', backgroundColor: 'rgba(255,255,255,0.1)', borderColor: 'rgba(201,168,76,0.3)', color: '#fff' }}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
        <div className="card-body p-0">
          {loading ? (
            <div className="py-4 text-center"><LoadingSpinner /></div>
          ) : error ? (
            <div className="p-3 text-danger">{error}</div>
          ) : (
            <DashboardTable
              reservations={reservations}
              onStatusUpdate={setStatusTarget}
              onEdit={() => {}}
              onCancel={handleCancel}
            />
          )}
        </div>
      </div>

      <div className="mt-3 d-flex gap-3 flex-wrap" style={{ fontSize: '0.82rem' }}>
        <Link to="/host/tables" className="text-decoration-none" style={{ color: 'var(--gold)' }}>Manage Tables</Link>
        <Link to="/host/hours" className="text-decoration-none" style={{ color: 'var(--gold)' }}>Operating Hours</Link>
        <Link to="/host/guests" className="text-decoration-none" style={{ color: 'var(--gold)' }}>Guest Directory</Link>
      </div>

      {statusTarget && (
        <StatusUpdateModal
          reservation={statusTarget}
          onClose={() => setStatusTarget(null)}
          onUpdated={load}
        />
      )}
      {showCreate && (
        <ManualReservationModal
          onClose={() => setShowCreate(false)}
          onCreated={load}
        />
      )}
      {showBlock && (
        <BlockSlotModal
          onClose={() => setShowBlock(false)}
          onBlocked={load}
        />
      )}
    </div>
  );
};

export default HostDashboardPage;
