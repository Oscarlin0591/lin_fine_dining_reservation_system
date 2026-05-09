import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../contexts/AuthContext';

const schema = z.object({
  email: z.string().email('Please enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

type FormData = z.infer<typeof schema>;

const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState('');

  const from = (location.state as { from?: string })?.from ?? '/';

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    setServerError('');
    try {
      await login(data.email, data.password);
      navigate(from, { replace: true });
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number; data?: { error?: string } } })?.response?.status;
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      if (status === 423) {
        setServerError(msg ?? 'Account temporarily locked.');
      } else {
        setServerError('Invalid email or password. Please try again.');
      }
    }
  };

  return (
    <div className="d-flex align-items-center justify-content-center py-5" style={{ minHeight: '80vh' }}>
      <div className="w-100" style={{ maxWidth: '420px', padding: '0 1rem' }}>
        <div className="text-center mb-4">
          <img src="/favicon.svg" alt="Lin Fine Dining" width="42" height="42" />
          <h1 className="page-title mt-3" style={{ fontSize: '1.3rem' }}>Sign In</h1>
          <div className="section-divider" />
        </div>

        <div className="card card-elegant p-4">
          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <div className="mb-3">
              <label className="form-label" style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                Email Address
              </label>
              <input
                type="email"
                className={`form-control ${errors.email ? 'is-invalid' : ''}`}
                autoComplete="email"
                {...register('email')}
              />
              {errors.email && <div className="invalid-feedback">{errors.email.message}</div>}
            </div>

            <div className="mb-4">
              <label className="form-label" style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                Password
              </label>
              <input
                type="password"
                className={`form-control ${errors.password ? 'is-invalid' : ''}`}
                autoComplete="current-password"
                {...register('password')}
              />
              {errors.password && <div className="invalid-feedback">{errors.password.message}</div>}
            </div>

            {serverError && (
              <div className="alert alert-danger py-2 mb-3" style={{ fontSize: '0.85rem' }}>
                {serverError}
              </div>
            )}

            <button type="submit" className="btn btn-gold w-100" disabled={isSubmitting}>
              {isSubmitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        </div>

        <p className="text-center mt-3 text-muted" style={{ fontSize: '0.88rem' }}>
          No account?{' '}
          <Link to="/register" style={{ color: 'var(--gold)' }}>Create one</Link>
        </p>

        <div className="mt-4 p-3 rounded" style={{ backgroundColor: 'rgba(201,168,76,0.06)', border: '1px solid rgba(201,168,76,0.2)' }}>
          <p className="mb-1" style={{ fontSize: '0.76rem', color: 'var(--text-muted-custom)', letterSpacing: '0.05em' }}>
            <strong>Demo credentials</strong>
          </p>
          <p className="mb-0" style={{ fontSize: '0.76rem', color: 'var(--text-muted-custom)' }}>
            Host: host@restaurant.com / Host@123!<br />
            Guest: guest@restaurant.com / Guest@123!
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
