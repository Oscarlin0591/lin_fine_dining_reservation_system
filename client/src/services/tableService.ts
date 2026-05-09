import apiClient from './apiClient';
import { RestaurantTable, OperatingHours, BlockedSlot } from '../models/types';

export const tableService = {
  getAll: () =>
    apiClient.get<RestaurantTable[]>('/tables').then((r) => r.data),

  create: (data: { label: string; capacity: number; location: string }) =>
    apiClient.post<RestaurantTable>('/tables', data).then((r) => r.data),

  update: (id: string, data: Partial<{ label: string; capacity: number; location: string; is_active: boolean }>) =>
    apiClient.put<RestaurantTable>(`/tables/${id}`, data).then((r) => r.data),

  delete: (id: string) =>
    apiClient.delete(`/tables/${id}`).then((r) => r.data),

  getHours: () =>
    apiClient.get<OperatingHours>('/tables/hours').then((r) => r.data),

  updateHours: (data: { open_time: string; close_time: string; slot_duration_minutes: number }) =>
    apiClient.put<OperatingHours>('/tables/hours', data).then((r) => r.data),

  getBlockedSlots: (date?: string) =>
    apiClient.get<BlockedSlot[]>('/tables/blocked', { params: date ? { date } : {} }).then((r) => r.data),

  blockSlot: (data: { table_id?: string | null; date: string; reason?: string }) =>
    apiClient.post<BlockedSlot>('/tables/blocked', data).then((r) => r.data),

  unblockSlot: (id: string) =>
    apiClient.delete(`/tables/blocked/${id}`).then((r) => r.data),
};
