import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const schema = z.object({
  date: z.string().min(1, 'Date is required'),
  party_size: z.coerce.number().int().min(1, 'At least 1 guest').max(20, 'Maximum 20 guests'),
});

type FormData = z.infer<typeof schema>;

interface SearchFormProps {
  onSearch: (date: string, partySize: number) => void;
  loading: boolean;
  defaultDate?: string;
  defaultPartySize?: number;
}

const SearchForm: React.FC<SearchFormProps> = ({ onSearch, loading, defaultDate, defaultPartySize }) => {
  const today = new Date().toISOString().split('T')[0];

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      date: defaultDate ?? today,
      party_size: defaultPartySize ?? 2,
    },
  });

  const onSubmit = (data: FormData) => onSearch(data.date, data.party_size);

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <div className="row g-3 align-items-end">
        <div className="col-md-5">
          <label className="form-label" style={{ fontSize: '0.8rem', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
            Date
          </label>
          <input
            type="date"
            className={`form-control ${errors.date ? 'is-invalid' : ''}`}
            min={today}
            {...register('date')}
          />
          {errors.date && <div className="invalid-feedback">{errors.date.message}</div>}
        </div>

        <div className="col-md-4">
          <label className="form-label" style={{ fontSize: '0.8rem', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
            Guests
          </label>
          <select className={`form-select ${errors.party_size ? 'is-invalid' : ''}`} {...register('party_size')}>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <option key={n} value={n}>{n} {n === 1 ? 'Guest' : 'Guests'}</option>
            ))}
          </select>
          {errors.party_size && <div className="invalid-feedback">{errors.party_size.message}</div>}
        </div>

        <div className="col-md-3">
          <button type="submit" className="btn btn-gold w-100" disabled={loading}>
            {loading ? 'Searching...' : 'Find a Table'}
          </button>
        </div>
      </div>
    </form>
  );
};

export default SearchForm;
