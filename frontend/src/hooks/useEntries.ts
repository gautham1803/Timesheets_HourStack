import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';

export interface TimeEntry {
  id: string;
  user_id: string;
  task_id: string;
  date: string;
  start_time: string;
  end_time: string;
  duration_minutes: number;
  note: string | null;
  status: string;           // draft | submitted | approved | rejected
  manager_comment: string | null;
  created_at: string;
  project_id: string | null;
  project_name: string | null;
  project_color: string | null;
  task_name: string | null;
  user_name: string | null;
}

export interface EntryFilters {
  projectId?: string;
  taskId?: string;
  status?: string;
  search?: string;
}

export function useEntries(startDate: string, endDate: string, filters: EntryFilters = {}) {
  return useQuery({
    queryKey: ['entries', startDate, endDate, filters],
    queryFn: () => api.get<TimeEntry[]>('/entries', {
      start_date: startDate,
      end_date: endDate,
      ...(filters.projectId ? { project_id: filters.projectId } : {}),
      ...(filters.taskId ? { task_id: filters.taskId } : {}),
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.search ? { search: filters.search } : {}),
    }),
    enabled: !!startDate && !!endDate,
  });
}

export function useCreateEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: {
      task_id: string;
      date: string;
      start_time: string;
      end_time: string;
      note?: string;
    }) => api.post<TimeEntry>('/entries', data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['entries'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useUpdateEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: {
      id: string;
      task_id?: string;
      date?: string;
      start_time?: string;
      end_time?: string;
      note?: string;
      status?: string;
    }) => api.put<TimeEntry>(`/entries/${id}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['entries'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useDeleteEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/entries/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['entries'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useSubmitEntries() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ startDate, endDate }: { startDate: string; endDate: string }) =>
      api.patch<{ submitted_count: number; message: string }>(`/entries/batch-submit?start_date=${startDate}&end_date=${endDate}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['entries'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      qc.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useRecallEntries() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ startDate, endDate }: { startDate: string; endDate: string }) =>
      api.patch<{ recalled_count: number }>(`/entries/batch-recall?start_date=${startDate}&end_date=${endDate}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['entries'] });
      qc.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useDuplicateEntries() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ source, targetDate }: { source: 'yesterday' | 'last_week'; targetDate: string }) =>
      api.post<TimeEntry[]>('/entries/duplicate', { source, target_date: targetDate }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['entries'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
