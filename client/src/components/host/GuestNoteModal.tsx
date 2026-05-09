import React, { useState } from 'react';
import { Modal, Button } from 'react-bootstrap';
import { guestService } from '../../services/guestService';

interface GuestNoteModalProps {
  userId: string;
  noteId?: string;
  defaultNote?: string;
  onClose: () => void;
  onSaved: () => void;
}

const GuestNoteModal: React.FC<GuestNoteModalProps> = ({ userId, noteId, defaultNote, onClose, onSaved }) => {
  const [note, setNote] = useState(defaultNote ?? '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const isEdit = !!noteId;
  const maxLength = 500;

  const handleSave = async () => {
    if (!note.trim()) return setError('Note cannot be empty');
    if (note.length > maxLength) return setError(`Note must be ${maxLength} characters or fewer`);
    setSaving(true);
    setError('');
    try {
      if (isEdit && noteId) {
        await guestService.updateNote(userId, noteId, note);
      } else {
        await guestService.addNote(userId, note);
      }
      onSaved();
      onClose();
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal show onHide={onClose} centered>
      <Modal.Header closeButton style={{ backgroundColor: 'var(--dark-navy)', borderBottom: '1px solid rgba(201,168,76,0.2)' }}>
        <Modal.Title style={{ color: 'var(--gold)', fontSize: '0.9rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
          {isEdit ? 'Edit Note' : 'Add Internal Note'}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <p className="text-muted mb-2" style={{ fontSize: '0.82rem' }}>
          Notes are visible to hosts only and never shown to the guest.
        </p>
        <textarea
          className={`form-control ${error ? 'is-invalid' : ''}`}
          rows={4}
          maxLength={maxLength}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. VIP guest, prefers window seating, nut allergy"
        />
        <div className="d-flex justify-content-between mt-1">
          {error ? <div className="text-danger" style={{ fontSize: '0.82rem' }}>{error}</div> : <span />}
          <span className="text-muted" style={{ fontSize: '0.78rem' }}>{note.length}/{maxLength}</span>
        </div>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" size="sm" onClick={onClose}>Cancel</Button>
        <button className="btn btn-gold btn-sm" onClick={handleSave} disabled={saving}>
          {saving ? 'Saving...' : 'Save Note'}
        </button>
      </Modal.Footer>
    </Modal>
  );
};

export default GuestNoteModal;
