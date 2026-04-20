import React, { useState, useRef, useEffect } from 'react';
import { Plus, Download, Edit2, Trash2, CheckCircle, AlertCircle, MessageSquare, Filter, Search, Printer, ChevronDown } from 'lucide-react';
import { useEntries, useDeleteEntry, type TimeEntry } from '@/hooks/useEntries';
import { toISODate, formatHours } from '@/lib/utils';
import { LogTimeModal } from '@/components/weekly/LogTimeModal';
import { SmartEntryBar } from '@/components/smart/SmartEntryBar';
import { showToast } from '@/components/ui/Toast';
import { useNavigate } from 'react-router-dom';
import { printTimesheetPdf, buildTimesheetRows } from '@/components/ui/TimesheetDocument';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import * as Select from '@radix-ui/react-select';
import { useAuth } from '@/providers/auth';
import { useProjects } from '@/hooks/useProjects';
import gsap from 'gsap';

const statusConfig: Record<string, { bg: string; color: string; label: string }> = {
  draft: { bg: 'color-mix(in srgb, var(--color-secondary) 10%, transparent)', color: 'var(--color-secondary)', label: 'Draft' },
  submitted: { bg: 'color-mix(in srgb, var(--color-warning) 10%, transparent)', color: 'var(--color-warning)', label: 'Submitted' },
  approved: { bg: 'color-mix(in srgb, var(--color-success) 10%, transparent)', color: 'var(--color-success)', label: 'Approved' },
  rejected: { bg: 'color-mix(in srgb, var(--color-danger) 10%, transparent)', color: 'var(--color-danger)', label: 'Rejected' },
};

function getWeekStartForDate(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  const day = d.getDay();
  const diff = day === 0 ? 6 : day - 1;
  d.setDate(d.getDate() - diff);
  return d.toISOString().split('T')[0];
}

export default function MyTimes() {
  const [showLogModal, setShowLogModal] = useState(false);
  const [editEntry, setEditEntry] = useState<TimeEntry | null>(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [projectId, setProjectId] = useState('');
  const navigate = useNavigate();
  const { user } = useAuth();
  const tableRef = useRef<HTMLDivElement>(null);

  const today = new Date();
  const startDay = new Date();
  startDay.setDate(today.getDate() - 30);

  const { data: entries = [], isLoading } = useEntries(toISODate(startDay), toISODate(today), { search, status: status || undefined, projectId: projectId || undefined });
  const deleteEntry = useDeleteEntry();
  const { data: projects = [] } = useProjects();

  useEffect(() => {
    if (tableRef.current && !isLoading && entries.length > 0) {
      gsap.fromTo(tableRef.current,
        { y: 10, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.3, ease: 'power2.out' }
      );
    }
  }, [isLoading, entries.length]);

  const handleExport = () => {
    const csv = 'Date,Start,End,Duration,Project,Task,Status,Note\n' + entries.map(e =>
      `${e.date},${e.start_time},${e.end_time},${e.duration_minutes},${e.project_name || ''},${e.task_name || ''},${e.status},${e.note || ''}`
    ).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'my-times.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  const handleEditRejected = (entry: TimeEntry) => {
    const weekStart = getWeekStartForDate(entry.date);
    navigate(`/week?week=${weekStart}`);
  };

  const handleDownloadPdf = (weekDate: string, action: 'print' | 'download' = 'print') => {
    const ws = new Date(weekDate + 'T00:00:00');
    const day = ws.getDay();
    const diff = day === 0 ? 6 : day - 1;
    ws.setDate(ws.getDate() - diff);
    const weekEnd = new Date(ws);
    weekEnd.setDate(weekEnd.getDate() + 6);
    const weekEntries = entries.filter(e => {
      const ed = new Date(e.date + 'T00:00:00');
      return ed >= ws && ed <= weekEnd;
    });
    printTimesheetPdf({
      employeeName: user?.name || 'Employee',
      weekStartDate: ws,
      rows: buildTimesheetRows(weekEntries, ws),
    }, action);
  };

  const formatDuration = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${h}:${m.toString().padStart(2, '0')}`;
  };

  const draftCount = entries.filter(e => e.status === 'draft').length;
  const submittedCount = entries.filter(e => e.status === 'submitted').length;
  const approvedCount = entries.filter(e => e.status === 'approved').length;
  const rejectedCount = entries.filter(e => e.status === 'rejected').length;
  const rejectedEntries = entries.filter(e => e.status === 'rejected');

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="text-h1" style={{ marginBottom: 4 }}>My Times</h1>
          <p className="text-caption" style={{ margin: 0 }}>Track and manage your time entries</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn" onClick={handleExport} style={{ gap: 6 }}>
            <Download size={14} strokeWidth={2} /> Export
          </button>
          <button className="btn btn-primary" onClick={() => setShowLogModal(true)} style={{ gap: 6 }}>
            <Plus size={14} strokeWidth={2.5} /> Create
          </button>
        </div>
      </div>

      <SmartEntryBar />

      {/* Filters */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: 280 }}>
          <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-secondary)' }} />
          <input className="input" style={{ paddingLeft: 34, height: 38 }} placeholder="Search entries..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select.Root value={projectId} onValueChange={setProjectId}>
          <Select.Trigger className="input" style={{ width: 180, height: 38, display: 'flex', justifyContent: 'space-between', alignItems: 'center', outline: 'none' }}>
            <Select.Value placeholder="All projects" />
            <Select.Icon><ChevronDown size={14} color="var(--color-secondary)" /></Select.Icon>
          </Select.Trigger>
          <Select.Portal>
            <Select.Content position="popper" sideOffset={4} style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: 4, zIndex: 100, boxShadow: 'var(--shadow-dropdown)', minWidth: 180 }}>
              <Select.Viewport>
                <Select.Item value="all" style={{ padding: '8px 12px', fontSize: 13, cursor: 'pointer', outline: 'none', borderRadius: 'var(--radius-sm)' }} onMouseEnter={e => e.currentTarget.style.background = 'var(--color-background)'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                  <Select.ItemText>All projects</Select.ItemText>
                </Select.Item>
                {projects.map((project) => (
                  <Select.Item key={project.id} value={project.id} style={{ padding: '8px 12px', fontSize: 13, cursor: 'pointer', outline: 'none', borderRadius: 'var(--radius-sm)' }} onMouseEnter={e => e.currentTarget.style.background = 'var(--color-background)'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                    <Select.ItemText>{project.name}</Select.ItemText>
                  </Select.Item>
                ))}
              </Select.Viewport>
            </Select.Content>
          </Select.Portal>
        </Select.Root>

        <Select.Root value={status} onValueChange={setStatus}>
          <Select.Trigger className="input" style={{ width: 160, height: 38, display: 'flex', justifyContent: 'space-between', alignItems: 'center', outline: 'none' }}>
            <Select.Value placeholder="All statuses" />
            <Select.Icon><ChevronDown size={14} color="var(--color-secondary)" /></Select.Icon>
          </Select.Trigger>
          <Select.Portal>
            <Select.Content position="popper" sideOffset={4} style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: 4, zIndex: 100, boxShadow: 'var(--shadow-dropdown)', minWidth: 160 }}>
              <Select.Viewport>
                <Select.Item value="all" style={{ padding: '8px 12px', fontSize: 13, cursor: 'pointer', outline: 'none', borderRadius: 'var(--radius-sm)' }} onMouseEnter={e => e.currentTarget.style.background = 'var(--color-background)'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}><Select.ItemText>All statuses</Select.ItemText></Select.Item>
                <Select.Item value="draft" style={{ padding: '8px 12px', fontSize: 13, cursor: 'pointer', outline: 'none', borderRadius: 'var(--radius-sm)' }} onMouseEnter={e => e.currentTarget.style.background = 'var(--color-background)'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}><Select.ItemText>Draft</Select.ItemText></Select.Item>
                <Select.Item value="submitted" style={{ padding: '8px 12px', fontSize: 13, cursor: 'pointer', outline: 'none', borderRadius: 'var(--radius-sm)' }} onMouseEnter={e => e.currentTarget.style.background = 'var(--color-background)'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}><Select.ItemText>Submitted</Select.ItemText></Select.Item>
                <Select.Item value="approved" style={{ padding: '8px 12px', fontSize: 13, cursor: 'pointer', outline: 'none', borderRadius: 'var(--radius-sm)' }} onMouseEnter={e => e.currentTarget.style.background = 'var(--color-background)'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}><Select.ItemText>Approved</Select.ItemText></Select.Item>
                <Select.Item value="rejected" style={{ padding: '8px 12px', fontSize: 13, cursor: 'pointer', outline: 'none', borderRadius: 'var(--radius-sm)' }} onMouseEnter={e => e.currentTarget.style.background = 'var(--color-background)'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}><Select.ItemText>Rejected</Select.ItemText></Select.Item>
              </Select.Viewport>
            </Select.Content>
          </Select.Portal>
        </Select.Root>
      </div>

      {/* Rejected Entries Banner */}
      {rejectedEntries.length > 0 && (
        <div style={{
          padding: '14px 18px', marginBottom: 16, borderRadius: 'var(--radius-md)',
          background: 'color-mix(in srgb, var(--color-danger) 6%, transparent)',
          border: '1px solid color-mix(in srgb, var(--color-danger) 15%, transparent)',
          display: 'flex', flexDirection: 'column', gap: 8,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, fontSize: 13, color: 'var(--color-danger)' }}>
            <AlertCircle size={16} />
            {rejectedEntries.length} timesheet{rejectedEntries.length > 1 ? 's' : ''} rejected — Click to edit and resubmit
          </div>
          {rejectedEntries.map(e => (
            <div key={e.id} style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '8px 14px', background: 'color-mix(in srgb, var(--color-danger) 4%, transparent)', borderRadius: 8,
            }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 500 }}>
                  {e.date} · {e.project_name} → {e.task_name} · {formatDuration(e.duration_minutes)}
                </div>
                {e.manager_comment && (
                  <div style={{ fontSize: 11, color: 'var(--color-danger)', marginTop: 2, display: 'flex', alignItems: 'center', gap: 4 }}>
                    <MessageSquare size={10} /> {e.manager_comment}
                  </div>
                )}
              </div>
              <button
                className="btn"
                style={{ height: 28, padding: '0 12px', fontSize: 11, background: 'var(--color-warning)', color: '#fff', border: 'none', gap: 4 }}
                onClick={() => handleEditRejected(e)}
              >
                <Edit2 size={10} /> Edit & Resubmit
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Summary pills */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        {[
          { key: 'draft', count: draftCount },
          { key: 'submitted', count: submittedCount },
          { key: 'approved', count: approvedCount },
          ...(rejectedCount > 0 ? [{ key: 'rejected', count: rejectedCount }] : []),
        ].map(({ key, count }) => (
          <span key={key} className="pill" style={{ background: statusConfig[key].bg, color: statusConfig[key].color }}>
            {statusConfig[key].label}: {count}
          </span>
        ))}
      </div>

      <div ref={tableRef} className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {isLoading ? (
          <div style={{ padding: 48, textAlign: 'center', color: 'var(--color-secondary)' }}>Loading entries...</div>
        ) : entries.length === 0 ? (
          <div className="empty-state">
            <div style={{ fontSize: 32, marginBottom: 8 }}>📋</div>
            <div style={{ fontWeight: 600, fontSize: 15, color: 'var(--color-primary)', marginBottom: 4 }}>No entries found</div>
            <div>Click "Create" or use the Smart Entry bar to log your first time entry.</div>
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Begin</th>
                <th>End</th>
                <th>Duration</th>
                <th>Project</th>
                <th>Activity</th>
                <th>Status</th>
                <th style={{ width: 150 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {entries.map(entry => (
                <tr key={entry.id} style={{
                  background: entry.status === 'rejected' ? 'color-mix(in srgb, var(--color-danger) 3%, transparent)' : 'transparent',
                }}>
                  <td style={{ fontWeight: 500 }}>{new Date(entry.date).toLocaleDateString()}</td>
                  <td className="text-mono" style={{ fontSize: 13 }}>{entry.start_time?.substring(0, 5)}</td>
                  <td className="text-mono" style={{ fontSize: 13 }}>{entry.end_time?.substring(0, 5)}</td>
                  <td className="text-mono" style={{ fontWeight: 600, color: 'var(--color-accent)' }}>{formatDuration(entry.duration_minutes)}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {entry.project_color && <div style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: entry.project_color, boxShadow: `0 0 6px ${entry.project_color}40` }} />}
                      <span style={{ fontWeight: 500 }}>{entry.project_name || '-'}</span>
                    </div>
                  </td>
                  <td style={{ color: 'var(--color-secondary)' }}>{entry.task_name || '-'}</td>
                  <td>
                    <span className="pill" style={{
                      background: (statusConfig[entry.status] || statusConfig.draft).bg,
                      color: (statusConfig[entry.status] || statusConfig.draft).color,
                    }}>
                      {entry.status}
                    </span>
                    {entry.manager_comment && entry.status === 'rejected' && (
                      <div style={{ fontSize: 10, color: 'var(--color-danger)', marginTop: 3, display: 'flex', alignItems: 'center', gap: 3 }}>
                        <MessageSquare size={9} /> {entry.manager_comment.substring(0, 40)}{entry.manager_comment.length > 40 ? '...' : ''}
                      </div>
                    )}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                      {entry.status === 'draft' && (
                        <>
                          <button style={{ padding: 6, border: 'none', background: 'transparent', cursor: 'pointer', borderRadius: 6, transition: 'all 0.15s' }} title="Edit" onClick={() => setEditEntry(entry)}
                            onMouseEnter={e => e.currentTarget.style.background = 'color-mix(in srgb, var(--color-accent) 10%, transparent)'}
                            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                          >
                            <Edit2 size={13} color="var(--color-secondary)" />
                          </button>
                          <button style={{ padding: 6, border: 'none', background: 'transparent', cursor: 'pointer', borderRadius: 6, transition: 'all 0.15s' }} title="Delete"
                            onClick={() => { if (confirm('Delete?')) deleteEntry.mutate(entry.id); }}
                            onMouseEnter={e => e.currentTarget.style.background = 'color-mix(in srgb, var(--color-danger) 10%, transparent)'}
                            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                          >
                            <Trash2 size={13} color="var(--color-danger)" />
                          </button>
                        </>
                      )}
                      {entry.status === 'rejected' && (
                        <button className="btn" style={{ height: 26, padding: '0 10px', fontSize: 10, background: 'var(--color-warning)', color: '#fff', border: 'none', gap: 3 }} onClick={() => handleEditRejected(entry)}>
                          <Edit2 size={10} /> Resubmit
                        </button>
                      )}
                      {entry.status === 'approved' && (
                        <CheckCircle size={13} color="var(--color-success)" />
                      )}
                      {entry.status === 'submitted' && (
                        <span className="pill" style={{ background: statusConfig.submitted.bg, color: statusConfig.submitted.color, fontSize: 10 }}>Pending</span>
                      )}
                      <DropdownMenu.Root>
                        <DropdownMenu.Trigger asChild>
                          <button style={{ padding: 6, border: 'none', background: 'transparent', cursor: 'pointer', borderRadius: 6, transition: 'all 0.15s', outline: 'none' }} title="Export PDF"
                            onMouseEnter={e => e.currentTarget.style.background = 'color-mix(in srgb, var(--color-accent) 8%, transparent)'}
                            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                          >
                            <Download size={12} color="var(--color-secondary)" />
                          </button>
                        </DropdownMenu.Trigger>
                        <DropdownMenu.Portal>
                          <DropdownMenu.Content align="end" sideOffset={8} style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: 6, minWidth: 160, boxShadow: 'var(--shadow-dropdown)', zIndex: 100 }}>
                            <DropdownMenu.Item
                              style={{ padding: '8px 12px', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', borderRadius: 'var(--radius-sm)', outline: 'none' }}
                              onMouseEnter={e => e.currentTarget.style.background = 'var(--color-background)'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                              onSelect={() => handleDownloadPdf(entry.date, 'print')}
                            >
                              <Printer size={14} /> Print Timesheet
                            </DropdownMenu.Item>
                            <DropdownMenu.Item
                              style={{ padding: '8px 12px', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', borderRadius: 'var(--radius-sm)', outline: 'none' }}
                              onMouseEnter={e => e.currentTarget.style.background = 'var(--color-background)'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                              onSelect={() => handleDownloadPdf(entry.date, 'download')}
                            >
                              <Download size={14} /> Download PDF
                            </DropdownMenu.Item>
                          </DropdownMenu.Content>
                        </DropdownMenu.Portal>
                      </DropdownMenu.Root>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {(showLogModal || editEntry) && (
        <LogTimeModal
          editEntry={editEntry || undefined}
          onClose={() => { setShowLogModal(false); setEditEntry(null); }}
          defaultDate={toISODate(new Date())}
        />
      )}
    </div>
  );
}
