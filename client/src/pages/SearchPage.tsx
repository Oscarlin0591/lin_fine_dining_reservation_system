import React, { useState } from 'react';
import SearchForm from '../components/guest/SearchForm';
import AvailabilitySlot from '../components/guest/AvailabilitySlot';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { reservationService } from '../services/reservationService';
import { AvailabilityResponse } from '../models/types';

function formatDisplayDate(date: string) {
  return new Date(date + 'T00:00:00').toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });
}

const SearchPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<AvailabilityResponse | null>(null);
  const [error, setError] = useState('');

  const handleSearch = async (date: string, partySize: number) => {
    setLoading(true);
    setError('');
    setResults(null);
    try {
      const data = await reservationService.getAvailability(date, partySize);
      setResults(data);
    } catch {
      setError('Unable to load availability. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const hasAnyAvailability = results?.slots.some((s) => s.available_tables.length > 0);

  return (
    <div className="container py-5" style={{ maxWidth: '760px' }}>
      <div className="text-center mb-4">
        <h1 className="page-title" style={{ fontSize: '1.5rem' }}>Reserve a Table</h1>
        <div className="section-divider" />
        <p className="text-muted" style={{ fontSize: '0.9rem' }}>
          Select a date and party size to see available tables.
        </p>
      </div>

      <div className="card card-elegant p-4 mb-4">
        <SearchForm onSearch={handleSearch} loading={loading} />
      </div>

      {loading && (
        <div className="text-center py-4">
          <LoadingSpinner />
        </div>
      )}

      {error && (
        <div className="alert alert-danger">{error}</div>
      )}

      {results && !loading && (
        <div className="card card-elegant">
          <div className="card-header-elegant">
            {formatDisplayDate(results.date)} &mdash; Party of {results.party_size}
          </div>
          <div className="card-body px-4 py-2">
            {!hasAnyAvailability ? (
              <div className="text-center py-4 text-muted">
                <p className="mb-1" style={{ letterSpacing: '0.04em' }}>No tables available for this date and party size.</p>
                <p style={{ fontSize: '0.85rem' }}>Please try a different date or a smaller party.</p>
              </div>
            ) : (
              results.slots.map((slot) => (
                <AvailabilitySlot
                  key={slot.time}
                  slot={slot}
                  date={results.date}
                  partySize={results.party_size}
                />
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default SearchPage;
