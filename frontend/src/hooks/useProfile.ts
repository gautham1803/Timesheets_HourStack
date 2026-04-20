import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api';

export interface Profile {
  id: string;
  display_name: string | null;
  role: string;
  timezone: string;
  language: string;
  avatar_url: string | null;
  is_active: boolean;
  notification_email_enabled: boolean;
  notification_in_app_enabled: boolean;
  expected_weekly_hours: number;
  contract_details: string | null;
  employment_start_date: string | null;
  created_at: string;
}

export function useProfile() {
  return useQuery({
    queryKey: ['profile'],
    queryFn: () => api.get<Profile>('/profile'),
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Profile>) => api.put<Profile>('/profile', data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['profile'] });
      qc.invalidateQueries({ queryKey: ['manager', 'users'] });
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (data: { current_password: string; new_password: string }) =>
      api.post<{ message: string }>('/profile/password', data),
  });
}
