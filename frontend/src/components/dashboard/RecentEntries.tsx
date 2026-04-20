import React from 'react';
import type { RecentEntry } from '@/hooks/useDashboard';
import { formatDuration } from '@/lib/utils';

interface Props {
  entries: RecentEntry[];
}

export function RecentEntries({ entries }: Props) {
  if (!entries.length) {
    return <div className="empty-state" style={{ padding: 24 }}>No recent entries</div>;
  }

  return (
    <div className="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Project</th>
            <th>Task</th>
            <th>Duration</th>
            <th>Note</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr key={entry.id}>
              <td className="text-mono" style={{ fontSize: 13, color: 'var(--color-secondary)' }}>
                {new Date(entry.date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              </td>
              <td>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <span className="swatch" style={{ background: entry.project_color || '#888' }} />
                  {entry.project_name}
                </span>
              </td>
              <td>{entry.task_name}</td>
              <td className="text-mono" style={{ fontSize: 13 }}>{formatDuration(entry.duration_minutes)}</td>
              <td className="text-caption" style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {entry.note || '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
