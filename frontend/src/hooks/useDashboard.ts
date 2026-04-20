import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

export interface DailyHours {
  day: string;
  date: string;
  hours: number;
}

export interface RecentEntry {
  id: string;
  date: string;
  project_name: string;
  project_color: string | null;
  task_name: string;
  duration_minutes: number;
  note: string | null;
}

export interface DashboardSummary {
  this_week: number;
  this_month: number;
  top_project: string;
  avg_daily: number;
  daily_hours: DailyHours[];
  recent_entries: RecentEntry[];
}

export interface ProjectBreakdown {
  project_id: string;
  project_name: string;
  project_color: string | null;
  total_hours: number;
}

export function useDashboardSummary() {
  return useQuery({
    queryKey: ['dashboard', 'summary'],
    queryFn: () => api.get<DashboardSummary>('/dashboard/summary'),
  });
}

export function useDashboardByProject(start?: string, end?: string) {
  const params: Record<string, string> = {};
  if (start) params.start = start;
  if (end) params.end = end;
  
  return useQuery({
    queryKey: ['dashboard', 'by-project', start, end],
    queryFn: () => api.get<ProjectBreakdown[]>('/dashboard/by-project', Object.keys(params).length > 0 ? params : undefined),
  });
}
