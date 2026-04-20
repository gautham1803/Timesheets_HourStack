// Intent handler functions for the HourStack AI chatbot.
// Each handler reads from react-query cache and returns bot response messages.

import { type ChatContext } from './chatContext';
import { type DetectedIntent } from './chatIntents';

export interface ChatAction {
  label: string;
  intent: string;
  params?: Record<string, string>;
  variant?: 'primary' | 'secondary' | 'danger';
}

export interface BotResponse {
  text: string;
  actions?: ChatAction[];
  navigateTo?: string;
}

const PAGE_MAP: Record<string, string> = {
  dashboard: '/', home: '/', calendar: '/calendar', week: '/week',
  weekly: '/week', 'my times': '/my-times', times: '/my-times',
  absence: '/absence', leave: '/absence', projects: '/tasks', tasks: '/tasks',
  settings: '/settings', approvals: '/manager/approvals', team: '/manager/team',
  reports: '/manager/reports',
};

// ===== Handler Functions =====

export function handleIntent(intent: DetectedIntent, ctx: ChatContext): BotResponse {
  switch (intent.intent) {
    case 'GREETING': return handleGreeting(ctx);
    case 'HELP': return handleHelp(ctx);
    case 'QUERY_HOURS': return handleQueryHours(ctx);
    case 'QUERY_GAPS': return handleQueryGaps(ctx);
    case 'QUERY_BUDGET': return handleQueryBudget(ctx);
    case 'QUERY_LEAVE_BALANCE': return handleLeaveBalance(ctx);
    case 'SUBMIT_TIMESHEET': return handleSubmitTimesheet(ctx);
    case 'LOG_TIME': return handleLogTime(intent, ctx);
    case 'COPY_YESTERDAY': return handleCopyYesterday();
    case 'REQUEST_LEAVE': return handleRequestLeave(intent);
    case 'QUERY_REJECTION': return handleQueryRejection();
    case 'NAVIGATE': return handleNavigate(intent);
    // Manager intents
    case 'QUERY_PENDING_APPROVALS': return handlePendingApprovals(ctx);
    case 'QUERY_TEAM_OVERVIEW': return handleTeamOverview(ctx);
    case 'APPROVE_TIMESHEET': return handleApproveTimesheet(intent, ctx);
    case 'REJECT_TIMESHEET': return handleRejectTimesheet(intent, ctx);
    case 'QUERY_BUDGET_ALERTS': return handleBudgetAlerts(ctx);
    case 'QUERY_TEAM_ABSENCES': return handleTeamAbsences();
    default:
      return { text: "I'm not sure how to help with that. Try asking about your hours, submitting timesheets, or type **help** to see what I can do!" };
  }
}

function handleGreeting(ctx: ChatContext): BotResponse {
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const remaining = Math.max(0, ctx.user.weeklyTarget - ctx.currentWeekHours);

  let status = '';
  if (ctx.currentWeekHours > 0) {
    status = `\nYou've logged **${ctx.currentWeekHours.toFixed(1)}h** this week (${remaining.toFixed(1)}h remaining).`;
  }

  return {
    text: `${greeting}, ${ctx.user.name}! 👋${status}\n\nHow can I help you today?`,
    actions: [
      { label: '⏱ Log Time', intent: 'LOG_TIME' },
      { label: '📊 My Hours', intent: 'QUERY_HOURS' },
      ...(ctx.user.role === 'manager' ? [{ label: '👥 Team Status', intent: 'QUERY_TEAM_OVERVIEW' }] : []),
    ],
  };
}

function handleHelp(ctx: ChatContext): BotResponse {
  let text = `Here's what I can help with:\n\n` +
    `**📊 Queries**\n` +
    `• "How many hours this week?"\n` +
    `• "Show gaps this week"\n` +
    `• "Budget remaining"\n` +
    `• "Leave balance"\n\n` +
    `**⚡ Actions**\n` +
    `• "Log 3 hours on [Project]"\n` +
    `• "Submit my timesheet"\n` +
    `• "Request 2 days vacation"\n` +
    `• "Copy yesterday"`;

  if (ctx.user.role === 'manager') {
    text += `\n\n**👔 Manager**\n` +
      `• "Pending approvals"\n` +
      `• "Team status"\n` +
      `• "Approve [name]'s timesheet"\n` +
      `• "Budget alerts"`;
  }

  text += `\n\n**🧭 Navigation**\n• "Go to calendar" / "Show approvals"`;

  return { text };
}

function handleQueryHours(ctx: ChatContext): BotResponse {
  const remaining = Math.max(0, ctx.user.weeklyTarget - ctx.currentWeekHours);
  const pct = Math.round((ctx.currentWeekHours / ctx.user.weeklyTarget) * 100);
  const bar = pct >= 90 ? '🟢' : pct >= 50 ? '🟡' : '🔴';

  let text = `${bar} **This week: ${ctx.currentWeekHours.toFixed(1)}h / ${ctx.user.weeklyTarget}h** (${pct}%)\n`;
  text += `📅 Today: ${ctx.todayHours.toFixed(1)}h\n`;
  text += `⏳ Remaining: ${remaining.toFixed(1)}h`;

  if (ctx.gaps.length > 0) {
    text += `\n⚠️ ${ctx.gaps.length} day(s) with no entries`;
  }

  const actions: ChatAction[] = [];
  if (remaining > 0) actions.push({ label: '⏱ Log Time', intent: 'LOG_TIME' });
  if (ctx.gaps.length > 0) actions.push({ label: '⚠️ View Gaps', intent: 'QUERY_GAPS' });
  actions.push({ label: '📅 Open Calendar', intent: 'NAVIGATE', params: { page: 'calendar' } });

  return { text, actions };
}

function handleQueryGaps(ctx: ChatContext): BotResponse {
  if (ctx.gaps.length === 0) {
    return {
      text: '✅ No gaps this week — all weekdays have logged hours!',
      actions: [{ label: '📊 My Hours', intent: 'QUERY_HOURS' }],
    };
  }

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const formatted = ctx.gaps.map(g => {
    const d = new Date(g + 'T00:00:00');
    return `• **${dayNames[d.getDay()]} ${d.getDate()}** — 0h logged`;
  }).join('\n');

  return {
    text: `⚠️ **${ctx.gaps.length} gap(s) found this week:**\n${formatted}\n\nWould you like to log time for these days?`,
    actions: [
      { label: '⏱ Log Time', intent: 'LOG_TIME' },
      { label: '📋 Copy Yesterday', intent: 'COPY_YESTERDAY' },
    ],
  };
}

function handleQueryBudget(ctx: ChatContext): BotResponse {
  if (ctx.projects.length === 0) {
    return { text: 'No projects found. Ask your manager to assign you a project.' };
  }

  const lines = ctx.projects.map(p => {
    const pct = Math.round((p.budgetUsed / p.budgetTotal) * 100);
    const icon = pct >= 90 ? '🔴' : pct >= 70 ? '🟡' : '🟢';
    return `${icon} **${p.name}**: ${p.budgetUsed.toFixed(1)}h / ${p.budgetTotal}h (${pct}%)`;
  });

  return {
    text: `**Project Budgets:**\n${lines.join('\n')}`,
    actions: [{ label: '📁 View Projects', intent: 'NAVIGATE', params: { page: 'projects' } }],
  };
}

function handleLeaveBalance(ctx: ChatContext): BotResponse {
  return {
    text: `🏖️ **Leave Balance**: ${ctx.leaveBalance} days remaining\n\nWant to request time off?`,
    actions: [
      { label: '📝 Request Leave', intent: 'REQUEST_LEAVE' },
      { label: '📅 View Absences', intent: 'NAVIGATE', params: { page: 'absence' } },
    ],
  };
}

function handleSubmitTimesheet(ctx: ChatContext): BotResponse {
  const remaining = Math.max(0, ctx.user.weeklyTarget - ctx.currentWeekHours);
  const pct = Math.round((ctx.currentWeekHours / ctx.user.weeklyTarget) * 100);

  if (ctx.currentWeekHours === 0) {
    return {
      text: "❌ You haven't logged any hours this week. Log some time before submitting!",
      actions: [{ label: '⏱ Log Time', intent: 'LOG_TIME' }],
    };
  }

  if (pct < 80) {
    return {
      text: `⚠️ You've only logged **${ctx.currentWeekHours.toFixed(1)}h** this week (target: ${ctx.user.weeklyTarget}h — **${remaining.toFixed(1)}h short**).\n\nAre you sure you want to submit?`,
      actions: [
        { label: '✏️ Keep Editing', intent: 'NAVIGATE', params: { page: 'weekly' } },
        { label: '📋 Submit Anyway', intent: 'CONFIRM_SUBMIT', variant: 'primary' },
      ],
    };
  }

  return {
    text: `📋 Ready to submit **${ctx.currentWeekHours.toFixed(1)}h** for this week (${pct}% of target).\n\nYour manager will be notified for review.`,
    actions: [
      { label: '✅ Confirm & Submit', intent: 'CONFIRM_SUBMIT', variant: 'primary' },
      { label: '✏️ Review First', intent: 'NAVIGATE', params: { page: 'weekly' } },
    ],
  };
}

function handleLogTime(intent: DetectedIntent, ctx: ChatContext): BotResponse {
  const { hours, project, startTime, endTime, task, date } = intent.params;

  if (!hours && !project) {
    return {
      text: "📝 I can help you log time! Try saying:\n• \"Log 3 hours on Webilent\"\n• \"8h on Navasoft today\"\n• \"Log 2h on Swiggy from 3pm to 5pm for task bug fixing\"\n\nOr open the weekly view to enter hours manually.",
      actions: [{ label: '📅 Open Weekly', intent: 'NAVIGATE', params: { page: 'weekly' } }],
    };
  }

  // Fuzzy match project name — tries multiple strategies
  if (project) {
    const projectLower = project.toLowerCase();
    const match = ctx.projects.find(p => {
      const pName = p.name.toLowerCase();
      // Exact match
      if (pName === projectLower) return true;
      // Project name contains input
      if (pName.includes(projectLower)) return true;
      // Input contains project name or first word
      if (projectLower.includes(pName) || projectLower.includes(pName.split(' ')[0])) return true;
      // First word match (e.g., "webilent" matches "Webilent Application")
      if (pName.split(' ')[0] === projectLower.split(' ')[0]) return true;
      // Partial start match (e.g., "web" matches "Webilent Application")
      if (pName.startsWith(projectLower.slice(0, 3))) return true;
      return false;
    });

    if (match) {
      // Build rich confirmation
      let text = `✅ **Log Time Confirmation:**\n📁 **${match.name}**\n⏱ **${hours}h**`;
      if (startTime && endTime) text += `\n🕐 ${startTime} — ${endTime}`;
      if (date && date !== 'today') {
        text += `\n📅 ${/^\d+$/.test(date) ? `${date}th` : date}`;
      } else {
        text += `\n📅 Today`;
      }
      if (task) text += `\n🏷️ Task: ${task}`;
      text += `\n\nOpen the weekly view to save this entry.`;

      return {
        text,
        actions: [
          { label: '📅 Open Weekly View', intent: 'NAVIGATE', params: { page: 'weekly' }, variant: 'primary' },
          { label: '📅 Open Calendar', intent: 'NAVIGATE', params: { page: 'calendar' } },
        ],
      };
    }

    // No match — return special flag so useChatBot routes to Groq AI
    return {
      text: `_NEEDS_AI_`,
    };
  }

  return {
    text: `Which project should I log ${hours}h to? Your projects:\n${ctx.projects.map(p => `• ${p.name}`).join('\n')}`,
  };
}

function handleCopyYesterday(): BotResponse {
  return {
    text: "📋 I'll copy yesterday's entries. Head to the weekly view to use the **Copy Yesterday** button.",
    actions: [
      { label: '📅 Open Weekly View', intent: 'NAVIGATE', params: { page: 'weekly' }, variant: 'primary' },
    ],
  };
}

function handleRequestLeave(intent: DetectedIntent): BotResponse {
  const { days, type } = intent.params;

  let text = "🏖️ **Request Leave**\n\n";
  if (days) text += `Duration: ${days} day(s)\n`;
  if (type) text += `Type: ${type}\n`;
  text += "\nHead to the Absence page to submit your leave request with specific dates.";

  return {
    text,
    actions: [
      { label: '📅 Open Absence Page', intent: 'NAVIGATE', params: { page: 'absence' }, variant: 'primary' },
    ],
    navigateTo: '/absence',
  };
}

function handleQueryRejection(): BotResponse {
  return {
    text: "Check your weekly view for rejected entries — they'll show rejection reasons in a red banner at the top.",
    actions: [
      { label: '📅 Open Weekly View', intent: 'NAVIGATE', params: { page: 'weekly' } },
    ],
  };
}

function handleNavigate(intent: DetectedIntent): BotResponse {
  const page = intent.params.page || '';
  const route = PAGE_MAP[page];

  if (route) {
    return {
      text: `🧭 Navigating to **${page}**...`,
      navigateTo: route,
    };
  }

  const available = Object.keys(PAGE_MAP).filter(k => !['home'].includes(k)).join(', ');
  return {
    text: `I don't know the page "${page}". Try: ${available}`,
  };
}

// ===== Manager Handlers =====

function handlePendingApprovals(ctx: ChatContext): BotResponse {
  if (ctx.user.role !== 'manager') {
    return { text: "This feature is for managers only." };
  }

  const count = ctx.pendingApprovals || 0;
  if (count === 0) {
    return {
      text: "✅ No pending timesheets to review. You're all caught up!",
      actions: [{ label: '📊 Team Overview', intent: 'QUERY_TEAM_OVERVIEW' }],
    };
  }

  return {
    text: `📬 You have **${count} timesheet(s)** waiting for review.\n\nHead to the approvals page to review them.`,
    actions: [
      { label: '✅ Review Now', intent: 'NAVIGATE', params: { page: 'approvals' }, variant: 'primary' },
    ],
  };
}

function handleTeamOverview(ctx: ChatContext): BotResponse {
  if (ctx.user.role !== 'manager') {
    return { text: "This feature is for managers only." };
  }

  if (!ctx.teamMembers || ctx.teamMembers.length === 0) {
    return { text: "No team data available yet. Check the manager dashboard." };
  }

  const lines = ctx.teamMembers.map(t => {
    const pct = Math.round((t.weekHours / t.target) * 100);
    const icon = t.status === 'on_track' ? '✅' : t.status === 'behind' ? '⚠️' : '❌';
    return `${icon} **${t.name}** — ${t.weekHours.toFixed(1)}h (${pct}%)`;
  });

  const teamTotal = ctx.teamTotalHours || 0;
  const teamTarget = ctx.teamMembers.length * 40;

  return {
    text: `**Team This Week:**\n${lines.join('\n')}\n─────────────\n📊 Team total: **${teamTotal.toFixed(1)}h / ${teamTarget}h**`,
    actions: [
      { label: '✅ Review Approvals', intent: 'NAVIGATE', params: { page: 'approvals' } },
      { label: '📊 Full Report', intent: 'NAVIGATE', params: { page: 'reports' } },
    ],
  };
}

function handleApproveTimesheet(intent: DetectedIntent, ctx: ChatContext): BotResponse {
  if (ctx.user.role !== 'manager') {
    return { text: "Only managers can approve timesheets." };
  }

  const empName = intent.params.employeeName;
  if (!empName) {
    return { text: "Which employee's timesheet should I approve? E.g., \"approve Priya's timesheet\"" };
  }

  return {
    text: `✅ To approve **${empName}**'s timesheet, head to the approvals page.`,
    actions: [
      { label: '👤 Open Approvals', intent: 'NAVIGATE', params: { page: 'approvals' }, variant: 'primary' },
    ],
    navigateTo: '/manager/approvals',
  };
}

function handleRejectTimesheet(intent: DetectedIntent, ctx: ChatContext): BotResponse {
  if (ctx.user.role !== 'manager') {
    return { text: "Only managers can reject timesheets." };
  }

  const empName = intent.params.employeeName;
  return {
    text: `↩️ To reject **${empName || 'the'}** timesheet with feedback, head to the approvals page.`,
    actions: [
      { label: '👤 Open Approvals', intent: 'NAVIGATE', params: { page: 'approvals' }, variant: 'primary' },
    ],
    navigateTo: '/manager/approvals',
  };
}

function handleBudgetAlerts(ctx: ChatContext): BotResponse {
  if (ctx.user.role !== 'manager') {
    return { text: "Budget alerts are available for managers only." };
  }

  const atRisk = ctx.projects.filter(p => (p.budgetUsed / p.budgetTotal) > 0.85);
  if (atRisk.length === 0) {
    return { text: "✅ All project budgets are healthy — no alerts." };
  }

  const lines = atRisk.map(p => {
    const pct = Math.round((p.budgetUsed / p.budgetTotal) * 100);
    return `🔴 **${p.name}**: ${pct}% used (${p.budgetUsed.toFixed(1)}h / ${p.budgetTotal}h)`;
  });

  return {
    text: `⚠️ **Budget Alerts:**\n${lines.join('\n')}`,
    actions: [{ label: '📁 View Projects', intent: 'NAVIGATE', params: { page: 'projects' } }],
  };
}

function handleTeamAbsences(): BotResponse {
  return {
    text: "📅 Check the team leave calendar on the Leave Approvals page.",
    actions: [
      { label: '📅 Leave Approvals', intent: 'NAVIGATE', params: { page: '/manager/leave' } },
    ],
    navigateTo: '/manager/leave',
  };
}
