import React, { useState } from 'react';
import { Modal, Button } from 'react-bootstrap';
import { Reservation, ReservationStatus, VALID_TRANSITIONS } from '../../models/types';
import { reservationService } from '../../services/reservationService';
import StatusBadge from '../common/StatusBadge';

interface StatusUpdateModalProps {
  reservation: Reservation | null;
  onClose: () => void;
  onUpdated: () => void;
}

const STATUS_LABELS_FULL: Record<string, string> = {
  seated: 'Mark as Seated',
  completed: 'Mark as Completed',
  no_show: 'Mark as No Show',
  cancelled: 'Cancel Reservation',
};

const StatusUpdateModal: React.FC<StatusUpdateModalProps> = ({ reservation, onClose, onUpdated }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!reservation) return null;

  const allowedTransitions = VALID_TRANSITIONS[reservation.status] ?? [];

  const handleUpdate = async (newStatus: ReservationStatus) => {
    setLoading(true);
    setError('');
    try {
      await reservationService.hostUpdateStatus(reservation.id, newStatus);
      onUpdated();
      onClose();
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Update failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal show onHide={onClose} centered>
      <Modal.Header closeButton style={{ backgroundColor: 'var(--dark-navy)', borderBottom: '1px solid rgba(201,168,76,0.2)' }}>
        <Modal.Title style={{ color: 'var(--gold)', fontSize: '0.9rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
          Update Status
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <p className="text-muted mb-1" style={{ fontSize: '0.88rem' }}>
          <strong>{reservation.guest_name}</strong> &mdash; {reservation.confirmation_number}
        </p>
        <p className="mb-3" style={{ fontSize: '0.88rem' }}>
          Current status: <StatusBadge status={reservation.status} />
        </p>

        {allowedTransitions.length === 0 ? (
          <p className="text-muted" style={{ fontSize: '0.88rem' }}>No status transitions available for this reservation.</p>
        ) : (
          <div className="d-grid gap-2">
            {allowedTransitions.map((status) => (
              <button
                key={status}
                className={`btn btn-outline-${status === 'cancelled' ? 'danger' : status === 'completed' ? 'secondary' : 'primary'}`}
                onClick={() => handleUpdate(status)}
                disabled={loading}
              >
                {STATUS_LABELS_FULL[status] ?? status}
              </button>
            ))}
          </div>
        )}

        {error && <div className="alert alert-danger mt-3 py-2" style={{ fontSize: '0.85rem' }}>{error}</div>}
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" size="sm" onClick={onClose}>Close</Button>
      </Modal.Footer>
    </Modal>
  );
};

export default StatusUpdateModal;
