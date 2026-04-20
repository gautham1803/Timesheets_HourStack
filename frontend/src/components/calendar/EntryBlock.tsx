import React from 'react';
import { type TimeEntry } from '@/hooks/useEntries';

interface Props {
  entry: TimeEntry;
  variant: 'month' | 'week' | 'day';
  onClick?: (entry: TimeEntry) => void;
  dimmed?: boolean;
  style?: React.CSSProperties;
}

export function EntryBlock({ entry, variant, onClick, dimmed, style }: Props) {
  const color = entry.project_color || '#64748B';
  const bgColor = `color-mix(in srgb, ${color} 10%, transparent)`;
  const dur = entry.duration_minutes;
  const durStr = `${Math.floor(dur / 60)}h${dur % 60 > 0 ? ` ${dur % 60}m` : ''}`;
  const startStr = entry.start_time?.substring(0, 5) || '';
  const endStr = entry.end_time?.substring(0, 5) || '';

  if (variant === 'month') {
    return (
      <div
        onClick={(e) => { e.stopPropagation(); onClick?.(entry); }}
        style={{
          fontSize: 11,
          padding: '3px 6px',
          background: bgColor,
          borderRadius: 4,
          borderLeft: `3px solid ${color}`,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          cursor: 'pointer',
          transition: 'all 0.15s',
          opacity: dimmed ? 0.2 : 1,
          ...style,
        }}
        onMouseEnter={e => e.currentTarget.style.opacity = dimmed ? '0.4' : '0.85'}
        onMouseLeave={e => e.currentTarget.style.opacity = dimmed ? '0.2' : '1'}
      >
        <span style={{ fontWeight: 600, marginRight: 4 }}>{startStr}</span>
        <span style={{ color: 'var(--color-secondary)' }}>{entry.project_name}</span>
      </div>
    );
  }

  // Week / Day variant — richer block
  const isShort = dur < 30;

  if (isShort) {
    return (
      <div
        onClick={(e) => { e.stopPropagation(); onClick?.(entry); }}
        style={{
          position: 'absolute',
          left: 4, right: 4,
          background: bgColor,
          borderLeft: `4px solid ${color}`,
          borderRadius: 6,
          padding: '2px 8px',
          fontSize: 11,
          fontWeight: 600,
          cursor: 'pointer',
          overflow: 'hidden',
          whiteSpace: 'nowrap',
          textOverflow: 'ellipsis',
          transition: 'all 0.15s',
          opacity: dimmed ? 0.2 : 1,
          zIndex: 2,
          boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
          ...style,
        }}
        onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.12)'; e.currentTarget.style.transform = 'scale(1.01)'; }}
        onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 1px 4px rgba(0,0,0,0.06)'; e.currentTarget.style.transform = 'scale(1)'; }}
      >
        {entry.project_name} · {durStr}
      </div>
    );
  }

  return (
    <div
      onClick={(e) => { e.stopPropagation(); onClick?.(entry); }}
      style={{
        position: 'absolute',
        left: 4, right: 4,
        background: bgColor,
        borderLeft: `4px solid ${color}`,
        borderRadius: 6,
        padding: '6px 10px',
        cursor: 'pointer',
        overflow: 'hidden',
        transition: 'all 0.15s',
        opacity: dimmed ? 0.2 : 1,
        zIndex: 2,
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
        ...style,
      }}
      onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.12)'; e.currentTarget.style.transform = 'scale(1.01)'; }}
      onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 1px 4px rgba(0,0,0,0.06)'; e.currentTarget.style.transform = 'scale(1)'; }}
    >
      <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-primary)', lineHeight: 1.3 }}>
        {entry.project_name || 'Untitled'}
      </div>
      <div style={{ fontSize: 11, color: 'var(--color-secondary)', display: 'flex', alignItems: 'center', gap: 4 }}>
        {startStr} – {endStr}
        <span style={{ opacity: 0.6 }}>•</span>
        <span style={{ fontWeight: 600, color }}>{durStr}</span>
      </div>
      {dur >= 60 && entry.task_name && (
        <div style={{
          fontSize: 11, color: 'var(--color-secondary)', opacity: 0.8,
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
        }}>
          {entry.task_name}
        </div>
      )}
      {dur >= 90 && entry.note && (
        <div style={{
          fontSize: 10, color: 'var(--color-secondary)', opacity: 0.6,
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: 1,
        }}>
          {entry.note}
        </div>
      )}
    </div>
  );
}
