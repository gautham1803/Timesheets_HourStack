import React, { useMemo } from 'react';
import { Clock } from 'lucide-react';
import type { TimeEntry } from '@/hooks/useEntries';
import { getDaysOfWeek, toISODate, DAY_NAMES, formatDuration } from '@/lib/utils';

interface Props {
  entries: TimeEntry[];
  weekStart: Date;
  onCellClick: (taskId: string, date: string) => void;
}

interface RowData {
  taskId: string;
  taskName: string;
  projectName: string;
  projectColor: string;
  dailyMinutes: Record<string, number>;
  weekTotal: number;
}

export function WeeklyGrid({ entries, weekStart, onCellClick }: Props) {
  const days = useMemo(() => getDaysOfWeek(weekStart), [weekStart]);
  const dayStrings = useMemo(() => days.map((d) => toISODate(d)), [days]);

  const rows = useMemo(() => {
    const map = new Map<string, RowData>();

    entries.forEach((entry) => {
      if (!map.has(entry.task_id)) {
        map.set(entry.task_id, {
          taskId: entry.task_id,
          taskName: entry.task_name || 'Unknown',
          projectName: entry.project_name || 'Unknown',
          projectColor: entry.project_color || '#888',
          dailyMinutes: {},
          weekTotal: 0,
        });
      }
      const row = map.get(entry.task_id)!;
      row.dailyMinutes[entry.date] = (row.dailyMinutes[entry.date] || 0) + entry.duration_minutes;
      row.weekTotal += entry.duration_minutes;
    });

    return Array.from(map.values()).sort((a, b) => a.projectName.localeCompare(b.projectName));
  }, [entries]);

  const dailyTotals = useMemo(() => {
    const totals: Record<string, number> = {};
    dayStrings.forEach((d) => { totals[d] = 0; });
    entries.forEach((e) => {
      if (totals[e.date] !== undefined) {
        totals[e.date] += e.duration_minutes;
      }
    });
    return totals;
  }, [entries, dayStrings]);

  const grandTotal = entries.reduce((sum, e) => sum + e.duration_minutes, 0);

  if (rows.length === 0) {
    return (
      <div className="card empty-state" style={{ padding: 48 }}>
        <Clock size={32} strokeWidth={1.5} style={{ color: 'var(--color-secondary)' }} />
        <div style={{ fontSize: 16, fontWeight: 500 }}>No time logged this week</div>
        <div className="text-caption">Click "Log Time" to add your first entry.</div>
      </div>
    );
  }

  return (
    <div className="week-grid" style={{ boxShadow: 'var(--shadow-card)' }}>
      {/* Header row */}
      <div className="week-grid-header">Project / Task</div>
      {days.map((d, i) => (
        <div key={i} className="week-grid-header" style={{ textAlign: 'center' }}>
          <div>{DAY_NAMES[i]}</div>
          <div style={{ fontSize: 11, fontWeight: 400, opacity: 0.7 }}>
            {d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
          </div>
        </div>
      ))}
      <div className="week-grid-header" style={{ textAlign: 'center' }}>Total</div>

      {/* Data rows */}
      {rows.map((row) => (
        <React.Fragment key={row.taskId}>
          <div className="week-grid-label">
            <span className="swatch" style={{ background: row.projectColor }} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {row.projectName}
              </div>
              <div style={{ fontSize: 12, color: 'var(--color-secondary)' }}>{row.taskName}</div>
            </div>
          </div>
          {dayStrings.map((dateStr) => {
            const minutes = row.dailyMinutes[dateStr] || 0;
            return (
              <div
                key={dateStr}
                className="week-grid-cell"
                onClick={() => onCellClick(row.taskId, dateStr)}
              >
                {minutes > 0 && (
                  <span
                    className="pill"
                    style={{
                      background: `color-mix(in srgb, ${row.projectColor} 15%, transparent)`,
                      color: row.projectColor,
                    }}
                  >
                    {formatDuration(minutes)}
                  </span>
                )}
              </div>
            );
          })}
          <div className="week-grid-total">{formatDuration(row.weekTotal)}</div>
        </React.Fragment>
      ))}

      {/* Footer row */}
      <div className="week-grid-label" style={{ fontWeight: 600, fontSize: 13, color: 'var(--color-secondary)' }}>
        Daily Total
      </div>
      {dayStrings.map((dateStr) => (
        <div key={dateStr} className="week-grid-total" style={{ fontWeight: 600 }}>
          {dailyTotals[dateStr] > 0 ? formatDuration(dailyTotals[dateStr]) : '—'}
        </div>
      ))}
      <div className="week-grid-total" style={{ fontWeight: 700, color: 'var(--color-accent)' }}>
        {formatDuration(grandTotal)}
      </div>
    </div>
  );
}
