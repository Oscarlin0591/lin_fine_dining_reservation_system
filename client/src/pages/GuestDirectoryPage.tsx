import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { guestService } from '../services/guestService';
import LoadingSpinner from '../components/common/LoadingSpinner';

interface GuestRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  reservation_count: number;
  created_at: number;
}

const GuestDirectoryPage: React.FC = () => {
  const [guests, setGuests] = useState<GuestRow[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    guestService.getAll(search || undefined)
      .then((data) => setGuests(data as GuestRow[]))
      .finally(() => setLoading(false));
  }, [search]);

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <div className="container py-4" style={{ maxWidth: '860px' }}>
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <div>
          <h1 className="page-title mb-0" style={{ fontSize: '1.4rem' }}>Guest Directory</h1>
          <div className="section-divider" style={{ margin: '0.5rem 0 0', marginLeft: 0 }} />
        </div>
        <input
          type="text"
          className="form-control"
          placeholder="Search by name or email..."
          style={{ maxWidth: '280px' }}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <LoadingSpinner fullPage />
      ) : (
        <div className="card card-elegant">
          <div className="card-header-elegant">
            {guests.length} Guest{guests.length !== 1 ? 's' : ''}
          </div>
          <div className="table-responsive">
            <table className="table table-elegant align-middle mb-0">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Reservations</th>
                  <th>Member Since</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {guests.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center text-muted py-4">No guests found.</td>
                  </tr>
                ) : (
                  guests.map((g) => (
                    <tr key={g.id}>
                      <td style={{ fontWeight: 500 }}>{g.name}</td>
                      <td style={{ fontSize: '0.85rem' }}>{g.email}</td>
                      <td style={{ fontSize: '0.85rem' }}>{g.phone ?? '—'}</td>
                      <td>{g.reservation_count}</td>
                      <td style={{ fontSize: '0.82rem', color: '#6c757d' }}>
                        {new Date(g.created_at * 1000).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                      </td>
                      <td>
                        <Link
                          to={`/host/guests/${g.id}`}
                          className="btn btn-sm btn-outline-secondary"
                          style={{ fontSize: '0.72rem', padding: '0.2rem 0.5rem' }}
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default GuestDirectoryPage;
