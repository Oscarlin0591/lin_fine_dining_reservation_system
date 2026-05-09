import apiClient from './apiClient';
import { GuestProfile, GuestNote } from '../models/types';

export const guestService = {
  getAll: (q?: string) =>
    apiClient.get<{ id: string; name: string; email: string; phone: string | null; reservation_count: number; created_at: number }[]>(
      '/host/guests', { params: q ? { q } : {} }
    ).then((r) => r.data),

  getProfile: (userId: string) =>
    apiClient.get<GuestProfile>(`/host/guests/${userId}`).then((r) => r.data),

  addNote: (userId: string, note: string) =>
    apiClient.post<GuestNote>(`/host/guests/${userId}/notes`, { note }).then((r) => r.data),

  updateNote: (userId: string, noteId: string, note: string) =>
    apiClient.put<GuestNote>(`/host/guests/${userId}/notes/${noteId}`, { note }).then((r) => r.data),

  deleteNote: (userId: string, noteId: string) =>
    apiClient.delete(`/host/guests/${userId}/notes/${noteId}`).then((r) => r.data),
};
