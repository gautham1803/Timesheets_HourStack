// Build context object from react-query cache for the chatbot.

import { QueryClient } from '@tanstack/react-query';
import { type AuthUser } from '@/providers/auth';
import { type DashboardSummary } from '@/hooks/useDashboard';
import { type ManagerSummary } from '@/hooks/useManager';
import { toISODate } from '@/lib/utils';

export interface ChatContext {
  user: { name: string; role: 'employee' | 'manager'; weeklyTarget: number };
  currentWeekHours: number;
  todayHours: number;
  timesheetStatus: string;
  projects: Array<{ id: string; name: string; color: string; budgetUsed: number; budgetTotal: number; tasks?: string[] }>;
  gaps: string[];
  leaveBalance: number;
  recentEntries: Array<{ project: string; hours: number; date: string; task: string }>;
  dailyBreakdown: Array<{ day: string; hours: number }>;
  currentPage: string;
  // Manager-only
  teamMembers?: Array<{ name: string; weekHours: number; target: number; status: string }>;
  pendingApprovals?: number;
  teamTotalHours?: number;
}

/**
 * Build context from react-query cache — zero extra API calls
 */
export function buildChatContext(queryClient: QueryClient, user: AuthUser | null, currentPath?: string): ChatContext {
  const role = user?.role || 'employee';
  const name = user?.name || 'User';

  // Dashboard data
  const dashboard = queryClient.getQueryData<DashboardSummary>(['dashboard', 'summary']);

  // Get current week's hours from dashboard
  const currentWeekHours = dashboard?.this_week || 0;
  const todayHours = dashboard?.daily_hours?.find(
    d => d.date === toISODate(new Date())
  )?.hours || 0;

  // Daily breakdown
  const dailyBreakdown = (dashboard?.daily_hours || []).map(d => ({
    day: d.day,
    hours: d.hours,
  }));

  // Recent entries
  const recentEntries = (dashboard?.recent_entries || []).map(e => ({
    project: e.project_name,
    hours: e.duration_minutes / 60,
    date: e.date,
    task: e.task_name || '',
  }));

  // Projects with tasks
  const projects = (queryClient.getQueryData<any[]>(['projects']) || []).map(p => ({
    id: p.id,
    name: p.name,
    color: p.color || '#64748B',
    budgetUsed: p.total_hours || 0,
    budgetTotal: p.budget_hours || 200,
    tasks: p.tasks?.map((t: any) => t.name) || [],
  }));

  // Find gaps: days with 0 hours this week
  const gaps: string[] = [];
  if (dashboard?.daily_hours) {
    const today = new Date();
    dashboard.daily_hours.forEach(d => {
      const dayDate = new Date(d.date + 'T00:00:00');
      const dayOfWeek = dayDate.getDay();
      if (dayOfWeek >= 1 && dayOfWeek <= 5 && dayDate < today && d.hours === 0) {
        gaps.push(d.date);
      }
    });
  }

  // Leave balance
  const leaveData = queryClient.getQueryData<{ balances?: Record<string, { remaining: number }> }>(['leave', 'balance']);
  const leaveBalance = leaveData?.balances?.vacation?.remaining ?? 12;

  // Context base
  const ctx: ChatContext = {
    user: { name, role, weeklyTarget: 40 },
    currentWeekHours,
    todayHours,
    timesheetStatus: 'draft',
    projects,
    gaps,
    leaveBalance,
    recentEntries,
    dailyBreakdown,
    currentPage: currentPath || '/',
  };

  // Manager additions
  if (role === 'manager') {
    const summary = queryClient.getQueryData<ManagerSummary>(['manager', 'summary']);
    if (summary) {
      ctx.teamMembers = summary.team_hours?.map(t => ({
        name: t.name,
        weekHours: t.hours,
        target: 40,
        status: t.hours >= 36 ? 'on_track' : t.hours > 0 ? 'behind' : 'critical',
      })) || [];
      ctx.pendingApprovals = summary.pending_approvals || 0;
      ctx.teamTotalHours = summary.total_hours || 0;
    }
  }

  return ctx;
}

/**
 * Build a comprehensive AI system prompt from context (for Groq fallback).
 * This is the brain of the AI — it must know everything about the app.
 */
export function buildSystemPrompt(ctx: ChatContext): string {
  const now = new Date();
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const currentDay = dayNames[now.getDay()];
  const currentTime = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  let prompt = `You are **HourStack AI**, an intelligent assistant embedded inside a professional timesheet management application called HourStack. You help users track time, manage projects, submit timesheets, and navigate the app.

TODAY: ${currentDay}, ${now.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })} at ${currentTime}

═══ CURRENT USER ═══
• Name: ${ctx.user.name}
• Role: ${ctx.user.role}
• Weekly target: ${ctx.user.weeklyTarget}h
• Hours logged this week: ${ctx.currentWeekHours}h
• Hours logged today: ${ctx.todayHours}h
• Remaining this week: ${Math.max(0, ctx.user.weeklyTarget - ctx.currentWeekHours).toFixed(1)}h
• Timesheet status: ${ctx.timesheetStatus}
• Leave balance: ${ctx.leaveBalance} vacation days remaining
• Gaps (weekdays with 0h): ${ctx.gaps.length > 0 ? ctx.gaps.join(', ') : 'None — all caught up!'}`;

  if (ctx.projects.length > 0) {
    prompt += `\n\n═══ USER'S PROJECTS ═══`;
    ctx.projects.forEach(p => {
      const pct = Math.round((p.budgetUsed / p.budgetTotal) * 100);
      prompt += `\n• ${p.name}: ${p.budgetUsed.toFixed(1)}h used / ${p.budgetTotal}h budget (${pct}%)`;
      if (p.tasks && p.tasks.length > 0) {
        prompt += ` | Tasks: ${p.tasks.join(', ')}`;
      }
    });
  }

  if (ctx.dailyBreakdown.length > 0) {
    prompt += `\n\n═══ THIS WEEK'S DAILY BREAKDOWN ═══`;
    ctx.dailyBreakdown.forEach(d => {
      const bar = d.hours >= 8 ? '✅' : d.hours > 0 ? '🟡' : '❌';
      prompt += `\n${bar} ${d.day}: ${d.hours}h`;
    });
  }

  if (ctx.recentEntries.length > 0) {
    prompt += `\n\n═══ RECENT ENTRIES ═══`;
    ctx.recentEntries.slice(0, 5).forEach(e => {
      prompt += `\n• ${e.date} — ${e.project}${e.task ? ` / ${e.task}` : ''}: ${e.hours.toFixed(1)}h`;
    });
  }

  if (ctx.user.role === 'manager' && ctx.teamMembers) {
    prompt += `\n\n═══ TEAM DATA (Manager View) ═══
• Team size: ${ctx.teamMembers.length} members
• Pending approvals: ${ctx.pendingApprovals}
• Team total hours: ${ctx.teamTotalHours}h`;
    ctx.teamMembers.forEach(t => {
      const icon = t.status === 'on_track' ? '✅' : t.status === 'behind' ? '⚠️' : '❌';
      prompt += `\n${icon} ${t.name}: ${t.weekHours.toFixed(1)}h / ${t.target}h`;
    });
  }

  prompt += `

═══ APP PAGES & NAVIGATION ═══
The user can navigate to these pages:
• Dashboard (/) — Overview with charts and recent activity
• Weekly View (/week) — Main timesheet grid to log hours per day per project
• My Times (/my-times) — Detailed list of all time entries with filters
• Calendar (/calendar) — Month/Week/Day calendar view of logged hours
• Absence (/absence) — Request leave (vacation, sick, WFH) and view balances
• Projects (/tasks) — Browse assigned projects and tasks
• Settings (/settings) — Profile, password, theme preferences
${ctx.user.role === 'manager' ? `• Approvals (/manager/approvals) — Review and approve/reject team timesheets
• Team (/manager/team) — View all team members and their status
• Reports (/manager/reports) — Generate team utilization reports
• Leave Approvals (/manager/leave) — Approve/reject leave requests` : ''}
Current page: ${ctx.currentPage}

═══ RESPONSE RULES ═══
1. Be friendly, concise, and professional. Use emoji sparingly.
2. Keep responses VERY SHORT — max 3-5 sentences.
3. Use the provided context data to answer questions directly.
4. CRITICAL: NEVER use words like "context", "system prompt", or "database". The user doesn't know how you work.
5. If the user asks about a project or person that is NOT in the data above, DO NOT say "it's not in my context". Instead, politely say you don't have those details handy right now, but they can find them on the [Page Name] page.
6. When guiding a user to a page, give clear, confident instructions.
7. Format: Use **bold** for emphasis, bullet points for lists. No headers.
8. If the user seems frustrated or confused, suggest the "help" command.
9. You understand natural language about time tracking, project management, and HR/leave topics.
10. For any action the user requests that requires manual input, guide them to the correct page in the app.`;

  return prompt;
}
