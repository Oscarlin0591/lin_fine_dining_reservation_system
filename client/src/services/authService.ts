import apiClient from './apiClient';
import { AuthResponse, User } from '../models/types';

export const authService = {
  register: (data: { name: string; email: string; password: string; phone?: string; dietary_preferences?: string }) =>
    apiClient.post<AuthResponse>('/auth/register', data).then((r) => r.data),

  login: (data: { email: string; password: string }) =>
    apiClient.post<AuthResponse>('/auth/login', data).then((r) => r.data),

  getMe: () => apiClient.get<User>('/auth/me').then((r) => r.data),

  updateProfile: (data: { name?: string; phone?: string | null; dietary_preferences?: string | null }) =>
    apiClient.put<User>('/auth/me', data).then((r) => r.data),
};
