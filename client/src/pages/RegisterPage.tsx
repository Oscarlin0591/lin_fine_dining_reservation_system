import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../contexts/AuthContext';

const schema = z.object({
  name: z.string().min(1, 'Name is required').max(100).regex(/^[a-zA-Z\s'-]+$/, 'Letters only'),
  email: z.string().email('Valid email required'),
  password: z
    .string()
    .min(8, 'At least 8 characters')
    .max(64)
    .regex(/[A-Z]/, 'Needs an uppercase letter')
    .regex(/[0-9]/, 'Needs a number')
    .regex(/[^A-Za-z0-9]/, 'Needs a special character'),
  confirm_password: z.string(),
  phone: z.string().regex(/^\+?[\d\s\-().]{7,20}$/, 'Invalid format').optional().or(z.literal('')),
  dietary_preferences: z.string().max(200).optional(),
}).refine((d) => d.password === d.confirm_password, {
  message: 'Passwords do not match',
  path: ['confirm_password'],
});

type FormData = z.infer<typeof schema>;

const RegisterPage: React.FC = () => {
  const { register: authRegister } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    setServerError('');
    try {
      await authRegister({
        name: data.name,
        email: data.email,
        password: data.password,
        phone: data.phone || undefined,
        dietary_preferences: data.dietary_preferences || undefined,
      });
      navigate('/search');
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 409) {
        setServerError('An account with this email already exists.');
      } else {
        setServerError('Registration failed. Please try again.');
      }
    }
  };

  return (
    <div className="d-flex align-items-center justify-content-center py-5" style={{ minHeight: '80vh' }}>
      <div className="w-100" style={{ maxWidth: '500px', padding: '0 1rem' }}>
        <div className="text-center mb-4">
          <img src="/favicon.svg" alt="Lin Fine Dining" width="42" height="42" />
          <h1 className="page-title mt-3" style={{ fontSize: '1.3rem' }}>Create Account</h1>
          <div className="section-divider" />
        </div>

        <div className="card card-elegant p-4">
          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <div className="row g-3">
              <div className="col-12">
                <label className="form-label" style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Full Name *</label>
                <input className={`form-control ${errors.name ? 'is-invalid' : ''}`} autoComplete="name" {...register('name')} />
                {errors.name && <div className="invalid-feedback">{errors.name.message}</div>}
              </div>
              <div className="col-12">
                <label className="form-label" style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Email Address *</label>
                <input type="email" className={`form-control ${errors.email ? 'is-invalid' : ''}`} autoComplete="email" {...register('email')} />
                {errors.email && <div className="invalid-feedback">{errors.email.message}</div>}
              </div>
              <div className="col-md-6">
                <label className="form-label" style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Password *</label>
                <input type="password" className={`form-control ${errors.password ? 'is-invalid' : ''}`} autoComplete="new-password" {...register('password')} />
                {errors.password && <div className="invalid-feedback">{errors.password.message}</div>}
              </div>
              <div className="col-md-6">
                <label className="form-label" style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Confirm Password *</label>
                <input type="password" className={`form-control ${errors.confirm_password ? 'is-invalid' : ''}`} autoComplete="new-password" {...register('confirm_password')} />
                {errors.confirm_password && <div className="invalid-feedback">{errors.confirm_password.message}</div>}
              </div>
              <div className="col-12">
                <label className="form-label" style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Phone Number</label>
                <input className={`form-control ${errors.phone ? 'is-invalid' : ''}`} placeholder="(203) 555-0100" {...register('phone')} />
                {errors.phone && <div className="invalid-feedback">{errors.phone.message}</div>}
              </div>
              <div className="col-12">
                <label className="form-label" style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Dietary Preferences</label>
                <input className="form-control" placeholder="e.g. Vegetarian, nut allergy" {...register('dietary_preferences')} />
              </div>
            </div>

            {serverError && (
              <div className="alert alert-danger py-2 mt-3 mb-0" style={{ fontSize: '0.85rem' }}>{serverError}</div>
            )}

            <button type="submit" className="btn btn-gold w-100 mt-4" disabled={isSubmitting}>
              {isSubmitting ? 'Creating account...' : 'Create Account'}
            </button>
          </form>
        </div>

        <p className="text-center mt-3 text-muted" style={{ fontSize: '0.88rem' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'var(--gold)' }}>Sign in</Link>
        </p>
      </div>
    </div>
  );
};

export default RegisterPage;
