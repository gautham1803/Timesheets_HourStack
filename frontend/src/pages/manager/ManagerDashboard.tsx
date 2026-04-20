import React, { useRef, useEffect } from 'react';
import { Users, CheckCircle, FolderOpen, TrendingUp, Clock, FileText, Bell } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useManagerSummary, useManagerEntries, useManagerProjects, useRemindTimesheets } from '@/hooks/useManager';
import { showToast } from '@/components/ui/Toast';
import { formatHours } from '@/lib/utils';
import gsap from 'gsap';

export default function ManagerDashboard() {
  const navigate = useNavigate();
  const { data: summary, isLoading } = useManagerSummary();
  const kpiRef = useRef<HTMLDivElement>(null);
  const today = new Date();
  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - today.getDay() + (today.getDay() === 0 ? -6 : 1));
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);
  const startStr = weekStart.toISOString().split('T')[0];
  const endStr = weekEnd.toISOString().split('T')[0];

  const { data: allEntries = [] } = useManagerEntries(startStr, endStr);
  const { data: projects = [] } = useManagerProjects();
  const remindTimesheets = useRemindTimesheets();

  useEffect(() => {
    if (kpiRef.current && !isLoading) {
      gsap.fromTo(kpiRef.current.children,
        { y: 20, opacity: 0, scale: 0.95 },
        { y: 0, opacity: 1, scale: 1, duration: 0.35, stagger: 0.06, ease: 'power2.out' }
      );
    }
  }, [isLoading]);

  const handleRemind = async () => {
    try {
      const res = await remindTimesheets.mutateAsync();
      showToast(`Sent ${res.reminded_count} reminder(s) successfully!`, 'success');
    } catch {
      showToast('Failed to send reminders', 'error');
    }
  };

  if (isLoading) {
    return (
      <div style={{ padding: '48px 0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
        <div style={{
          width: 40, height: 40, borderRadius: 12,
          background: 'linear-gradient(135deg, var(--color-accent-secondary), var(--color-accent))',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          animation: 'float 2s ease-in-out infinite',
        }}>
          <Users size={20} color="#fff" />
        </div>
        <div className="text-caption">Loading dashboard...</div>
      </div>
    );
  }

  const totalHours = summary?.total_hours || 0;
  const teamHours = summary?.team_hours || [];
  const maxMemberHours = Math.max(...teamHours.map(t => t.hours), 1);

  const projectHoursMap: Record<string, { name: string; hours: number; color: string }> = {};
  allEntries.forEach((e: any) => {
    const pname = e.project_name || 'Unknown';
    if (!projectHoursMap[pname]) projectHoursMap[pname] = { name: pname, hours: 0, color: e.project_color || '#888' };
    projectHoursMap[pname].hours += e.duration_minutes / 60;
  });
  const projectBreakdown = Object.values(projectHoursMap).sort((a, b) => b.hours - a.hours);
  const totalProjectHours = projectBreakdown.reduce((s, p) => s + p.hours, 0) || 1;

  const recentEntries = [...allEntries].sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).slice(0, 6);

  const memberGradients = [
    'linear-gradient(135deg, #10b981, #059669)',
    'linear-gradient(135deg, #8b5cf6, #6d28d9)',
    'linear-gradient(135deg, #f59e0b, #d97706)',
    'linear-gradient(135deg, #ef4444, #dc2626)',
    'linear-gradient(135deg, #06b6d4, #0891b2)',
    'linear-gradient(135deg, #ec4899, #db2777)',
  ];

  const kpis = [
    { label: 'Team Hours', value: `${totalHours}h`, icon: Clock, color: 'var(--color-accent)', gradient: 'linear-gradient(135deg, rgba(16,185,129,0.1), rgba(16,185,129,0.03))' },
    { label: 'Pending Approvals', value: `${summary?.pending_approvals || 0}`, icon: CheckCircle, color: 'var(--color-warning)', gradient: 'linear-gradient(135deg, rgba(245,158,11,0.1), rgba(245,158,11,0.03))' },
    { label: 'Active Projects', value: `${summary?.active_projects || 0}`, icon: FolderOpen, color: 'var(--color-accent-secondary)', gradient: 'linear-gradient(135deg, rgba(139,92,246,0.1), rgba(139,92,246,0.03))' },
    { label: 'Utilization', value: `${summary?.utilization || 0}%`, icon: TrendingUp, color: 'var(--color-success)', gradient: 'linear-gradient(135deg, rgba(52,211,153,0.1), rgba(52,211,153,0.03))' },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="text-h1" style={{ marginBottom: 4 }}>Manager Dashboard</h1>
          <p className="text-caption" style={{ margin: 0 }}>Team performance overview for this week</p>
        </div>
      </div>

      {/* KPIs */}
      <div ref={kpiRef} style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
        {kpis.map(kpi => (
          <div key={kpi.label} className="kpi-card" style={{ background: kpi.gradient }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <span className="kpi-label">{kpi.label}</span>
              <div style={{
                width: 32, height: 32, borderRadius: 10,
                background: `color-mix(in srgb, ${kpi.color} 12%, transparent)`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <kpi.icon size={16} strokeWidth={2} style={{ color: kpi.color }} />
              </div>
            </div>
            <div className="kpi-value">{kpi.value}</div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 28, flexWrap: 'wrap' }}>
        <button className="btn btn-primary" onClick={() => navigate('/manager/approvals')} style={{ gap: 6 }}>
          <CheckCircle size={14} /> Review Pending
        </button>
        <button className="btn" onClick={() => navigate('/manager/projects')} style={{ gap: 6 }}>
          <FolderOpen size={14} /> Assign Project
        </button>
        <button className="btn" onClick={() => navigate('/manager/reports')} style={{ gap: 6 }}>
          <FileText size={14} /> Export Report
        </button>
        <button className="btn" onClick={handleRemind} disabled={remindTimesheets.isPending} style={{ marginLeft: 'auto', gap: 6 }}>
          <Bell size={14} /> {remindTimesheets.isPending ? 'Sending...' : 'Send Reminders'}
        </button>
      </div>

      {/* Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '3fr 2fr', gap: 16, marginBottom: 28 }}>
        {/* Bar Chart */}
        <div className="card">
          <h2 className="text-h2" style={{ marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Users size={18} style={{ color: 'var(--color-accent-secondary)' }} />
            Team Hours
          </h2>
          {teamHours.length === 0 ? (
            <div className="empty-state" style={{ padding: 24 }}>No hours logged this week</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {teamHours.map((member, i) => (
                <div key={member.user_id} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{
                    width: 28, height: 28, borderRadius: 8,
                    background: memberGradients[i % memberGradients.length],
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: '#fff', fontSize: 11, fontWeight: 700, flexShrink: 0,
                  }}>
                    {member.name?.charAt(0) || '?'}
                  </div>
                  <div style={{ width: 80, fontSize: 13, fontWeight: 500, flexShrink: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {member.name}
                  </div>
                  <div style={{ flex: 1, height: 28, background: 'color-mix(in srgb, var(--color-border) 40%, transparent)', borderRadius: 8, overflow: 'hidden' }}>
                    <div style={{
                      height: '100%', borderRadius: 8,
                      width: `${Math.max((member.hours / maxMemberHours) * 100, 3)}%`,
                      background: memberGradients[i % memberGradients.length],
                      display: 'flex', alignItems: 'center', paddingLeft: 10,
                      transition: 'width 0.5s cubic-bezier(0.4, 0, 0.2, 1)',
                      minWidth: 40,
                    }}>
                      <span style={{ fontSize: 11, fontWeight: 700, color: '#fff' }}>{member.hours}h</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Donut Chart */}
        <div className="card">
          <h2 className="text-h2" style={{ marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
            <FolderOpen size={18} style={{ color: 'var(--color-accent)' }} />
            Project Split
          </h2>
          {projectBreakdown.length === 0 ? (
            <div className="empty-state" style={{ padding: 24 }}>No project data</div>
          ) : (
            <>
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 20 }}>
                <svg width="140" height="140" viewBox="0 0 140 140">
                  {(() => {
                    let accAngle = 0;
                    return projectBreakdown.map((proj, i) => {
                      const pct = proj.hours / totalProjectHours;
                      const startAngle = accAngle * 360;
                      accAngle += pct;
                      const endAngle = accAngle * 360;
                      const startRad = ((startAngle - 90) * Math.PI) / 180;
                      const endRad = ((endAngle - 90) * Math.PI) / 180;
                      const r = 60; const cx = 70; const cy = 70;
                      const x1 = cx + r * Math.cos(startRad);
                      const y1 = cy + r * Math.sin(startRad);
                      const x2 = cx + r * Math.cos(endRad);
                      const y2 = cy + r * Math.sin(endRad);
                      const largeArc = pct > 0.5 ? 1 : 0;
                      const d = `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;
                      return <path key={i} d={d} fill={proj.color} opacity={0.85} style={{ transition: 'opacity 0.2s' }} />;
                    });
                  })()}
                  <circle cx="70" cy="70" r="35" fill="var(--color-surface)" />
                  <text x="70" y="68" textAnchor="middle" fontSize="16" fontWeight="700" fill="var(--color-primary)" fontFamily="var(--font-sans)">{Math.round(totalProjectHours)}</text>
                  <text x="70" y="82" textAnchor="middle" fontSize="9" fill="var(--color-secondary)">total hrs</text>
                </svg>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {projectBreakdown.map(proj => (
                  <div key={proj.name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 13 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ width: 10, height: 10, borderRadius: 3, background: proj.color, display: 'inline-block', boxShadow: `0 0 6px ${proj.color}30` }} />
                      <span style={{ fontWeight: 500 }}>{proj.name}</span>
                    </div>
                    <span className="text-mono" style={{ color: 'var(--color-secondary)', fontWeight: 600 }}>{proj.hours.toFixed(1)}h</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Activity Feed */}
      <div className="card">
        <h2 className="text-h2" style={{ marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Clock size={18} style={{ color: 'var(--color-accent)' }} />
          Recent Activity
        </h2>
        {recentEntries.length === 0 ? (
          <div className="empty-state" style={{ padding: 24 }}>No recent activity</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {recentEntries.map((e: any, i: number) => (
              <div key={e.id} style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '14px 0',
                borderBottom: i < recentEntries.length - 1 ? '1px solid var(--color-border)' : 'none',
              }}>
                <div style={{ fontSize: 13 }}>
                  <span style={{ fontWeight: 600 }}>{e.user_name || 'Unknown'}</span>
                  {' '}<span style={{ color: 'var(--color-secondary)' }}>logged {formatHours(e.duration_minutes / 60)} on</span>{' '}
                  <span style={{ fontWeight: 600, color: 'var(--color-accent)' }}>{e.project_name || 'Unknown'}</span>
                  {e.task_name && <span style={{ color: 'var(--color-secondary)' }}> → {e.task_name}</span>}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0, marginLeft: 16 }}>
                  <span className="pill" style={{
                    background: e.status === 'approved' ? 'color-mix(in srgb, var(--color-success) 10%, transparent)' : e.status === 'submitted' ? 'color-mix(in srgb, var(--color-warning) 10%, transparent)' : 'color-mix(in srgb, var(--color-secondary) 10%, transparent)',
                    color: e.status === 'approved' ? 'var(--color-success)' : e.status === 'submitted' ? 'var(--color-warning)' : 'var(--color-secondary)',
                  }}>
                    {e.status}
                  </span>
                  <span style={{ fontSize: 11, color: 'var(--color-secondary)' }}>{e.date}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
