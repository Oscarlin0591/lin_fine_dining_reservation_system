import React from 'react';
import { useNavigate } from 'react-router-dom';
import { AvailabilitySlot as SlotType, AvailableTable } from '../../models/types';
import { useAuth } from '../../contexts/AuthContext';

interface AvailabilitySlotProps {
  slot: SlotType;
  date: string;
  partySize: number;
}

function formatTime(time: string): string {
  const [h, m] = time.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour = h > 12 ? h - 12 : h === 0 ? 12 : h;
  return `${hour}:${m.toString().padStart(2, '0')} ${period}`;
}

const AvailabilitySlot: React.FC<AvailabilitySlotProps> = ({ slot, date, partySize }) => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const handleBook = (table: AvailableTable) => {
    if (!user) {
      navigate('/login', { state: { from: '/search' } });
      return;
    }
    navigate(`/reservations/new?tableId=${table.id}&date=${date}&time=${slot.time}&partySize=${partySize}`);
  };

  if (slot.available_tables.length === 0) {
    return (
      <div className="d-flex align-items-center py-3 border-bottom" style={{ opacity: 0.45 }}>
        <div style={{ minWidth: '90px', fontSize: '0.95rem', fontWeight: 500 }}>{formatTime(slot.time)}</div>
        <span className="text-muted" style={{ fontSize: '0.85rem' }}>No availability</span>
      </div>
    );
  }

  return (
    <div className="py-3 border-bottom">
      <div className="d-flex align-items-center flex-wrap gap-2">
        <div style={{ minWidth: '90px', fontSize: '0.95rem', fontWeight: 500 }}>{formatTime(slot.time)}</div>
        {slot.available_tables.map((table) => (
          <button
            key={table.id}
            className="btn btn-outline-gold btn-sm"
            style={{ padding: '0.3rem 1rem', fontSize: '0.8rem' }}
            onClick={() => handleBook(table)}
          >
            {table.label} &bull; {table.capacity} seats &bull; {table.location}
          </button>
        ))}
      </div>
    </div>
  );
};

export default AvailabilitySlot;
