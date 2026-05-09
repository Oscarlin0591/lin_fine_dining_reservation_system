import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../contexts/AuthContext';
import { authService } from '../services/authService';

const schema = z.object({
  name: z.string().min(1).max(100).regex(/^[a-zA-Z\s'-]+$/, 'Letters only').optional(),
  phone: z.string().regex(/^\+?[\d\s\-().]{7,20}$/, 'Invalid format').optional().or(z.literal('')),
  dietary_preferences: z.string().max(200).optional(),
});

type FormData = z.infer<typeof schema>;

const ProfilePage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [success, setSuccess] = useState(false);
  const [serverError, setServerError] = useState('');

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: user?.name ?? '',
      phone: user?.phone ?? '',
      dietary_preferences: user?.dietary_preferences ?? '',
    },
  });

  const onSubmit = async (data: FormData) => {
    setSuccess(false);
    setServerError('');
    try {
      await authService.updateProfile({
        name: data.name || undefined,
        phone: data.phone || null,
        dietary_preferences: data.dietary_preferences || null,
      });
      await refreshUser();
      setSuccess(true);
    } catch {
      setServerError('Failed to update profile. Please try again.');
    }
  };

  return (
    <div className="container py-5" style={{ maxWidth: '520px' }}>
      <div className="text-center mb-4">
        <h1 className="page-title" style={{ fontSize: '1.4rem' }}>My Profile</h1>
        <div className="section-divider" />
      </div>

      <div className="card card-elegant p-4">
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="mb-3">
            <label className="form-label" style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Full Name</label>
            <input className={`form-control ${errors.name ? 'is-invalid' : ''}`} {...register('name')} />
            {errors.name && <div className="invalid-feedback">{errors.name.message}</div>}
          </div>
          <div className="mb-3">
            <label className="form-label" style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Email Address</label>
            <input className="form-control" value={user?.email ?? ''} disabled style={{ backgroundColor: '#f8f8f8' }} />
            <div className="form-text">Email cannot be changed.</div>
          </div>
          <div className="mb-3">
            <label className="form-label" style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Phone Number</label>
            <input className={`form-control ${errors.phone ? 'is-invalid' : ''}`} {...register('phone')} />
            {errors.phone && <div className="invalid-feedback">{errors.phone.message}</div>}
          </div>
          <div className="mb-4">
            <label className="form-label" style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Dietary Preferences</label>
            <input className="form-control" placeholder="e.g. Vegetarian, gluten-free" {...register('dietary_preferences')} />
          </div>

          {success && (
            <div className="alert alert-success py-2 mb-3" style={{ fontSize: '0.85rem' }}>Profile updated successfully.</div>
          )}
          {serverError && (
            <div className="alert alert-danger py-2 mb-3" style={{ fontSize: '0.85rem' }}>{serverError}</div>
          )}

          <button type="submit" className="btn btn-gold w-100" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ProfilePage;
