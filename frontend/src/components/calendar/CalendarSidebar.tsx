import React from 'react';
import { type TimeEntry } from '@/hooks/useEntries';
import { type Project } from '@/hooks/useProjects';

interface Props {
  projects: Project[];
  entries: TimeEntry[];
  projectFilter: string | null;
  onProjectFilter: (id: string | null) => void;
  weeklyTarget?: number;
}

export function CalendarSidebar({ projects, entries, projectFilter, onProjectFilter, weeklyTarget = 40 }: Props) {
  const activeProjects = projects.filter(p => !p.is_archived);

  // Calculate weekly hours per project from the current entries
  const projectHours: Record<string, number> = {};
  entries.forEach(e => {
    const pid = e.project_id || 'unknown';
    projectHours[pid] = (projectHours[pid] || 0) + e.duration_minutes;
  });

  const totalMinutes = entries.reduce((sum, e) => sum + e.duration_minutes, 0);
  const totalHours = totalMinutes / 60;

  return (
    <div className="card" style={{
      width: 260, flexShrink: 0, padding: 0, overflowY: 'auto',
      display: 'flex', flexDirection: 'column', height: '100%',
    }}>
      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '16px 16px 12px', borderBottom: '1px solid var(--color-border)',
      }}>
        <h2 style={{ fontSize: 13, fontWeight: 700, margin: 0, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--color-secondary)' }}>
          My Projects
        </h2>
      </div>

      {/* Project list */}
      <div style={{ flex: 1, padding: '8px 0', overflowY: 'auto' }}>
        {activeProjects.length === 0 ? (
          <div style={{ padding: '24px 16px', textAlign: 'center', color: 'var(--color-secondary)', fontSize: 12 }}>
            No projects yet
          </div>
        ) : (
          activeProjects.map(p => {
            const mins = projectHours[p.id] || 0;
            const hrs = mins / 60;
            const budgetHrs = p.budget_hours || 20;
            const pct = Math.min(100, (hrs / budgetHrs) * 100);
            const isFiltered = projectFilter === p.id;
            const color = p.color || '#64748B';

            return (
              <div
                key={p.id}
                onClick={() => onProjectFilter(isFiltered ? null : p.id)}
                style={{
                  padding: '10px 16px',
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                  background: isFiltered ? 'color-mix(in srgb, var(--color-accent) 6%, transparent)' : 'transparent',
                  borderLeft: isFiltered ? `3px solid ${color}` : '3px solid transparent',
                }}
                onMouseEnter={e => {
                  if (!isFiltered) e.currentTarget.style.background = 'color-mix(in srgb, var(--color-primary) 3%, transparent)';
                }}
                onMouseLeave={e => {
                  if (!isFiltered) e.currentTarget.style.background = 'transparent';
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <div style={{
                    width: 10, height: 10, borderRadius: '50%',
                    backgroundColor: color,
                    boxShadow: `0 0 6px ${color}40`,
                    flexShrink: 0,
                  }} />
                  <span style={{
                    fontSize: 13, fontWeight: 600,
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                    flex: 1,
                  }}>
                    {p.name}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingLeft: 18 }}>
                  <div style={{
                    flex: 1, height: 4, borderRadius: 2,
                    background: 'var(--color-border)',
                    overflow: 'hidden',
                  }}>
                    <div style={{
                      width: `${pct}%`,
                      height: '100%',
                      borderRadius: 2,
                      background: color,
                      transition: 'width 0.4s ease',
                    }} />
                  </div>
                  <span style={{ fontSize: 11, color: 'var(--color-secondary)', fontWeight: 500, whiteSpace: 'nowrap' }}>
                    {hrs.toFixed(1)}h / {budgetHrs}h
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Week total footer */}
      <div style={{
        padding: '14px 16px', borderTop: '1px solid var(--color-border)',
        background: 'color-mix(in srgb, var(--color-accent) 3%, transparent)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--color-secondary)' }}>
            Week Total
          </span>
          <span style={{
            fontSize: 14, fontWeight: 700,
            color: totalHours >= weeklyTarget ? 'var(--color-success)' : totalHours >= weeklyTarget * 0.7 ? 'var(--color-warning)' : 'var(--color-danger)',
          }}>
            {totalHours.toFixed(1)}h / {weeklyTarget}h
          </span>
        </div>
        <div style={{ height: 6, borderRadius: 3, background: 'var(--color-border)', overflow: 'hidden' }}>
          <div style={{
            width: `${Math.min(100, (totalHours / weeklyTarget) * 100)}%`,
            height: '100%',
            borderRadius: 3,
            background: totalHours >= weeklyTarget
              ? 'var(--color-success)'
              : totalHours >= weeklyTarget * 0.7
                ? 'var(--color-warning)'
                : 'var(--color-danger)',
            transition: 'width 0.4s ease',
          }} />
        </div>
      </div>
    </div>
  );
}
