import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { guestService } from '../services/guestService';
import { GuestProfile } from '../models/types';
import StatusBadge from '../components/common/StatusBadge';
import GuestNoteModal from '../components/host/GuestNoteModal';
import LoadingSpinner from '../components/common/LoadingSpinner';

function formatDate(date: string) {
  return new Date(date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatTime(time: string) {
  const [h, m] = time.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour = h > 12 ? h - 12 : h === 0 ? 12 : h;
  return `${hour}:${m.toString().padStart(2, '0')} ${period}`;
}

const GuestHistoryPage: React.FC = () => {
  const { userId } = useParams<{ userId: string }>();
  const [profile, setProfile] = useState<GuestProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [editNote, setEditNote] = useState<{ id: string; note: string } | null>(null);

  const load = useCallback(() => {
    if (!userId) return;
    setLoading(true);
    guestService.getProfile(userId)
      .then(setProfile)
      .catch(() => setError('Guest not found.'))
      .finally(() => setLoading(false));
  }, [userId]);

  useEffect(() => { load(); }, [load]);

  const handleDeleteNote = async (noteId: string) => {
    if (!window.confirm('Delete this note?')) return;
    try {
      await guestService.deleteNote(userId!, noteId);
      load();
    } catch {
      alert('Failed to delete note.');
    }
  };

  if (loading) return <LoadingSpinner fullPage />;
  if (error || !profile) {
    return (
      <div className="container py-5 text-center">
        <p className="text-danger">{error || 'Guest not found.'}</p>
        <Link to="/host/guests" className="btn btn-gold mt-3">Back to Guests</Link>
      </div>
    );
  }

  return (
    <div className="container py-4" style={{ maxWidth: '900px' }}>
      <div className="mb-3">
        <Link to="/host/guests" className="text-muted text-decoration-none" style={{ fontSize: '0.82rem' }}>
          &larr; Guest Directory
        </Link>
      </div>

      <div className="row g-4">
        <div className="col-md-4">
          <div className="card card-elegant p-4">
            <div className="mb-3">
              <div className="fw-bold" style={{ fontSize: '1.1rem' }}>{profile.name}</div>
              <div className="text-muted" style={{ fontSize: '0.85rem' }}>{profile.email}</div>
              {profile.phone && <div className="text-muted" style={{ fontSize: '0.85rem' }}>{profile.phone}</div>}
              {profile.dietary_preferences && (
                <div className="mt-2" style={{ fontSize: '0.82rem' }}>
                  <span className="text-muted">Dietary: </span>{profile.dietary_preferences}
                </div>
              )}
            </div>
            <div className="text-muted" style={{ fontSize: '0.8rem' }}>
              {profile.reservations.length} reservation(s) on record
            </div>
          </div>

          <div className="card card-elegant mt-3">
            <div className="card-header-elegant d-flex justify-content-between align-items-center">
              <span>Internal Notes</span>
              <button
                className="btn btn-sm"
                style={{ fontSize: '0.75rem', color: 'var(--gold)', padding: 0 }}
                onClick={() => { setEditNote(null); setShowNoteModal(true); }}
              >
                + Add
              </button>
            </div>
            <div className="card-body p-3">
              {profile.notes.length === 0 ? (
                <p className="text-muted mb-0" style={{ fontSize: '0.85rem' }}>No notes.</p>
              ) : (
                profile.notes.map((n) => (
                  <div key={n.id} className="mb-3 pb-3 border-bottom">
                    <p className="mb-1" style={{ fontSize: '0.88rem' }}>{n.note}</p>
                    <div className="d-flex justify-content-between align-items-center">
                      <span className="text-muted" style={{ fontSize: '0.75rem' }}>
                        By {n.host_name} &bull; {new Date(n.created_at * 1000).toLocaleDateString()}
                      </span>
                      <div className="d-flex gap-1">
                        <button
                          className="btn btn-link btn-sm p-0"
                          style={{ fontSize: '0.72rem', color: 'var(--gold)' }}
                          onClick={() => { setEditNote({ id: n.id, note: n.note }); setShowNoteModal(true); }}
                        >
                          Edit
                        </button>
                        <button
                          className="btn btn-link btn-sm p-0 text-danger"
                          style={{ fontSize: '0.72rem' }}
                          onClick={() => handleDeleteNote(n.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="col-md-8">
          <h2 style={{ fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--dark-navy)' }}>
            Reservation History
          </h2>
          {profile.reservations.length === 0 ? (
            <p className="text-muted" style={{ fontSize: '0.88rem' }}>No reservations on record.</p>
          ) : (
            <div className="card card-elegant">
              <div className="table-responsive">
                <table className="table table-elegant align-middle mb-0">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Time</th>
                      <th>Table</th>
                      <th>Party</th>
                      <th>Status</th>
                      <th>Confirmation</th>
                    </tr>
                  </thead>
                  <tbody>
                    {profile.reservations.map((r) => (
                      <tr key={r.id}>
                        <td style={{ fontSize: '0.88rem' }}>{formatDate(r.date)}</td>
                        <td style={{ fontSize: '0.88rem' }}>{formatTime(r.time)}</td>
                        <td style={{ fontSize: '0.85rem' }}>{r.table_label}</td>
                        <td>{r.party_size}</td>
                        <td><StatusBadge status={r.status} /></td>
                        <td>
                          <code style={{ fontSize: '0.76rem', color: 'var(--gold)' }}>{r.confirmation_number}</code>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {showNoteModal && (
        <GuestNoteModal
          userId={userId!}
          noteId={editNote?.id}
          defaultNote={editNote?.note}
          onClose={() => { setShowNoteModal(false); setEditNote(null); }}
          onSaved={load}
        />
      )}
    </div>
  );
};

export default GuestHistoryPage;
