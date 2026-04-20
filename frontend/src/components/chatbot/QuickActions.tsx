import React from 'react';
import { useAuth } from '@/providers/auth';
import { type ChatAction } from '@/lib/chatHandlers';

interface Props {
  onAction: (action: ChatAction) => void;
  hasGaps?: boolean;
  pendingApprovals?: number;
  timesheetStatus?: string;
}

export function QuickActions({ onAction, hasGaps, pendingApprovals, timesheetStatus }: Props) {
  const { role } = useAuth();
  
  const chips: ChatAction[] = [
    { label: '⏱ Log Time', intent: 'LOG_TIME' },
    { label: '📊 My Hours', intent: 'QUERY_HOURS' },
  ];

  if (timesheetStatus === 'draft') {
    chips.push({ label: '📋 Submit Week', intent: 'SUBMIT_TIMESHEET' });
  }

  if (hasGaps) {
    chips.push({ label: '⚠️ View Gaps', intent: 'QUERY_GAPS' });
  }

  if (role === 'manager') {
    if (pendingApprovals && pendingApprovals > 0) {
      chips.push({ label: `✅ ${pendingApprovals} Pending`, intent: 'QUERY_PENDING_APPROVALS' });
    }
    chips.push({ label: '👥 Team Status', intent: 'QUERY_TEAM_OVERVIEW' });
  }

  const visible = chips.slice(0, 4);

  return (
    <div style={{
      display: 'flex', gap: 6, padding: '8px 16px',
      overflowX: 'auto', borderTop: '1px solid var(--color-border)',
      flexShrink: 0,
    }}>
      {visible.map((chip, i) => (
        <button
          key={i}
          onClick={() => onAction(chip)}
          style={{
            padding: '5px 12px',
            fontSize: 11,
            fontWeight: 600,
            borderRadius: 16,
            border: '1px solid var(--color-border)',
            background: 'var(--color-background)',
            color: 'var(--color-primary)',
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            transition: 'all 0.15s',
          }}
          onMouseEnter={e => {
            e.currentTarget.style.borderColor = 'var(--color-accent)';
            e.currentTarget.style.color = 'var(--color-accent)';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.borderColor = 'var(--color-border)';
            e.currentTarget.style.color = 'var(--color-primary)';
          }}
        >
          {chip.label}
        </button>
      ))}
    </div>
  );
}
