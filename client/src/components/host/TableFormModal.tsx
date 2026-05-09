import React, { useState } from 'react';
import { Modal, Button } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { tableService } from '../../services/tableService';
import { RestaurantTable } from '../../models/types';

const schema = z.object({
  label: z.string().min(1, 'Label is required').max(50),
  capacity: z.coerce.number().int().min(1, 'Min 1').max(30, 'Max 30'),
  location: z.string().min(1, 'Location is required').max(50),
});

type FormData = z.infer<typeof schema>;

const LOCATIONS = ['Interior', 'Patio', 'Bar', 'Private Room', 'Terrace'];

interface TableFormModalProps {
  table?: RestaurantTable;
  onClose: () => void;
  onSaved: () => void;
}

const TableFormModal: React.FC<TableFormModalProps> = ({ table, onClose, onSaved }) => {
  const [error, setError] = useState('');
  const isEdit = !!table;

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: table ? { label: table.label, capacity: table.capacity, location: table.location } : {},
  });

  const onSubmit = async (data: FormData) => {
    setError('');
    try {
      if (isEdit) {
        await tableService.update(table.id, data);
      } else {
        await tableService.create(data);
      }
      onSaved();
      onClose();
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Save failed');
    }
  };

  return (
    <Modal show onHide={onClose} centered>
      <Modal.Header closeButton style={{ backgroundColor: 'var(--dark-navy)', borderBottom: '1px solid rgba(201,168,76,0.2)' }}>
        <Modal.Title style={{ color: 'var(--gold)', fontSize: '0.9rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
          {isEdit ? 'Edit Table' : 'Add Table'}
        </Modal.Title>
      </Modal.Header>
      <form onSubmit={handleSubmit(onSubmit)}>
        <Modal.Body>
          <div className="mb-3">
            <label className="form-label" style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.07em' }}>Label *</label>
            <input className={`form-control ${errors.label ? 'is-invalid' : ''}`} placeholder="e.g. Table 11" {...register('label')} />
            {errors.label && <div className="invalid-feedback">{errors.label.message}</div>}
          </div>
          <div className="mb-3">
            <label className="form-label" style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.07em' }}>Capacity *</label>
            <input type="number" min="1" max="30" className={`form-control ${errors.capacity ? 'is-invalid' : ''}`} {...register('capacity')} />
            {errors.capacity && <div className="invalid-feedback">{errors.capacity.message}</div>}
          </div>
          <div className="mb-3">
            <label className="form-label" style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.07em' }}>Location *</label>
            <select className={`form-select ${errors.location ? 'is-invalid' : ''}`} {...register('location')}>
              <option value="">Select location</option>
              {LOCATIONS.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
            {errors.location && <div className="invalid-feedback">{errors.location.message}</div>}
          </div>
          {error && <div className="alert alert-danger py-2" style={{ fontSize: '0.85rem' }}>{error}</div>}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" size="sm" onClick={onClose}>Cancel</Button>
          <button type="submit" className="btn btn-gold btn-sm" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : 'Save Table'}
          </button>
        </Modal.Footer>
      </form>
    </Modal>
  );
};

export default TableFormModal;
