import apiClient from './apiClient';
import { Reservation, AvailabilityResponse } from '../models/types';

export const reservationService = {
  getAvailability: (date: string, party_size: number) =>
    apiClient.get<AvailabilityResponse>('/reservations/availability', { params: { date, party_size } }).then((r) => r.data),

  getMyReservations: () =>
    apiClient.get<Reservation[]>('/reservations/my').then((r) => r.data),

  getByConfirmation: (number: string) =>
    apiClient.get<Reservation>(`/reservations/confirmation/${number}`).then((r) => r.data),

  create: (data: { table_id: string; date: string; time: string; party_size: number; special_requests?: string }) =>
    apiClient.post<Reservation>('/reservations', data).then((r) => r.data),

  update: (id: string, data: { table_id?: string; date?: string; time?: string; party_size?: number; special_requests?: string }) =>
    apiClient.put<Reservation>(`/reservations/${id}`, data).then((r) => r.data),

  cancel: (id: string) =>
    apiClient.delete(`/reservations/${id}`).then((r) => r.data),

  getDailyReservations: (date: string, search?: string) =>
    apiClient.get<Reservation[]>('/host/reservations/daily', { params: { date, search } }).then((r) => r.data),

  searchReservations: (q: string) =>
    apiClient.get<Reservation[]>('/host/reservations/search', { params: { q } }).then((r) => r.data),

  hostCreate: (data: { table_id: string; date: string; time: string; party_size: number; guest_name: string; guest_phone?: string; special_requests?: string }) =>
    apiClient.post<Reservation>('/host/reservations', data).then((r) => r.data),

  hostUpdate: (id: string, data: object) =>
    apiClient.put<Reservation>(`/host/reservations/${id}`, data).then((r) => r.data),

  hostUpdateStatus: (id: string, status: string) =>
    apiClient.patch<Reservation>(`/host/reservations/${id}/status`, { status }).then((r) => r.data),

  hostCancel: (id: string) =>
    apiClient.delete(`/host/reservations/${id}`).then((r) => r.data),
};
