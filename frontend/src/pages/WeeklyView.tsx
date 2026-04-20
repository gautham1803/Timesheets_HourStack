import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Download, RefreshCw, Loader2, Copy, Send, CheckCircle, X, FileText, ChevronDown, Printer } from 'lucide-react';
import { useEntries, useCreateEntry, useUpdateEntry, useDeleteEntry, useSubmitEntries, useRecallEntries, useDuplicateEntries } from '@/hooks/useEntries';
import { useProjects, useTasks } from '@/hooks/useProjects';
import { getWeekStart, toISODate, formatHours } from '@/lib/utils';
import { WeekNavigator } from '@/components/weekly/WeekNavigator';
import { SmartEntryBar } from '@/components/smart/SmartEntryBar';
import { showToast } from '@/components/ui/Toast';
import { api } from '@/lib/api';
import { useAuth } from '@/providers/auth';
import { useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { TimesheetDocument, printTimesheetPdf, buildTimesheetRows } from '@/components/ui/TimesheetDocument';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';

interface CellState {
  id: string | null;
  duration: string;
  originalDuration: string;
}

interface RowState {
  id: string;
  projectId: string;
  taskId: string;
  cells: Record<string, CellState>;
}

// Smart duration input — accepts: "8" → "8:00", "8.5" → "8:30", "1:30" → "1:30", "30m" → "0:30"
function smartFormatDuration(raw: string): string {
  const val = raw.trim();
  if (!val) return '';

  // Already formatted as h:mm
  if (/^\d+:\d{2}$/.test(val)) return val;

  // "30m" or "45m"
  const mMatch = val.match(/^(\d+)\s*m$/i);
  if (mMatch) {
    const m = parseInt(mMatch[1]);
    return `${Math.floor(m / 60)}:${(m % 60).toString().padStart(2, '0')}`;
  }

  // "8h" or just "8"
  const hMatch = val.match(/^(\d+)\s*h?$/i);
  if (hMatch) {
    return `${parseInt(hMatch[1])}:00`;
  }

  // "8.5" or "8.25" (decimal hours)
  const decMatch = val.match(/^(\d+)\.(\d+)$/);
  if (decMatch) {
    const h = parseInt(decMatch[1]);
    const frac = parseFloat(`0.${decMatch[2]}`);
    const m = Math.round(frac * 60);
    return `${h}:${m.toString().padStart(2, '0')}`;
  }

  // "1:3" → "1:30" (partial)
  const partialMatch = val.match(/^(\d+):(\d)$/);
  if (partialMatch) {
    return `${partialMatch[1]}:${partialMatch[2]}0`;
  }

  return val;
}

// Quick hour presets
const PRESETS = [0, 4, 6, 7, 7.5, 8];

function HourCell({ value, onChange, placeholder, disabled }: {
  value: string; onChange: (v: string) => void; placeholder?: string; disabled?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [localVal, setLocalVal] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);
  const [showPresets, setShowPresets] = useState(false);

  useEffect(() => { setLocalVal(value); }, [value]);

  const handleBlur = () => {
    setEditing(false);
    setShowPresets(false);
    const formatted = smartFormatDuration(localVal);
    setLocalVal(formatted);
    if (formatted !== value) onChange(formatted);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      (e.target as HTMLInputElement).blur();
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      const mins = parseDur(localVal);
      const newVal = formatMins(mins + 30);
      setLocalVal(newVal);
      onChange(newVal);
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const mins = parseDur(localVal);
      const newVal = formatMins(Math.max(0, mins - 30));
      setLocalVal(newVal);
      onChange(newVal);
    }
  };

  const parseDur = (v: string) => {
    if (!v) return 0;
    const parts = v.split(':');
    if (parts.length === 2) return (parseInt(parts[0]) || 0) * 60 + (parseInt(parts[1]) || 0);
    return (parseInt(v) || 0) * 60;
  };

  const formatMins = (m: number) => {
    if (m <= 0) return '';
    return `${Math.floor(m / 60)}:${(m % 60).toString().padStart(2, '0')}`;
  };

  const handlePreset = (hrs: number) => {
    const formatted = hrs === 0 ? '' : `${Math.floor(hrs)}:${((hrs % 1) * 60).toString().padStart(2, '0')}`;
    setLocalVal(formatted);
    onChange(formatted);
    setShowPresets(false);
  };

  const displayVal = localVal || '';
  const isEmpty = !displayVal;

  return (
    <div style={{ position: 'relative' }}>
      <input
        ref={inputRef}
        className="input-field"
        style={{
          width: '100%', textAlign: 'center', padding: '6px 0', height: 32,
          fontWeight: displayVal ? 500 : 400,
          color: disabled ? 'var(--color-border)' : isEmpty ? 'var(--color-secondary)' : 'var(--color-primary)',
          cursor: disabled ? 'not-allowed' : 'text',
          background: disabled ? 'color-mix(in srgb, var(--color-surface) 50%, var(--color-background))' : 'transparent',
          border: 'none'
        }}
        disabled={disabled}
        value={editing ? localVal : displayVal}
        placeholder={placeholder || '0:00'}
        onFocus={(e) => { setEditing(true); setShowPresets(true); e.target.select(); }}
        onBlur={handleBlur}
        onChange={(e) => setLocalVal(e.target.value)}
        onKeyDown={handleKeyDown}
        title="Type: 8, 8h, 8.5, 1:30, 30m — or use ↑↓ arrows (±30min)"
      />
      {/* Preset dropdown */}
      {showPresets && (
        <div
          style={{
            position: 'absolute', top: '100%', left: '50%', transform: 'translateX(-50%)',
            background: 'var(--color-surface)', border: '1px solid var(--color-border)',
            borderRadius: 6, padding: 4, display: 'flex', gap: 2, zIndex: 20,
            boxShadow: 'var(--shadow-dropdown)', marginTop: 2, whiteSpace: 'nowrap',
          }}
          onMouseDown={(e) => e.preventDefault()} // prevent blur
        >
          {PRESETS.map(h => (
            <button
              key={h}
              type="button"
              onMouseDown={(e) => { e.preventDefault(); handlePreset(h); }}
              style={{
                padding: '3px 6px', fontSize: 10, fontWeight: 600, borderRadius: 4,
                border: 'none', cursor: 'pointer', minWidth: 28,
                background: displayVal === `${Math.floor(h)}:${((h % 1) * 60).toString().padStart(2, '0')}` ? 'var(--color-accent)' : 'transparent',
                color: displayVal === `${Math.floor(h)}:${((h % 1) * 60).toString().padStart(2, '0')}` ? '#fff' : 'var(--color-secondary)',
              }}
            >
              {h === 0 ? '—' : h % 1 === 0 ? `${h}h` : `${h}h`}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// Activity dropdown
function ActivitySelect({ projectId, value, onChange, disabled }: { projectId: string; value: string; onChange: (e: any) => void; disabled: boolean }) {
  const { data: tasks = [] } = useTasks(projectId);
  return (
    <select
      className="input-field"
      style={{ width: '100%', padding: '6px 10px', height: 32 }}
      value={value} onChange={onChange} disabled={disabled}
    >
      <option value="">Select activity</option>
      {tasks.map((t: any) => <option key={t.id} value={t.id}>{t.name}</option>)}
    </select>
  );
}

export default function WeeklyView() {
  const [searchParams] = useSearchParams();
  const [weekStart, setWeekStart] = useState(() => {
    const weekParam = searchParams.get('week');
    if (weekParam) {
      const d = new Date(weekParam + 'T00:00:00');
      if (!isNaN(d.getTime())) return d;
    }
    return getWeekStart();
  });

  const weekStartStr = toISODate(weekStart);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 6);
  const weekEndStr = toISODate(weekEnd);

  const { data: entries = [], isLoading: entriesLoading } = useEntries(weekStartStr, weekEndStr);
  const { data: projects = [] } = useProjects();

  const createEntry = useCreateEntry();
  const updateEntry = useUpdateEntry();
  const deleteEntry = useDeleteEntry();
  const submitEntries = useSubmitEntries();
  const recallEntries = useRecallEntries();
  const duplicateEntries = useDuplicateEntries();
  const [isSaving, setIsSaving] = useState(false);
  const [rows, setRows] = useState<RowState[]>([]);

  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }).map((_, i) => {
      const d = new Date(weekStart);
      d.setDate(d.getDate() + i);
      return d;
    });
  }, [weekStart]);

  // Load backend entries into rows
  useEffect(() => {
    if (entriesLoading) return;

    const grouped: Record<string, Record<string, { id: string, mins: number }>> = {};
    entries.forEach(e => {
      if (!grouped[e.task_id]) grouped[e.task_id] = {};
      if (!grouped[e.task_id][e.date]) {
        grouped[e.task_id][e.date] = { id: e.id, mins: e.duration_minutes };
      } else {
        grouped[e.task_id][e.date].mins += e.duration_minutes;
      }
    });

    const newRows: RowState[] = [];
    Object.keys(grouped).forEach((taskId, index) => {
      const matchingEntry = entries.find(e => e.task_id === taskId);
      const projectId = matchingEntry?.project_id || '';

      const cells: Record<string, CellState> = {};
      weekDays.forEach(d => {
        const dateStr = toISODate(d);
        const backendVal = grouped[taskId]?.[dateStr];
        let durStr = '';
        if (backendVal && backendVal.mins > 0) {
          const h = Math.floor(backendVal.mins / 60);
          const m = backendVal.mins % 60;
          durStr = `${h}:${m.toString().padStart(2, '0')}`;
        }
        cells[dateStr] = { id: backendVal?.id || null, duration: durStr, originalDuration: durStr };
      });

      newRows.push({ id: `row-${index}`, projectId, taskId, cells });
    });

    if (newRows.length === 0) newRows.push(createEmptyRow());
    setRows(newRows);
  }, [entries, entriesLoading, weekDays]);

  const createEmptyRow = (): RowState => {
    const cells: Record<string, CellState> = {};
    weekDays.forEach(d => { cells[toISODate(d)] = { id: null, duration: '', originalDuration: '' }; });
    return { id: `row-new-${Date.now()}`, projectId: '', taskId: '', cells };
  };

  const navigateWeek = (direction: -1 | 1) => {
    const next = new Date(weekStart);
    next.setDate(next.getDate() + direction * 7);
    setWeekStart(next);
  };

  const handleAddRow = () => setRows([...rows, createEmptyRow()]);

  const handleUpdateDuration = (rowId: string, dateStr: string, val: string) => {
    setRows(prev => prev.map(r => {
      if (r.id === rowId) {
        return { ...r, cells: { ...r.cells, [dateStr]: { ...r.cells[dateStr], duration: val } } };
      }
      return r;
    }));
  };

  // Fill weekdays (Mon-Fri) with a preset value
  const fillWeekdays = (rowId: string, hours: number) => {
    const formatted = hours === 0 ? '' : `${Math.floor(hours)}:${((hours % 1) * 60).toString().padStart(2, '0')}`;
    setRows(prev => prev.map(r => {
      if (r.id === rowId) {
        const newCells = { ...r.cells };
        weekDays.forEach(d => {
          const day = d.getDay();
          if (day >= 1 && day <= 5) { // Mon-Fri
            const dateStr = toISODate(d);
            newCells[dateStr] = { ...newCells[dateStr], duration: formatted };
          }
        });
        return { ...r, cells: newCells };
      }
      return r;
    }));
  };

  const parseDurationStr = (val: string) => {
    if (!val) return 0;
    const parts = val.split(':');
    let h = 0, m = 0;
    if (parts.length === 2) { h = parseInt(parts[0]) || 0; m = parseInt(parts[1]) || 0; }
    else { h = parseInt(parts[0]) || 0; }
    return (h * 60) + m;
  };

  const handleSave = async () => {
    setIsSaving(true);

    const computeEndTime = (mins: number) => {
      const h = Math.floor(mins / 60);
      const m = mins % 60;
      return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:00`;
    };

    try {
      const promises = [];
      for (const row of rows) {
        if (!row.taskId) continue;
        for (const dateStr of Object.keys(row.cells)) {
          const cell = row.cells[dateStr];
          if (cell.duration !== cell.originalDuration) {
            const mins = parseDurationStr(cell.duration);
            if (cell.id) {
              if (mins > 0) {
                promises.push(updateEntry.mutateAsync({ id: cell.id, start_time: '00:00:00', end_time: computeEndTime(mins) }));
              } else {
                promises.push(deleteEntry.mutateAsync(cell.id));
              }
            } else {
              if (mins > 0) {
                promises.push(createEntry.mutateAsync({ task_id: row.taskId, date: dateStr, start_time: '00:00:00', end_time: computeEndTime(mins) }));
              }
            }
          }
        }
      }
      await Promise.all(promises);
      showToast('Saved successfully', 'success');
    } catch (err) {
      console.error("Save error:", err);
      showToast('Failed to save some entries', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const getDailyTotals = () => {
    const totals = weekDays.map(() => 0);
    rows.forEach(r => {
      weekDays.forEach((d, i) => { totals[i] += parseDurationStr(r.cells[toISODate(d)]?.duration || ''); });
    });
    return totals;
  };
  const dailyTotals = getDailyTotals();

  const getRowTotal = (row: RowState) => {
    let sum = 0;
    Object.values(row.cells).forEach(v => { sum += parseDurationStr(v.duration); });
    return sum;
  };

  const grandTotal = dailyTotals.reduce((a, b) => a + b, 0);
  const fmtMins = (m: number) => `${Math.floor(m / 60)}:${(m % 60).toString().padStart(2, '0')}`;
  const dayNames = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

  // Count draft entries for this week
  const draftEntries = entries.filter(e => e.status === 'draft');
  const submittedEntries = entries.filter(e => e.status === 'submitted');
  const approvedEntries = entries.filter(e => e.status === 'approved');
  const rejectedEntries = entries.filter(e => e.status === 'rejected');

  // State for preview modal
  const [showPreview, setShowPreview] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { user } = useAuth();
  const qc = useQueryClient();

  const handleSubmitForApproval = async () => {
    setIsSubmitting(true);
    try {
      const data = await submitEntries.mutateAsync({ startDate: weekStartStr, endDate: weekEndStr });
      showToast(`${data.submitted_count} entries submitted for approval!`, 'success');
      qc.invalidateQueries({ queryKey: ['entries'] });
      setShowPreview(false);
    } catch (err: any) {
      showToast(err?.message || 'Failed to submit', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Build per-project summary for preview
  const projectSummary = useMemo(() => {
    const map: Record<string, { name: string; color: string; tasks: Record<string, number>; total: number }> = {};
    rows.forEach(row => {
      if (!row.projectId || !row.taskId) return;
      const proj = projects.find(p => p.id === row.projectId);
      if (!proj) return;
      if (!map[proj.id]) map[proj.id] = { name: proj.name, color: proj.color || '#888', tasks: {}, total: 0 };
      const rowTotal = getRowTotal(row);
      // Find task name from entries or use taskId
      const taskEntry = entries.find(e => e.task_id === row.taskId);
      const taskName = taskEntry?.task_name || 'Task';
      map[proj.id].tasks[taskName] = (map[proj.id].tasks[taskName] || 0) + rowTotal;
      map[proj.id].total += rowTotal;
    });
    return Object.values(map);
  }, [rows, projects, entries]);

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <h1 className="text-h1">Weekly hours</h1>
        {/* Status indicator */}
        <div style={{ display: 'flex', gap: 8, fontSize: 12 }}>
          {draftEntries.length > 0 && (
            <span className="pill" style={{ background: 'rgba(136,136,132,0.12)', color: '#888' }}>
              {draftEntries.length} draft
            </span>
          )}
          {submittedEntries.length > 0 && (
            <span className="pill" style={{ background: 'rgba(234,88,12,0.12)', color: '#ea580c' }}>
              {submittedEntries.length} submitted
            </span>
          )}
          {approvedEntries.length > 0 && (
            <span className="pill" style={{ background: 'rgba(22,163,74,0.12)', color: '#16a34a' }}>
              {approvedEntries.length} approved
            </span>
          )}
          {rejectedEntries.length > 0 && (
            <span className="pill" style={{ background: 'rgba(220,38,38,0.12)', color: '#dc2626' }}>
              {rejectedEntries.length} rejected
            </span>
          )}
        </div>
      </div>

      <SmartEntryBar />

      {/* Rejected entries banner */}
      {rejectedEntries.length > 0 && (
        <div style={{
          padding: '10px 14px', marginBottom: 16, borderRadius: 8,
          background: 'rgba(220,38,38,0.07)', border: '1px solid rgba(220,38,38,0.2)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: 12, color: '#dc2626', marginBottom: 6 }}>
            ⚠️ {rejectedEntries.length} entry/entries rejected — Edit the hours below and resubmit
          </div>
          {rejectedEntries.map(e => (
            e.manager_comment && (
              <div key={e.id} style={{ fontSize: 11, color: '#f87171', display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                💬 {e.project_name} → {e.task_name}: {e.manager_comment}
              </div>
            )
          ))}
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <WeekNavigator weekStart={weekStart} onPrev={() => navigateWeek(-1)} onNext={() => navigateWeek(1)} />
        <div style={{ display: 'flex', gap: 6, fontSize: 11, color: 'var(--color-secondary)' }}>
          <span>💡 Type: <strong>8</strong>, <strong>8.5</strong>, <strong>1:30</strong>, <strong>30m</strong> — or ↑↓ arrows (±30 min)</span>
        </div>
      </div>

      <div className="card" style={{ padding: 0, overflowX: 'auto', background: 'var(--color-bg)' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13, minWidth: 1000 }}>
          <thead>
            <tr style={{ background: 'var(--color-card)', borderBottom: '1px solid var(--color-border)' }}>
              <th style={{ padding: '12px 16px', fontWeight: 500, color: 'var(--color-secondary)', width: 200 }}>PROJECT</th>
              <th style={{ padding: '12px 16px', fontWeight: 500, color: 'var(--color-secondary)', width: 200 }}>ACTIVITY</th>
              {weekDays.map(d => (
                <th key={d.toString()} style={{ padding: '12px 0', width: 80, textAlign: 'center', fontWeight: 500, color: 'var(--color-secondary)' }}>
                  {dayNames[d.getDay()]} {d.getDate()}
                </th>
              ))}
              <th style={{ padding: '12px 16px', fontWeight: 500, color: 'var(--color-secondary)', textAlign: 'center', width: 90 }}>DURATION</th>
              <th style={{ width: 40 }}></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                <td style={{ padding: '8px 16px' }}>
                  <select
                    className="input-field"
                    style={{ width: '100%', padding: '6px 10px', height: 32 }}
                    value={row.projectId}
                    onChange={(e) => {
                      const newRows = [...rows];
                      const idx = newRows.findIndex(r => r.id === row.id);
                      newRows[idx].projectId = e.target.value;
                      newRows[idx].taskId = '';
                      setRows(newRows);
                    }}
                  >
                    <option value="">Select project</option>
                    {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </td>
                <td style={{ padding: '8px 16px' }}>
                  <ActivitySelect
                    projectId={row.projectId}
                    value={row.taskId}
                    onChange={(e) => {
                      const newRows = [...rows];
                      const idx = newRows.findIndex(r => r.id === row.id);
                      newRows[idx].taskId = e.target.value;
                      setRows(newRows);
                    }}
                    disabled={!row.projectId}
                  />
                </td>
                {weekDays.map(d => {
                  const dateStr = toISODate(d);
                  const isFuture = dateStr > toISODate(new Date());
                  return (
                    <td key={dateStr} style={{ padding: '8px 4px' }}>
                      <HourCell
                        value={row.cells[dateStr]?.duration || ''}
                        disabled={isFuture}
                        onChange={(v) => handleUpdateDuration(row.id, dateStr, v)}
                      />
                    </td>
                  );
                })}
                <td style={{ padding: '8px 16px', textAlign: 'center', fontWeight: 600 }}>
                  {fmtMins(getRowTotal(row))}
                </td>
                <td style={{ padding: '4px' }}>
                  <button
                    onClick={() => fillWeekdays(row.id, 8)}
                    title="Fill Mon-Fri with 8h"
                    style={{
                      background: 'transparent', border: '1px solid var(--color-border)',
                      borderRadius: 4, padding: '4px 6px', cursor: 'pointer', color: 'var(--color-secondary)',
                      fontSize: 10, fontWeight: 600, whiteSpace: 'nowrap',
                    }}
                  >
                    8h×5
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr style={{ background: 'var(--color-card)', fontWeight: 600 }}>
              <td colSpan={2} style={{ padding: '16px' }}>Total</td>
              {dailyTotals.map((tot, idx) => (
                <td key={idx} style={{ padding: '16px 0', textAlign: 'center' }}>{fmtMins(tot)}</td>
              ))}
              <td style={{ padding: '16px', textAlign: 'center' }}>{fmtMins(grandTotal)}</td>
              <td></td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div style={{ display: 'flex', gap: 12, marginTop: 16, alignItems: 'center' }}>
        <button className="btn btn-primary" onClick={handleSave} style={{ padding: '6px 24px' }} disabled={isSaving}>
          {isSaving ? <Loader2 size={16} className="animate-spin" /> : 'Save'}
        </button>
        <button className="btn" style={{ background: '#16A34A', color: '#fff', border: 'none', padding: '6px 24px' }} onClick={handleAddRow}>+ Add</button>
        <button className="btn" onClick={async () => {
          await duplicateEntries.mutateAsync({ source: 'yesterday', targetDate: weekStartStr });
          showToast('Yesterday copied into this week', 'success');
        }}>Copy Yesterday</button>
        <button className="btn" onClick={async () => {
          await duplicateEntries.mutateAsync({ source: 'last_week', targetDate: weekStartStr });
          showToast('Last week copied into this week', 'success');
        }}>Copy Last Week</button>

        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button className="btn" style={{ fontSize: 12, gap: 4 }}>
              <Download size={12} /> PDF <ChevronDown size={12} />
            </button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content align="end" sideOffset={8} style={{
              background: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)',
              padding: 6,
              minWidth: 160,
              boxShadow: 'var(--shadow-dropdown)',
              zIndex: 100,
            }}>
              <DropdownMenu.Item
                style={{ padding: '8px 12px', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', borderRadius: 'var(--radius-sm)', outline: 'none' }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--color-background)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                onSelect={() => {
                  const tsRows = buildTimesheetRows(entries, weekStart);
                  printTimesheetPdf({ employeeName: user?.name || 'Employee', weekStartDate: weekStart, rows: tsRows }, 'print');
                }}
              >
                <Printer size={14} /> Print Timesheet
              </DropdownMenu.Item>
              <DropdownMenu.Item
                style={{ padding: '8px 12px', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', borderRadius: 'var(--radius-sm)', outline: 'none' }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--color-background)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                onSelect={() => {
                  const tsRows = buildTimesheetRows(entries, weekStart);
                  printTimesheetPdf({ employeeName: user?.name || 'Employee', weekStartDate: weekStart, rows: tsRows }, 'download');
                }}
              >
                <Download size={14} /> Download PDF
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
        <div style={{ marginLeft: 'auto' }}>
          <button
            className="btn"
            style={{
              background: draftEntries.length > 0 ? '#7c3aed' : '#555',
              color: '#fff', border: 'none', padding: '8px 20px',
              opacity: draftEntries.length > 0 ? 1 : 0.5,
              cursor: draftEntries.length > 0 ? 'pointer' : 'not-allowed',
            }}
            onClick={() => { if (draftEntries.length > 0) setShowPreview(true); }}
            disabled={draftEntries.length === 0}
          >
            <Send size={14} /> Submit for Approval
          </button>
          {submittedEntries.length > 0 && approvedEntries.length === 0 && (
            <button
              className="btn"
              style={{ marginLeft: 8 }}
              onClick={async () => {
                const result = await recallEntries.mutateAsync({ startDate: weekStartStr, endDate: weekEndStr });
                showToast(`${result.recalled_count} entries recalled`, 'success');
              }}
            >
              <X size={14} /> Recall Submission
            </button>
          )}
        </div>
      </div>

      {/* Preview & Submit Modal */}
      {showPreview && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 100,
        }} onClick={() => setShowPreview(false)}>
          <div style={{
            width: 900, maxHeight: '90vh', overflow: 'auto',
            background: '#fff', borderRadius: 12, color: '#222',
          }} onClick={e => e.stopPropagation()}>
            {/* Top bar */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 20px', background: '#f5f5f5', borderRadius: '12px 12px 0 0', borderBottom: '1px solid #ddd' }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: '#333' }}>Timesheet Preview — Submit for Approval</div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={() => {
                  const tsRows = buildTimesheetRows(entries, weekStart);
                  printTimesheetPdf({
                    employeeName: user?.name || 'Employee',
                    weekStartDate: weekStart,
                    rows: tsRows,
                    status: 'draft',
                    submittedDate: new Date().toLocaleDateString(),
                  });
                }} style={{ padding: '4px 14px', background: '#1e3a5f', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer', fontSize: 11, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Download size={12} /> Download PDF
                </button>
                <button onClick={() => setShowPreview(false)} style={{ padding: '4px 12px', background: '#ddd', color: '#444', border: 'none', borderRadius: 4, cursor: 'pointer', fontSize: 11 }}>Close</button>
              </div>
            </div>
            {/* Document */}
            <div style={{ padding: '24px 32px' }}>
              <TimesheetDocument
                employeeName={user?.name || 'Employee'}
                weekStartDate={weekStart}
                rows={buildTimesheetRows(entries, weekStart)}
                submittedDate={new Date().toLocaleDateString()}
              />
            </div>
            {/* Submission info */}
            <div style={{ padding: '12px 32px', background: '#f0f4f8', borderTop: '1px solid #e2e8f0' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#555' }}>
                <FileText size={14} />
                <span><strong>{draftEntries.length}</strong> draft entries will be submitted for manager approval.</span>
              </div>
              {submittedEntries.length > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#888', marginTop: 4 }}>
                  <CheckCircle size={12} color="#ea580c" />
                  <span>{submittedEntries.length} entries already submitted.</span>
                </div>
              )}
            </div>
            {/* Actions */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, padding: '16px 32px', borderTop: '1px solid #ddd' }}>
              <button onClick={() => setShowPreview(false)} style={{
                padding: '10px 20px', background: '#e5e7eb', color: '#333', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 500,
              }}>Cancel</button>
              <button onClick={handleSubmitForApproval} disabled={isSubmitting} style={{
                padding: '10px 24px', background: '#7c3aed', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 600,
                opacity: isSubmitting ? 0.7 : 1, display: 'flex', alignItems: 'center', gap: 8,
              }}>
                {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                {isSubmitting ? 'Submitting...' : 'Confirm & Submit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
