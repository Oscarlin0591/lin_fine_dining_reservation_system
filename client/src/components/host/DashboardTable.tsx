import React from 'react';
import { Reservation } from '../../models/types';
import StatusBadge from '../common/StatusBadge';

interface DashboardTableProps {
  reservations: Reservation[];
  onStatusUpdate: (reservation: Reservation) => void;
  onEdit: (reservation: Reservation) => void;
  onCancel: (reservation: Reservation) => void;
}

function formatTime(time: string) {
  const [h, m] = time.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour = h > 12 ? h - 12 : h === 0 ? 12 : h;
  return `${hour}:${m.toString().padStart(2, '0')} ${period}`;
}

const DashboardTable: React.FC<DashboardTableProps> = ({ reservations, onStatusUpdate, onEdit, onCancel }) => {
  if (reservations.length === 0) {
    return (
      <div className="text-center py-5 text-muted">
        <p style={{ letterSpacing: '0.06em' }}>No reservations for this date.</p>
      </div>
    );
  }

  return (
    <div className="table-responsive">
      <table className="table table-elegant align-middle mb-0">
        <thead>
          <tr>
            <th>Time</th>
            <th>Guest</th>
            <th>Table</th>
            <th>Party</th>
            <th>Status</th>
            <th>Confirmation</th>
            <th>Notes</th>
            <th style={{ minWidth: '160px' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {reservations.map((r) => (
            <tr key={r.id}>
              <td style={{ fontWeight: 500 }}>{formatTime(r.time)}</td>
              <td>
                <div>{r.guest_name}</div>
                {r.guest_phone && <div className="text-muted" style={{ fontSize: '0.78rem' }}>{r.guest_phone}</div>}
              </td>
              <td>
                <div style={{ fontSize: '0.88rem' }}>{r.table_label}</div>
                <div className="text-muted" style={{ fontSize: '0.76rem' }}>{r.table_location}</div>
              </td>
              <td>{r.party_size}</td>
              <td><StatusBadge status={r.status} /></td>
              <td>
                <code style={{ fontSize: '0.78rem', color: 'var(--gold)' }}>{r.confirmation_number}</code>
              </td>
              <td>
                {r.special_requests && (
                  <span
                    className="text-muted"
                    style={{ fontSize: '0.76rem', cursor: 'help' }}
                    title={r.special_requests}
                  >
                    {r.special_requests.length > 30 ? r.special_requests.substring(0, 30) + '...' : r.special_requests}
                  </span>
                )}
              </td>
              <td>
                <div className="d-flex gap-1 flex-wrap">
                  {!['cancelled', 'completed', 'no_show'].includes(r.status) && (
                    <>
                      <button
                        className="btn btn-sm btn-outline-primary"
                        style={{ fontSize: '0.72rem', padding: '0.2rem 0.5rem' }}
                        onClick={() => onStatusUpdate(r)}
                      >
                        Status
                      </button>
                      <button
                        className="btn btn-sm btn-outline-secondary"
                        style={{ fontSize: '0.72rem', padding: '0.2rem 0.5rem' }}
                        onClick={() => onEdit(r)}
                      >
                        Edit
                      </button>
                      <button
                        className="btn btn-sm btn-outline-danger"
                        style={{ fontSize: '0.72rem', padding: '0.2rem 0.5rem' }}
                        onClick={() => onCancel(r)}
                      >
                        Cancel
                      </button>
                    </>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default DashboardTable;
