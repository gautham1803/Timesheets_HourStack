import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';

// ===== Types =====
export interface ManagerUser {
  id: string;
  display_name: string;
  role: string;
  auth0_sub: string;
  timezone: string;
  language: string;
  avatar_url: string | null;
  is_active: boolean;
  expected_weekly_hours: number;
  contract_details: string | null;
}

export interface ManagerEntry {
  id: string;
  user_id: string;
  task_id: string;
  date: string;
  start_time: string;
  end_time: string;
  duration_minutes: number;
  note: string | null;
  status: string;
  manager_comment: string | null;
  created_at: string;
  project_id: string | null;
  project_name: string | null;
  project_color: string | null;
  task_name: string | null;
  user_name: string | null;
}

export interface ManagerProject {
  id: string;
  name: string;
  description: string | null;
  color: string;
  client?: string | null;
  budget_hours?: number | null;
  deadline?: string | null;
  status?: string;
  is_archived: boolean;
  user_id: string;
  user_name: string;
  task_count: number;
  total_hours: number;
  budget_progress?: number | null;
  tasks: { id: string; name: string }[];
}

export interface ManagerSummary {
  total_hours: number;
  pending_approvals: number;
  active_projects: number;
  utilization: number;
  team_hours: { user_id: string; name: string; hours: number }[];
  employee_count: number;
  expected_hours_total: number;
  hours_by_project: { project_id: string; name: string; hours: number }[];
  recent_activity: { id: string; action: string; comment: string | null; entry_date: string; user_id: string; created_at: string }[];
  unread_notifications: number;
}

// ===== Hooks =====
export function useManagerUsers() {
  return useQuery({
    queryKey: ['manager', 'users'],
    queryFn: () => api.get<ManagerUser[]>('/manager/users'),
  });
}

export function useManagerEntries(startDate: string, endDate: string, userId?: string, status?: string, projectId?: string, search?: string) {
  const params: Record<string, string> = { start_date: startDate, end_date: endDate };
  if (userId) params.user_id = userId;
  if (status) params.status = status;
  if (projectId) params.project_id = projectId;
  if (search) params.search = search;

  return useQuery({
    queryKey: ['manager', 'entries', startDate, endDate, userId, status, projectId, search],
    queryFn: () => api.get<ManagerEntry[]>('/manager/entries', params),
    enabled: !!startDate && !!endDate,
  });
}

export function useManagerProjects() {
  return useQuery({
    queryKey: ['manager', 'projects'],
    queryFn: () => api.get<ManagerProject[]>('/manager/projects'),
  });
}

export function useManagerSummary() {
  return useQuery({
    queryKey: ['manager', 'summary'],
    queryFn: () => api.get<ManagerSummary>('/manager/summary'),
  });
}

export function useUpdateEntryStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ entryId, status, comment }: { entryId: string; status: string; comment?: string }) =>
      api.patch(`/manager/entries/${entryId}/status`, { status, manager_comment: comment }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['manager'] });
    },
  });
}

export function useBulkUpdateStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { entry_ids: string[]; status: string; comment?: string }) =>
      api.patch('/manager/entries/bulk-status', data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['manager'] });
    },
  });
}

export function useAssignProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { project_name: string; description?: string; color?: string; user_id: string; tasks: string[]; client?: string; budget_hours?: number; deadline?: string; status?: string }) =>
      api.post('/manager/projects/assign', data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['manager'] });
    },
  });
}

export function useUpdateManagerUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: { id: string; [key: string]: unknown }) => api.patch(`/manager/users/${id}`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['manager'] }),
  });
}

export function useUpdateManagerProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: { id: string; [key: string]: unknown }) => api.put(`/manager/projects/${id}`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['manager'] }),
  });
}

export function useDeleteManagerProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/manager/projects/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['manager'] }),
  });
}

export function useApprovalHistory(startDate: string, endDate: string) {
  return useQuery({
    queryKey: ['manager', 'approval-history', startDate, endDate],
    queryFn: () => api.get<Array<{ id: string; entry_id: string; employee_name: string; action: string; comment: string | null; entry_date: string; created_at: string }>>('/manager/approval-history', {
      start_date: startDate,
      end_date: endDate,
    }),
    enabled: !!startDate && !!endDate,
  });
}

export function useManagerReportSummary(startDate: string, endDate: string) {
  return useQuery({
    queryKey: ['manager', 'reports', startDate, endDate],
    queryFn: () => api.get<{
      entries: ManagerEntry[];
      employees: Array<{ id: string; display_name: string; expected_weekly_hours: number }>;
      leaves: Array<{ id: string; user_id: string; leave_type: string; status: string; start_date: string; end_date: string; duration_days: number }>;
    }>('/manager/reports/summary', { start_date: startDate, end_date: endDate }),
    enabled: !!startDate && !!endDate,
  });
}

export function useRemindTimesheets() {
  return useMutation({
    mutationFn: () => api.post<{ reminded_count: number }>('/manager/remind-timesheets', {}),
  });
}

