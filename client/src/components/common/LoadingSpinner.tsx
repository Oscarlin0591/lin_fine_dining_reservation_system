import React from 'react';

interface LoadingSpinnerProps {
  fullPage?: boolean;
  size?: 'sm' | 'md';
}

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ fullPage, size = 'md' }) => {
  const spinner = (
    <div
      className="spinner-border"
      role="status"
      style={{
        color: 'var(--gold)',
        width: size === 'sm' ? '1.2rem' : '2rem',
        height: size === 'sm' ? '1.2rem' : '2rem',
      }}
    >
      <span className="visually-hidden">Loading...</span>
    </div>
  );

  if (fullPage) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '60vh' }}>
        {spinner}
      </div>
    );
  }

  return spinner;
};

export default LoadingSpinner;
