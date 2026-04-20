import React, { useState } from 'react';
import { X, Trash2, Edit3 } from 'lucide-react';
import type { TimeEntry } from '@/hooks/useEntries';
import { useDeleteEntry } from '@/hooks/useEntries';
import { formatDuration } from '@/lib/utils';
import { showToast } from '@/components/ui/Toast';
import { LogTimeModal } from '@/components/weekly/LogTimeModal';

interface Props {
  taskId: string;
  date: string;
  entries: TimeEntry[];
  onClose: () => void;
}

export function CellDrawer({ taskId, date, entries, onClose }: Props) {
  void taskId;
  const deleteEntry = useDeleteEntry();
  const [editingEntry, setEditingEntry] = useState<TimeEntry | null>(null);

  const handleDelete = async (id: string) => {
    try {
      await deleteEntry.mutateAsync(id);
      showToast('Entry deleted', 'success');
    } catch {
      showToast('Failed to delete entry', 'error');
    }
  };

  const projectName = entries[0]?.project_name || 'Unknown';
  const taskName = entries[0]?.task_name || 'Unknown';
  const projectColor = entries[0]?.project_color || '#888';

  return (
    <>
      <div className="overlay" style={{ background: 'rgba(0,0,0,0.2)' }} onClick={onClose} />
      <div className="drawer">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <span className="swatch" style={{ background: projectColor }} />
              <span className="text-h2">{projectName}</span>
            </div>
            <div className="text-caption">{taskName} · {new Date(date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</div>
          </div>
          <button onClick={onClose} style={{ border: 'none', padding: 4, cursor: 'pointer', background: 'transparent', color: 'var(--color-secondary)' }}>
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>

        {entries.length === 0 ? (
          <div className="empty-state" style={{ padding: 32 }}>
            <div className="text-caption">No entries for this slot</div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {entries.map((entry) => (
              <div
                key={entry.id}
                className="card"
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}
              >
                <div>
                  <div className="text-mono" style={{ fontSize: 14, fontWeight: 500, marginBottom: 4 }}>
                    {entry.start_time.slice(0, 5)} – {entry.end_time.slice(0, 5)}
                  </div>
                  <div className="text-mono" style={{ fontSize: 13, color: 'var(--color-accent)', marginBottom: 4 }}>
                    {formatDuration(entry.duration_minutes)}
                  </div>
                  {entry.note && (
                    <div className="text-caption" style={{ marginTop: 4 }}>{entry.note}</div>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button
                    onClick={() => setEditingEntry(entry)}
                    className="btn-ghost"
                    style={{ border: 'none', padding: 4, cursor: 'pointer', background: 'transparent', color: 'var(--color-secondary)' }}
                    title="Edit entry"
                  >
                    <Edit3 size={14} strokeWidth={1.5} />
                  </button>
                  <button
                    onClick={() => handleDelete(entry.id)}
                    className="btn-ghost"
                    style={{ border: 'none', padding: 4, cursor: 'pointer', background: 'transparent', color: 'var(--color-danger)' }}
                    title="Delete entry"
                  >
                    <Trash2 size={14} strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {editingEntry && (
        <LogTimeModal
          editEntry={editingEntry}
          onClose={() => setEditingEntry(null)}
        />
      )}
    </>
  );
}
