import React, { useState, useEffect, useCallback } from 'react';
import { tableService } from '../services/tableService';
import { RestaurantTable } from '../models/types';
import TableFormModal from '../components/host/TableFormModal';
import LoadingSpinner from '../components/common/LoadingSpinner';

const TableManagerPage: React.FC = () => {
  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [loading, setLoading] = useState(true);
  const [editTarget, setEditTarget] = useState<RestaurantTable | undefined>(undefined);
  const [showAdd, setShowAdd] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    tableService.getAll()
      .then(setTables)
      .catch(() => setError('Failed to load tables.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleToggleActive = async (table: RestaurantTable) => {
    try {
      await tableService.update(table.id, { is_active: !table.is_active });
      load();
    } catch {
      alert('Failed to update table status.');
    }
  };

  const handleDelete = async (table: RestaurantTable) => {
    if (!window.confirm(`Delete ${table.label}? This cannot be undone.`)) return;
    try {
      await tableService.delete(table.id);
      load();
    } catch (err: unknown) {
      const data = (err as { response?: { data?: { error?: string; confirmations?: string[] } } })?.response?.data;
      if (data?.confirmations) {
        alert(`Cannot delete: active reservations exist (${data.confirmations.join(', ')})`);
      } else {
        alert(data?.error ?? 'Delete failed.');
      }
    }
  };

  return (
    <div className="container py-4" style={{ maxWidth: '900px' }}>
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <div>
          <h1 className="page-title mb-0" style={{ fontSize: '1.4rem' }}>Table Configuration</h1>
          <div className="section-divider" style={{ margin: '0.5rem 0 0' }} />
        </div>
        <button className="btn btn-gold btn-sm" onClick={() => setShowAdd(true)}>+ Add Table</button>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {loading ? (
        <LoadingSpinner fullPage />
      ) : (
        <div className="card card-elegant">
          <div className="card-header-elegant">All Tables ({tables.length})</div>
          <div className="table-responsive">
            <table className="table table-elegant align-middle mb-0">
              <thead>
                <tr>
                  <th>Label</th>
                  <th>Capacity</th>
                  <th>Location</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {tables.map((t) => (
                  <tr key={t.id} style={{ opacity: t.is_active ? 1 : 0.5 }}>
                    <td style={{ fontWeight: 500 }}>{t.label}</td>
                    <td>{t.capacity}</td>
                    <td>{t.location}</td>
                    <td>
                      <span className={`badge bg-${t.is_active ? 'success' : 'secondary'}`} style={{ fontSize: '0.72rem' }}>
                        {t.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <div className="d-flex gap-1">
                        <button
                          className="btn btn-sm btn-outline-secondary"
                          style={{ fontSize: '0.72rem', padding: '0.2rem 0.5rem' }}
                          onClick={() => { setEditTarget(t); }}
                        >
                          Edit
                        </button>
                        <button
                          className={`btn btn-sm btn-outline-${t.is_active ? 'warning' : 'success'}`}
                          style={{ fontSize: '0.72rem', padding: '0.2rem 0.5rem' }}
                          onClick={() => handleToggleActive(t)}
                        >
                          {t.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          className="btn btn-sm btn-outline-danger"
                          style={{ fontSize: '0.72rem', padding: '0.2rem 0.5rem' }}
                          onClick={() => handleDelete(t)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {tables.length === 0 && (
                  <tr>
                    <td colSpan={5} className="text-center text-muted py-4">No tables configured.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {(showAdd || editTarget) && (
        <TableFormModal
          table={editTarget}
          onClose={() => { setShowAdd(false); setEditTarget(undefined); }}
          onSaved={load}
        />
      )}
    </div>
  );
};

export default TableManagerPage;
