import React, { useMemo, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Download, Home, Plane, Stethoscope, X } from 'lucide-react';

import { showToast } from '@/components/ui/Toast';
import { useCreateLeaveRequest, useDeleteLeaveRequest, useLeaveBalance, useLeaveRequests, type LeaveRequest } from '@/hooks/useLeave';

type LeaveType = LeaveRequest['leave_type'] | null;

type IconType = React.ComponentType<{ size?: number; strokeWidth?: number; color?: string; fill?: string }>;

const CARD_META: Record<Exclude<LeaveType, null>, { title: string; icon: IconType; color: string }> = {
  vacation: { title: 'Vacation', icon: Plane, color: '#16a34a' },
  sick: { title: 'Sick Leave', icon: Stethoscope, color: '#dc2626' },
  public_holiday: { title: 'Public Holiday', icon: Calendar, color: '#ea580c' },
  wfh: { title: 'Work From Home', icon: Home, color: '#2563eb' },
};

function LeaveModal({ type, year, onClose }: { type: LeaveType; year: number; onClose: () => void }) {
  const createLeave = useCreateLeaveRequest();
  const today = new Date().toISOString().split('T')[0];
  const [form, setForm] = useState({
    start_date: today,
    end_date: today,
    duration_days: 1,
    comment: '',
  });

  React.useEffect(() => {
    if (form.start_date && form.end_date) {
      const start = new Date(form.start_date);
      const end = new Date(form.end_date);
      const diffTime = Math.abs(end.getTime() - start.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
      if (diffDays > 0) {
        setForm(prev => ({ ...prev, duration_days: diffDays }));
      }
    }
  }, [form.start_date, form.end_date]);

  if (!type) return null;

  const submit = async () => {
    try {
      await createLeave.mutateAsync({ leave_type: type, ...form });
      showToast('Leave request submitted', 'success');
      onClose();
    } catch (error: unknown) {
      const detail =
        typeof error === 'object' && error && 'detail' in error
          ? (error as { detail?: string }).detail
          : undefined;
      showToast(detail || 'Failed to submit leave request', 'error');
    }
  };

  return (
    <div className="overlay" onClick={onClose} style={{ zIndex: 100 }}>
      <div className="card slideDown" style={{ width: 540, padding: 0 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 24px', borderBottom: '1px solid var(--color-border)' }}>
          <h2 style={{ fontSize: 16, fontWeight: 600 }}>Request {CARD_META[type].title}</h2>
          <button className="btn-ghost" onClick={onClose} style={{ padding: 4, border: 'none' }}>
            <X size={16} />
          </button>
        </div>
        <div style={{ padding: 24, display: 'grid', gap: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label>Start Date</label>
              <input className="input" type="date" value={form.start_date} onChange={(e) => setForm((prev) => ({ ...prev, start_date: e.target.value }))} />
            </div>
            <div>
              <label>End Date</label>
              <input className="input" type="date" value={form.end_date} onChange={(e) => setForm((prev) => ({ ...prev, end_date: e.target.value }))} />
            </div>
          </div>
          <div>
            <label>Duration (days)</label>
            <input className="input" type="number" min={0.5} step={0.5} value={form.duration_days} onChange={(e) => setForm((prev) => ({ ...prev, duration_days: Number(e.target.value) }))} />
          </div>
          <div>
            <label>Comment</label>
            <textarea className="input" rows={4} value={form.comment} onChange={(e) => setForm((prev) => ({ ...prev, comment: e.target.value }))} />
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, padding: '16px 24px', borderTop: '1px solid var(--color-border)' }}>
          <button className="btn" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={submit} disabled={createLeave.isPending}>Submit</button>
        </div>
      </div>
    </div>
  );
}

export default function Absence() {
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [modalType, setModalType] = useState<LeaveType>(null);
  const { data: leaveResponse = [] } = useLeaveRequests(selectedYear);
  const { data: balance } = useLeaveBalance(selectedYear);
  const deleteLeave = useDeleteLeaveRequest();

  const calendarRows = useMemo(() => {
    return [...leaveResponse].sort((a, b) => new Date(b.start_date).getTime() - new Date(a.start_date).getTime());
  }, [leaveResponse]);

  const exportCsv = () => {
    const csv = ['Type,Status,Start,End,Days,Comment,Manager Comment']
      .concat(
        calendarRows.map((leave) =>
          [leave.leave_type, leave.status, leave.start_date, leave.end_date, leave.duration_days, leave.comment || '', leave.manager_comment || ''].join(',')
        )
      )
      .join('\\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `leave-${selectedYear}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return 'var(--color-success)';
      case 'rejected': return 'var(--color-danger)';
      default: return 'var(--color-warning)';
    }
  };

  return (
    <div>
      {/* 1. Page Header */}
      <div className="page-header" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 28 }}>
        <div>
          <h1 className="text-display" style={{ marginBottom: 4 }}>Time Off</h1>
          <p className="text-caption" style={{ margin: 0, fontSize: 14 }}>Manage your leave balances and upcoming time off</p>
        </div>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', background: 'var(--color-surface)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border)' }}>
            <button onClick={() => setSelectedYear((year) => year - 1)} className="btn-ghost" style={{ border: 'none', padding: '6px 12px', borderRight: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm) 0 0 var(--radius-sm)' }}>
              <ChevronLeft size={16} />
            </button>
            <div style={{ padding: '6px 16px', fontWeight: 600, fontSize: 14 }}>
              {selectedYear}
            </div>
            <button onClick={() => setSelectedYear((year) => year + 1)} className="btn-ghost" style={{ border: 'none', padding: '6px 12px', borderLeft: '1px solid var(--color-border)', borderRadius: '0 var(--radius-sm) var(--radius-sm) 0' }}>
              <ChevronRight size={16} />
            </button>
          </div>
          <button className="btn" onClick={exportCsv}><Download size={16} strokeWidth={2} /> Export CSV</button>
        </div>
      </div>

      {/* 2. Time Off Balance Cards (KPIs) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 32 }}>
        {Object.entries(CARD_META).filter(([key]) => key !== 'public_holiday').map(([key, meta]) => {
          const item = balance?.balances?.[key];
          const allowance = item?.allowance || 0;
          const used = item?.used || 0;
          const remaining = item?.remaining || 0;
          const percentUsed = allowance > 0 ? (used / allowance) * 100 : 0;

          return (
            <div key={key} className="card card-interactive" onClick={() => setModalType(key as LeaveType)} style={{ padding: 24, display: 'flex', flexDirection: 'column', background: `color-mix(in srgb, ${meta.color} 2%, var(--color-surface))` }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ padding: 10, background: `color-mix(in srgb, ${meta.color} 15%, transparent)`, borderRadius: 12, boxShadow: `0 0 15px color-mix(in srgb, ${meta.color} 20%, transparent)` }}>
                    <meta.icon size={22} color={meta.color} />
                  </div>
                  <h2 style={{ fontSize: 16, fontWeight: 600, margin: 0 }}>{meta.title}</h2>
                </div>
                <div style={{ fontSize: 24, fontWeight: 700, color: meta.color }}>
                  {remaining}<span style={{ fontSize: 14, color: 'var(--color-secondary)', fontWeight: 500, marginLeft: 4 }}>left</span>
                </div>
              </div>
              
              <div style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 8, color: 'var(--color-secondary)', fontWeight: 500 }}>
                  <span>{used} Used</span>
                  <span>{allowance} Allowance</span>
                </div>
                {/* Progress Bar */}
                <div style={{ height: 6, background: 'color-mix(in srgb, var(--color-primary) 5%, transparent)', borderRadius: 3, overflow: 'hidden' }}>
                  <div style={{ width: `${Math.min(percentUsed, 100)}%`, height: '100%', background: meta.color, borderRadius: 3, transition: 'width 1s cubic-bezier(0.4, 0, 0.2, 1)' }} />
                </div>
              </div>
              
              <button className="btn btn-ghost" style={{ width: '100%', justifyContent: 'center', color: meta.color, background: `color-mix(in srgb, ${meta.color} 8%, transparent)`, border: 'none' }} onClick={(e) => { e.stopPropagation(); setModalType(key as LeaveType); }}>
                Request Time Off
              </button>
            </div>
          );
        })}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 24 }}>
        {/* 3. My Leave Requests Data Table */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--color-border)', display: 'flex', alignItems: 'center', gap: 10 }}>
            <Calendar size={18} style={{ color: 'var(--color-secondary)' }} />
            <span style={{ fontWeight: 600, fontSize: 15 }}>My Requests</span>
          </div>
          {calendarRows.length === 0 ? (
            <div style={{ padding: 48, color: 'var(--color-secondary)', textAlign: 'center' }}>No leave requests found for {selectedYear}.</div>
          ) : (
            <div className="table-wrapper">
              <table style={{ margin: 0 }}>
                <thead>
                  <tr>
                    <th style={{ paddingLeft: 24 }}>Type</th>
                    <th>Date Range</th>
                    <th>Days</th>
                    <th>Status</th>
                    <th style={{ paddingRight: 24 }}></th>
                  </tr>
                </thead>
                <tbody>
                  {calendarRows.map((leave) => {
                    const statusColor = getStatusColor(leave.status);
                    return (
                      <tr key={leave.id}>
                        <td style={{ paddingLeft: 24, fontWeight: 500 }}>{CARD_META[leave.leave_type].title}</td>
                        <td className="text-body-sm" style={{ color: 'var(--color-secondary)' }}>{leave.start_date} <span style={{opacity:0.5}}>→</span> {leave.end_date}</td>
                        <td style={{ fontWeight: 600 }}>{leave.duration_days}</td>
                        <td>
                          <span className="pill" style={{ background: `color-mix(in srgb, ${statusColor} 10%, transparent)`, color: statusColor, border: `1px solid color-mix(in srgb, ${statusColor} 20%, transparent)` }}>
                            {leave.status}
                          </span>
                        </td>
                        <td style={{ paddingRight: 24, textAlign: 'right' }}>
                          {leave.status === 'pending' && (
                            <button className="btn btn-ghost" onClick={async () => { await deleteLeave.mutateAsync(leave.id); showToast('Request deleted', 'success'); }} style={{ padding: '4px 8px', height: 28, color: 'var(--color-danger)' }}>
                              <X size={14} /> Cancel
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* 4. Leave Timeline */}
        <div className="card">
          <h2 className="text-h2" style={{ marginBottom: 20, display: 'flex', alignItems: 'center', gap: 10 }}>
            Timeline History
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0, position: 'relative' }}>
            {calendarRows.length === 0 && <div style={{ color: 'var(--color-secondary)', textAlign: 'center', padding: 20 }}>No timeline history.</div>}
            
            {calendarRows.map((leave, index) => {
              const meta = CARD_META[leave.leave_type];
              const isLast = index === calendarRows.length - 1;
              return (
                <div key={leave.id} style={{ display: 'flex', gap: 16, position: 'relative', paddingBottom: 20 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <div style={{ width: 32, height: 32, borderRadius: 16, background: `color-mix(in srgb, ${meta.color} 15%, transparent)`, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2 }}>
                      <meta.icon size={14} color={meta.color} strokeWidth={2.5} />
                    </div>
                    {!isLast && <div style={{ width: 2, flex: 1, background: 'var(--color-border)', marginTop: 8, marginBottom: -12 }} />}
                  </div>
                  <div style={{ flex: 1, paddingTop: 4 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{meta.title}</div>
                      <div style={{ fontSize: 11, fontWeight: 600, color: getStatusColor(leave.status), textTransform: 'uppercase' }}>{leave.status}</div>
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--color-secondary)' }}>{leave.start_date} <span style={{opacity:0.5}}>to</span> {leave.end_date} · {leave.duration_days} days</div>
                    {leave.manager_comment && (
                      <div style={{ marginTop: 8, padding: 10, background: 'color-mix(in srgb, var(--color-surface) 60%, var(--color-background))', borderRadius: 8, fontSize: 12, border: '1px solid var(--color-border)' }}>
                        <span style={{ fontWeight: 600, color: 'var(--color-primary)' }}>Manager note:</span> {leave.manager_comment}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <LeaveModal type={modalType} year={selectedYear} onClose={() => setModalType(null)} />
    </div>
  );
}
