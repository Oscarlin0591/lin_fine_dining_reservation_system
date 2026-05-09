import React from 'react';
import { ReservationStatus, STATUS_LABELS, STATUS_VARIANTS } from '../../models/types';

interface StatusBadgeProps {
  status: ReservationStatus;
}

const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => (
  <span className={`badge bg-${STATUS_VARIANTS[status]}`} style={{ fontSize: '0.72rem', letterSpacing: '0.06em' }}>
    {STATUS_LABELS[status]}
  </span>
);

export default StatusBadge;
