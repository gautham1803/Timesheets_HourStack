import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api';

export interface LeaveRequest {
  id: string;
  user_id: string;
  user_name: string | null;
  leave_type: 'vacation' | 'sick' | 'public_holiday' | 'wfh';
  status: 'pending' | 'approved' | 'rejected';
  start_date: string;
  end_date: string;
  duration_days: number;
  comment: string | null;
  manager_comment: string | null;
  created_at: string;
}

export interface LeaveBalance {
  allowance: number;
  used: number;
  remaining: number;
}

export function useLeaveRequests(year?: number) {
  return useQuery({
    queryKey: ['leave', 'mine', year],
    queryFn: () => api.get<LeaveRequest[]>('/leave', year ? { year: String(year) } : undefined),
  });
}

export function useLeaveBalance(year?: number) {
  return useQuery({
    queryKey: ['leave', 'balance', year],
    queryFn: () => api.get<{ year: number; balances: Record<string, LeaveBalance> }>('/leave/balance', year ? { year: String(year) } : undefined),
  });
}

export function useTeamLeaveCalendar(year?: number) {
  return useQuery({
    queryKey: ['leave', 'team-calendar', year],
    queryFn: () => api.get<LeaveRequest[]>('/leave/team-calendar', year ? { year: String(year) } : undefined),
  });
}

export function useManagerLeaveRequests(year?: number, status?: string) {
  const params: Record<string, string> = {};
  if (year) params.year = String(year);
  if (status) params.status = status;
  return useQuery({
    queryKey: ['leave', 'manager', year, status],
    queryFn: () => api.get<LeaveRequest[]>('/leave/manager', Object.keys(params).length ? params : undefined),
  });
}

export function useCreateLeaveRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: {
      leave_type: LeaveRequest['leave_type'];
      start_date: string;
      end_date: string;
      duration_days: number;
      comment?: string;
    }) => api.post<LeaveRequest>('/leave', data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['leave'] });
      qc.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useUpdateLeaveRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: Partial<LeaveRequest> & { id: string }) => api.put<LeaveRequest>(`/leave/${id}`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['leave'] }),
  });
}

export function useDeleteLeaveRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/leave/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['leave'] }),
  });
}

export function useUpdateLeaveStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status, manager_comment }: { id: string; status: 'approved' | 'rejected'; manager_comment?: string }) =>
      api.patch<LeaveRequest>(`/leave/manager/${id}`, { status, manager_comment }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['leave'] });
      qc.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}
