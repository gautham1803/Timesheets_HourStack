import React, { useState, useMemo } from 'react';
import { Check, X, ChevronDown, ChevronRight, Search, FileText, Download, Eye, Printer } from 'lucide-react';
import { showToast } from '@/components/ui/Toast';
import { useApprovalHistory, useManagerEntries, useManagerProjects, useManagerUsers, useUpdateEntryStatus, useBulkUpdateStatus, type ManagerEntry, type ManagerUser } from '@/hooks/useManager';
import { formatHours } from '@/lib/utils';
import { TimesheetDocument, printTimesheetPdf, buildTimesheetRows } from '@/components/ui/TimesheetDocument';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';

type FilterStatus = 'all' | 'submitted' | 'approved' | 'rejected';

const statusColors: Record<string, { bg: string; color: string }> = {
  draft: { bg: 'color-mix(in srgb, var(--color-secondary) 10%, transparent)', color: 'var(--color-secondary)' },
  submitted: { bg: 'color-mix(in srgb, var(--color-warning) 10%, transparent)', color: 'var(--color-warning)' },
  approved: { bg: 'color-mix(in srgb, var(--color-success) 10%, transparent)', color: 'var(--color-success)' },
  rejected: { bg: 'color-mix(in srgb, var(--color-danger) 10%, transparent)', color: 'var(--color-danger)' },
};

function getWeekStartForDate(dateStr: string): Date {
  const d = new Date(dateStr + 'T00:00:00');
  const day = d.getDay();
  const diff = day === 0 ? 6 : day - 1;
  d.setDate(d.getDate() - diff);
  return d;
}

export default function TimesheetApprovals() {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [projectId, setProjectId] = useState('');

  // Action modal state (preview before approve/reject)
  const [actionModal, setActionModal] = useState<{ entries: ManagerEntry[]; action: 'approved' | 'rejected' } | null>(null);
  const [actionComment, setActionComment] = useState('');

  // Full timesheet preview modal
  const [previewEmployee, setPreviewEmployee] = useState<{ user: ManagerUser; entries: ManagerEntry[] } | null>(null);

  const today = new Date();
  const sixtyDaysAgo = new Date(today);
  sixtyDaysAgo.setDate(today.getDate() - 60);
  const startStr = sixtyDaysAgo.toISOString().split('T')[0];
  const endStr = today.toISOString().split('T')[0];

  const { data: entries = [], isLoading } = useManagerEntries(startStr, endStr, undefined, undefined, projectId || undefined, searchQuery || undefined);
  const { data: users = [] } = useManagerUsers();
  const { data: projects = [] } = useManagerProjects();
  const { data: history = [] } = useApprovalHistory(startStr, endStr);
  const updateStatus = useUpdateEntryStatus();
  const bulkUpdate = useBulkUpdateStatus();

  const employees = users.filter((u: ManagerUser) => u.role === 'employee');

  const filtered = entries.filter((e: ManagerEntry) => filterStatus === 'all' || e.status === filterStatus);

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelectedIds(next);
  };

  const selectAll = () => {
    const submittedIds = filtered.filter(e => e.status === 'submitted').map(e => e.id);
    if (submittedIds.every(id => selectedIds.has(id)) && submittedIds.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(submittedIds));
    }
  };

  // Open preview modal with full timesheet before approve/reject
  const openAction = (actionEntries: ManagerEntry[], action: 'approved' | 'rejected') => {
    if (actionEntries.length === 0) return;
    setActionComment('');
    setActionModal({ entries: actionEntries, action });
  };

  const handleConfirmAction = async () => {
    if (!actionModal) return;
    const { entries: actionEntries, action } = actionModal;
    if (action === 'rejected' && !actionComment.trim()) return;
    try {
      if (actionEntries.length === 1) {
        await updateStatus.mutateAsync({ entryId: actionEntries[0].id, status: action, comment: actionComment });
      } else {
        await bulkUpdate.mutateAsync({ entry_ids: actionEntries.map(e => e.id), status: action, comment: actionComment });
      }
      setSelectedIds(new Set());
      setActionModal(null);
      showToast(`${actionEntries.length} entry/entries ${action}`, 'success');
    } catch {
      showToast('Failed to update', 'error');
    }
  };

  // Open full timesheet preview for an employee
  const openEmployeePreview = (userId: string) => {
    const user = users.find((u: ManagerUser) => u.id === userId);
    const empEntries = entries.filter((e: ManagerEntry) => e.user_id === userId);
    if (user && empEntries.length > 0) {
      setPreviewEmployee({ user, entries: empEntries });
    }
  };

  // For the action modal: build the timesheet rows
  const actionWeekStart = actionModal?.entries[0] ? getWeekStartForDate(actionModal.entries[0].date) : new Date();
  const actionRows = actionModal ? buildTimesheetRows(actionModal.entries, actionWeekStart) : [];
  const actionEmployeeName = actionModal?.entries[0]?.user_name || 'Employee';
  const isReject = actionModal?.action === 'rejected';

  // For preview modal
  const previewWeekStart = previewEmployee?.entries[0] ? getWeekStartForDate(previewEmployee.entries[0].date) : new Date();
  const previewRows = previewEmployee ? buildTimesheetRows(previewEmployee.entries, previewWeekStart) : [];

  if (isLoading) return <div className="text-caption" style={{ padding: 48, textAlign: 'center' }}>Loading...</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="text-h1" style={{ marginBottom: 4 }}>Timesheet Approvals</h1>
          <p className="text-caption" style={{ margin: 0 }}>Review and manage employee submissions</p>
        </div>
        {selectedIds.size > 0 && (
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn" style={{ background: '#16a34a', color: '#fff', borderColor: '#16a34a' }} onClick={() => openAction(filtered.filter(e => selectedIds.has(e.id)), 'approved')}>
              <Check size={14} /> Approve ({selectedIds.size})
            </button>
            <button className="btn btn-danger" onClick={() => openAction(filtered.filter(e => selectedIds.has(e.id)), 'rejected')}>
              <X size={14} /> Reject ({selectedIds.size})
            </button>
          </div>
        )}
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 20, alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, maxWidth: 280 }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-secondary)' }} />
          <input className="input" style={{ paddingLeft: 32 }} placeholder="Search by employee..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
        </div>
        <select className="input" style={{ maxWidth: 220 }} value={projectId} onChange={(e) => setProjectId(e.target.value)}>
          <option value="">All projects</option>
          {projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
        </select>
        <div style={{ display: 'flex', gap: 4 }}>
          {(['all', 'submitted', 'approved', 'rejected'] as const).map(s => (
            <button key={s} className="btn" style={{
              background: filterStatus === s ? 'var(--color-accent)' : 'transparent',
              color: filterStatus === s ? '#fff' : 'var(--color-primary)',
              borderColor: filterStatus === s ? 'var(--color-accent)' : 'var(--color-border)',
              textTransform: 'capitalize',
            }} onClick={() => setFilterStatus(s)}>{s}</button>
          ))}
        </div>
        {/* Removed employee preview buttons as requested */}
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="card empty-state">
          <div style={{ fontSize: 16, fontWeight: 500 }}>No entries found</div>
          <div className="text-caption">Employees haven't submitted any timesheets yet.</div>
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <table>
            <thead>
              <tr>
                <th style={{ width: 40, paddingLeft: 16 }}>
                  <input type="checkbox" onChange={selectAll} checked={filtered.filter(e => e.status === 'submitted').length > 0 && filtered.filter(e => e.status === 'submitted').every(e => selectedIds.has(e.id))} style={{ accentColor: 'var(--color-accent)' }} />
                </th>
                <th>Employee</th>
                <th>Date</th>
                <th>Project / Task</th>
                <th>Hours</th>
                <th>Note</th>
                <th>Status</th>
                <th style={{ width: 200 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((entry: ManagerEntry) => (
                <React.Fragment key={entry.id}>
                  <tr>
                    <td style={{ paddingLeft: 16 }}>
                      {entry.status === 'submitted' && (
                        <input type="checkbox" checked={selectedIds.has(entry.id)} onChange={() => toggleSelect(entry.id)} style={{ accentColor: 'var(--color-accent)' }} />
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ width: 28, height: 28, borderRadius: 8, background: 'linear-gradient(135deg, var(--color-accent-secondary), #6d28d9)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 10, fontWeight: 700, flexShrink: 0, boxShadow: '0 2px 6px rgba(139,92,246,0.25)' }}>
                          {(entry.user_name || 'U').split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)}
                        </div>
                        <span style={{ fontWeight: 500, fontSize: 13 }}>{entry.user_name}</span>
                      </div>
                    </td>
                    <td style={{ fontSize: 13 }}>{entry.date}</td>
                    <td style={{ fontSize: 13 }}>
                      <span style={{ fontWeight: 500 }}>{entry.project_name}</span>
                      {entry.task_name && <span style={{ color: 'var(--color-secondary)' }}> → {entry.task_name}</span>}
                    </td>
                    <td className="text-mono" style={{ fontSize: 13, fontWeight: 600 }}>{formatHours(entry.duration_minutes / 60)}</td>
                    <td style={{ fontSize: 12, color: 'var(--color-secondary)', maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{entry.note || '—'}</td>
                    <td>
                      <span className="pill" style={{ background: (statusColors[entry.status] || statusColors.draft).bg, color: (statusColors[entry.status] || statusColors.draft).color }}>{entry.status}</span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                        {entry.status === 'submitted' && (
                          <>
                            <button className="btn" style={{ height: 26, padding: '0 8px', fontSize: 11, background: '#16a34a', color: '#fff', borderColor: '#16a34a' }} onClick={() => openAction([entry], 'approved')}>
                              <Check size={12} /> Approve
                            </button>
                            <button className="btn btn-danger" style={{ height: 26, padding: '0 8px', fontSize: 11 }} onClick={() => openAction([entry], 'rejected')}>
                              <X size={12} /> Reject
                            </button>
                          </>
                        )}
                        {/* Download PDF for any entry */}
                        {/* Download PDF Dropdown */}
                        <DropdownMenu.Root>
                          <DropdownMenu.Trigger asChild>
                            <button className="btn-ghost" style={{ border: 'none', padding: 4, background: 'transparent', color: 'var(--color-secondary)', cursor: 'pointer', outline: 'none' }} title="Export PDF">
                              <Download size={13} />
                            </button>
                          </DropdownMenu.Trigger>
                          <DropdownMenu.Portal>
                            <DropdownMenu.Content align="end" sideOffset={8} style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: 6, minWidth: 160, boxShadow: 'var(--shadow-dropdown)', zIndex: 100 }}>
                              <DropdownMenu.Item
                                style={{ padding: '8px 12px', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', borderRadius: 'var(--radius-sm)', outline: 'none' }}
                                onMouseEnter={e => e.currentTarget.style.background = 'var(--color-background)'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                                onSelect={() => {
                                  const empEntries = entries.filter((e: ManagerEntry) => e.user_id === entry.user_id);
                                  const ws = getWeekStartForDate(entry.date);
                                  printTimesheetPdf({ employeeName: entry.user_name || 'Employee', weekStartDate: ws, rows: buildTimesheetRows(empEntries, ws), status: entry.status }, 'print');
                                }}
                              >
                                <Printer size={14} /> Print
                              </DropdownMenu.Item>
                              <DropdownMenu.Item
                                style={{ padding: '8px 12px', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', borderRadius: 'var(--radius-sm)', outline: 'none' }}
                                onMouseEnter={e => e.currentTarget.style.background = 'var(--color-background)'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                                onSelect={() => {
                                  const empEntries = entries.filter((e: ManagerEntry) => e.user_id === entry.user_id);
                                  const ws = getWeekStartForDate(entry.date);
                                  printTimesheetPdf({ employeeName: entry.user_name || 'Employee', weekStartDate: ws, rows: buildTimesheetRows(empEntries, ws), status: entry.status }, 'download');
                                }}
                              >
                                <Download size={14} /> Download PDF
                              </DropdownMenu.Item>
                            </DropdownMenu.Content>
                          </DropdownMenu.Portal>
                        </DropdownMenu.Root>
                        <button className="btn-ghost" style={{ border: 'none', padding: 4, background: 'transparent', color: 'var(--color-secondary)', cursor: 'pointer' }} onClick={() => setExpandedId(expandedId === entry.id ? null : entry.id)}>
                          {expandedId === entry.id ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                        </button>
                      </div>
                    </td>
                  </tr>
                  {expandedId === entry.id && (
                    <tr>
                      <td colSpan={8} style={{ padding: 0 }}>
                        <div style={{ background: 'color-mix(in srgb, var(--color-bg) 50%, transparent)', padding: '16px 24px 16px 64px' }}>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, fontSize: 13 }}>
                            <div><span style={{ color: 'var(--color-secondary)' }}>Time:</span> {entry.start_time?.slice(0,5)} – {entry.end_time?.slice(0,5)}</div>
                            <div><span style={{ color: 'var(--color-secondary)' }}>Duration:</span> {formatHours(entry.duration_minutes / 60)}</div>
                            <div><span style={{ color: 'var(--color-secondary)' }}>Status:</span> {entry.status}</div>
                          </div>
                          {entry.note && <div style={{ marginTop: 8, fontSize: 13, color: 'var(--color-secondary)' }}><strong>Note:</strong> {entry.note}</div>}
                          {entry.manager_comment && (
                            <div style={{ marginTop: 8, padding: '8px 12px', background: 'rgba(220,38,38,0.08)', borderRadius: 6, fontSize: 12, color: '#f87171' }}>
                              <strong>Manager Comment:</strong> {entry.manager_comment}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Action Modal — Full preview before Approve/Reject */}
      {actionModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }} onClick={() => setActionModal(null)}>
          <div style={{ width: 920, maxHeight: '90vh', overflow: 'auto', background: '#fff', borderRadius: 12, color: '#222' }} onClick={e => e.stopPropagation()}>
            {/* Top bar */}
            <div style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 20px',
              background: isReject ? '#fef2f2' : '#f0fdf4', borderRadius: '12px 12px 0 0', borderBottom: '1px solid #ddd',
            }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: isReject ? '#dc2626' : '#16a34a' }}>
                {isReject ? '❌ Review & Reject Timesheet' : '✅ Review & Approve Timesheet'}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <DropdownMenu.Root>
                  <DropdownMenu.Trigger asChild>
                    <button style={{ padding: '4px 14px', background: '#1e3a5f', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer', fontSize: 11, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6, outline: 'none' }}>
                      <Download size={12} /> Export <ChevronDown size={12} />
                    </button>
                  </DropdownMenu.Trigger>
                  <DropdownMenu.Portal>
                    <DropdownMenu.Content align="end" sideOffset={4} style={{ background: '#fff', border: '1px solid #ddd', borderRadius: 6, padding: 4, minWidth: 140, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', zIndex: 110 }}>
                      <DropdownMenu.Item style={{ padding: '6px 10px', fontSize: 12, display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', borderRadius: 4, outline: 'none', color: '#222' }}
                        onMouseEnter={e => e.currentTarget.style.background = '#f5f5f5'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                        onSelect={() => printTimesheetPdf({ employeeName: actionEmployeeName, weekStartDate: actionWeekStart, rows: actionRows, status: 'submitted' }, 'print')}>
                        <Printer size={12} /> Print PDF
                      </DropdownMenu.Item>
                      <DropdownMenu.Item style={{ padding: '6px 10px', fontSize: 12, display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', borderRadius: 4, outline: 'none', color: '#222' }}
                        onMouseEnter={e => e.currentTarget.style.background = '#f5f5f5'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                        onSelect={() => printTimesheetPdf({ employeeName: actionEmployeeName, weekStartDate: actionWeekStart, rows: actionRows, status: 'submitted' }, 'download')}>
                        <Download size={12} /> Download PDF
                      </DropdownMenu.Item>
                    </DropdownMenu.Content>
                  </DropdownMenu.Portal>
                </DropdownMenu.Root>
                <button onClick={() => setActionModal(null)} style={{ padding: '4px 12px', background: '#ddd', color: '#444', border: 'none', borderRadius: 4, cursor: 'pointer', fontSize: 11 }}>Close</button>
              </div>
            </div>
            {/* Full timesheet document */}
            <div style={{ padding: '24px 32px' }}>
              <TimesheetDocument
                employeeName={actionEmployeeName}
                weekStartDate={actionWeekStart}
                rows={actionRows}
                status="submitted"
              />
            </div>
            {/* Comment */}
            <div style={{ padding: '16px 32px', borderTop: '1px solid #e5e7eb' }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, marginBottom: 6, color: '#555' }}>
                {isReject ? 'Rejection Reason (required)' : 'Comment (optional)'}
                {isReject && <span style={{ color: '#dc2626' }}> *</span>}
              </label>
              <textarea
                value={actionComment}
                onChange={e => setActionComment(e.target.value)}
                placeholder={isReject ? 'Please explain why this timesheet is being rejected...' : 'Add a comment for the employee...'}
                style={{ width: '100%', minHeight: 70, padding: 10, borderRadius: 6, border: '1px solid #d1d5db', fontSize: 13, resize: 'vertical', boxSizing: 'border-box' }}
              />
              {isReject && !actionComment.trim() && (
                <div style={{ fontSize: 11, color: '#dc2626', marginTop: 4 }}>A reason is required when rejecting</div>
              )}
            </div>
            {/* Actions */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, padding: '16px 32px', borderTop: '1px solid #ddd' }}>
              <button onClick={() => setActionModal(null)} style={{ padding: '10px 20px', background: '#e5e7eb', color: '#333', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 500 }}>Cancel</button>
              <button
                onClick={handleConfirmAction}
                disabled={isReject && !actionComment.trim()}
                style={{
                  padding: '10px 24px', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 600,
                  display: 'flex', alignItems: 'center', gap: 8,
                  background: isReject ? '#dc2626' : '#16a34a', color: '#fff',
                  opacity: (isReject && !actionComment.trim()) ? 0.5 : 1,
                }}
              >
                {isReject ? <><X size={14} /> Confirm Rejection</> : <><Check size={14} /> Confirm Approval</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Employee Timesheet Preview Modal */}
      {previewEmployee && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }} onClick={() => setPreviewEmployee(null)}>
          <div style={{ width: 920, maxHeight: '90vh', overflow: 'auto', background: '#fff', borderRadius: 12, color: '#222' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 20px', background: '#f5f5f5', borderBottom: '1px solid #ddd', borderRadius: '12px 12px 0 0' }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: '#333' }}>{previewEmployee.user.display_name} — Timesheet Review</div>
              <div style={{ display: 'flex', gap: 8 }}>
                <DropdownMenu.Root>
                  <DropdownMenu.Trigger asChild>
                    <button style={{ padding: '4px 14px', background: '#1e3a5f', color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer', fontSize: 11, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6, outline: 'none' }}>
                      <Download size={12} /> Export <ChevronDown size={12} />
                    </button>
                  </DropdownMenu.Trigger>
                  <DropdownMenu.Portal>
                    <DropdownMenu.Content align="end" sideOffset={4} style={{ background: '#fff', border: '1px solid #ddd', borderRadius: 6, padding: 4, minWidth: 140, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', zIndex: 110 }}>
                      <DropdownMenu.Item style={{ padding: '6px 10px', fontSize: 12, display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', borderRadius: 4, outline: 'none', color: '#222' }}
                        onMouseEnter={e => e.currentTarget.style.background = '#f5f5f5'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                        onSelect={() => printTimesheetPdf({ employeeName: previewEmployee.user.display_name, weekStartDate: previewWeekStart, rows: previewRows }, 'print')}>
                        <Printer size={12} /> Print PDF
                      </DropdownMenu.Item>
                      <DropdownMenu.Item style={{ padding: '6px 10px', fontSize: 12, display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', borderRadius: 4, outline: 'none', color: '#222' }}
                        onMouseEnter={e => e.currentTarget.style.background = '#f5f5f5'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                        onSelect={() => printTimesheetPdf({ employeeName: previewEmployee.user.display_name, weekStartDate: previewWeekStart, rows: previewRows }, 'download')}>
                        <Download size={12} /> Download PDF
                      </DropdownMenu.Item>
                    </DropdownMenu.Content>
                  </DropdownMenu.Portal>
                </DropdownMenu.Root>
                <button onClick={() => setPreviewEmployee(null)} style={{ padding: '4px 12px', background: '#ddd', color: '#444', border: 'none', borderRadius: 4, cursor: 'pointer', fontSize: 11 }}>Close</button>
              </div>
            </div>
            <div style={{ padding: '24px 32px' }}>
              <TimesheetDocument
                employeeName={previewEmployee.user.display_name}
                weekStartDate={previewWeekStart}
                rows={previewRows}
              />
            </div>
          </div>
        </div>
      )}

      <div className="card" style={{ marginTop: 24 }}>
        <h2 className="text-h2" style={{ marginBottom: 16 }}>Approval History</h2>
        {history.length === 0 ? (
          <div className="text-caption">No approval history in this range.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {history.slice(0, 8).map((item) => (
              <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 12 }}>
                <span>{item.employee_name} · {item.action} · {item.entry_date}</span>
                <span style={{ color: 'var(--color-secondary)' }}>{item.comment || 'No comment'}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
