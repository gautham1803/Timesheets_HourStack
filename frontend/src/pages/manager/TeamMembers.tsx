import React, { useState, useMemo } from 'react';
import { Search, ChevronDown, ChevronRight } from 'lucide-react';
import { useManagerUsers, useManagerEntries, useManagerProjects, useAssignProject, useUpdateManagerUser, type ManagerUser, type ManagerProject } from '@/hooks/useManager';
import { formatHours, PROJECT_COLORS } from '@/lib/utils';
import { showToast } from '@/components/ui/Toast';

export default function TeamMembers() {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAssign, setShowAssign] = useState<string | null>(null);

  const { data: users = [], isLoading } = useManagerUsers();
  const { data: projects = [] } = useManagerProjects();
  const assignProject = useAssignProject();
  const updateMember = useUpdateManagerUser();

  const today = new Date();
  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - today.getDay() + (today.getDay() === 0 ? -6 : 1));
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);
  const startStr = weekStart.toISOString().split('T')[0];
  const endStr = weekEnd.toISOString().split('T')[0];

  const { data: weekEntries = [] } = useManagerEntries(startStr, endStr);

  const employees = users.filter((u: ManagerUser) => u.role === 'employee');


  // Per-user stats
  const userStats = useMemo(() => {
    const map: Record<string, { hours: number; projects: string[] }> = {};
    weekEntries.forEach((e: any) => {
      if (!map[e.user_id]) map[e.user_id] = { hours: 0, projects: [] };
      map[e.user_id].hours += e.duration_minutes / 60;
      if (e.project_name && !map[e.user_id].projects.includes(e.project_name)) {
        map[e.user_id].projects.push(e.project_name);
      }
    });
    return map;
  }, [weekEntries]);

  // Per-user assigned projects from the manager projects list
  const userProjects = useMemo(() => {
    const map: Record<string, ManagerProject[]> = {};
    projects.forEach((p: ManagerProject) => {
      if (!map[p.user_id]) map[p.user_id] = [];
      map[p.user_id].push(p);
    });
    return map;
  }, [projects]);

  const filtered = employees.filter((u: ManagerUser) =>
    u.display_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleAssign = async (userId: string, projectName: string, tasks: string[]) => {
    try {
      await assignProject.mutateAsync({
        project_name: projectName,
        color: '#3b82f6',
        user_id: userId,
        tasks,
      });
      showToast(`${projectName} assigned successfully`, 'success');
      setShowAssign(null);
    } catch {
      showToast('Failed to assign project', 'error');
    }
  };

  if (isLoading) return <div className="text-caption" style={{ padding: 48, textAlign: 'center' }}>Loading...</div>;

  const memberGradients = [
    'linear-gradient(135deg, #10b981, #059669)',
    'linear-gradient(135deg, #8b5cf6, #6d28d9)',
    'linear-gradient(135deg, #f59e0b, #d97706)',
    'linear-gradient(135deg, #ef4444, #dc2626)',
    'linear-gradient(135deg, #06b6d4, #0891b2)',
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="text-h1" style={{ marginBottom: 4 }}>Team Members</h1>
          <p className="text-caption" style={{ margin: 0 }}>Manage your team and project assignments</p>
        </div>
      </div>

      <div style={{ position: 'relative', maxWidth: 300, marginBottom: 20 }}>
        <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-secondary)' }} />
        <input className="input" style={{ paddingLeft: 32 }} placeholder="Search team..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: 16 }}>
        {filtered.map((member: ManagerUser, idx: number) => {
          const stats = userStats[member.id] || { hours: 0, projects: [] };
          const assigned = userProjects[member.id] || [];
          const target = member.expected_weekly_hours || 40;
          const utilPct = Math.min(Math.round((stats.hours / target) * 100), 100);
          const overLimit = stats.hours > target;
          const initials = member.display_name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);

          return (
            <div key={member.id} className="card" style={{ padding: 20 }}>
              {/* Header */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                <div style={{
                  width: 44, height: 44, borderRadius: 12,
                  background: memberGradients[idx % memberGradients.length],
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: '#fff', fontSize: 14, fontWeight: 700,
                  boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                }}>
                  {initials}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 15 }}>{member.display_name}</div>
                  <div style={{ fontSize: 12, color: 'var(--color-secondary)' }}>{member.role} · {member.is_active ? 'Active' : 'Inactive'}</div>
                </div>
              </div>

              {/* Hours / Utilization */}
              <div style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
                  <span style={{ color: 'var(--color-secondary)' }}>
                    This week: <span className="text-mono" style={{ fontWeight: 600, color: 'var(--color-primary)' }}>{stats.hours.toFixed(1)}h</span> / {target}h
                  </span>
                  <span style={{ fontWeight: 600, color: overLimit ? 'var(--color-warning)' : 'var(--color-success)' }}>{utilPct}%</span>
                </div>
                <div style={{ height: 6, background: 'color-mix(in srgb, var(--color-border) 50%, transparent)', borderRadius: 3, overflow: 'hidden' }}>
                  <div style={{ height: '100%', borderRadius: 3, width: `${utilPct}%`, background: overLimit ? 'var(--color-warning)' : 'var(--color-success)', transition: 'width 500ms cubic-bezier(0.4, 0, 0.2, 1)' }} />
                </div>
              </div>

              {/* Assigned Projects */}
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 11, color: 'var(--color-secondary)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>Assigned Projects ({assigned.length})</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  {assigned.length === 0 ? (
                    <span style={{ fontSize: 12, color: 'var(--color-secondary)' }}>None assigned</span>
                  ) : assigned.map((p: ManagerProject) => (
                    <span key={p.id} className="pill" style={{ background: `${p.color}20`, color: p.color, fontSize: 11 }}>
                      {p.name} ({p.task_count} tasks)
                    </span>
                  ))}
                </div>
              </div>

              {/* Assign Project Button */}
              <div style={{ display: 'grid', gap: 8 }}>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    className="input"
                    type="number"
                    defaultValue={member.expected_weekly_hours || 40}
                    onBlur={(e) => updateMember.mutate({ id: member.id, expected_weekly_hours: Number(e.target.value) })}
                    style={{ flex: 1 }}
                  />
                  <button className="btn" onClick={() => updateMember.mutate({ id: member.id, is_active: !member.is_active })}>
                    {member.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                </div>
                <button className="btn" style={{ width: '100%', justifyContent: 'center', fontSize: 12 }} onClick={() => setShowAssign(showAssign === member.id ? null : member.id)}>
                  {showAssign === member.id ? 'Cancel' : 'Assign New Project'}
                </button>
              </div>

              {showAssign === member.id && (
                <AssignProjectPanel
                  userId={member.id}
                  existingProjects={assigned.map(p => p.name)}
                  onAssign={handleAssign}
                  isPending={assignProject.isPending}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function AssignProjectPanel({ userId, existingProjects, onAssign, isPending }: {
  userId: string; existingProjects: string[]; onAssign: (userId: string, name: string, tasks: string[]) => void; isPending: boolean;
}) {
  const [name, setName] = useState('');
  const [tasksStr, setTasksStr] = useState('');

  const presets = [
    { name: 'Webilent Application', tasks: ['Frontend Development', 'Backend API', 'UI/UX Design', 'Testing & QA', 'Bug Fixing'] },
    { name: 'Navasoft Website', tasks: ['Homepage Design', 'Content Management', 'SEO Optimization', 'Responsive Layout', 'Deployment'] },
  ];

  return (
    <div style={{ marginTop: 12, padding: 12, background: 'color-mix(in srgb, var(--color-border) 20%, transparent)', borderRadius: 6 }}>
      <div style={{ fontSize: 11, color: 'var(--color-secondary)', textTransform: 'uppercase', marginBottom: 8 }}>Quick Assign Preset</div>
      <div style={{ display: 'flex', gap: 6, marginBottom: 12, flexWrap: 'wrap' }}>
        {presets.filter(p => !existingProjects.includes(p.name)).map(p => (
          <button key={p.name} className="btn" style={{ fontSize: 11, height: 28 }} onClick={() => onAssign(userId, p.name, p.tasks)} disabled={isPending}>
            {p.name}
          </button>
        ))}
        {presets.every(p => existingProjects.includes(p.name)) && (
          <span style={{ fontSize: 12, color: 'var(--color-secondary)' }}>All presets already assigned</span>
        )}
      </div>

      <div style={{ fontSize: 11, color: 'var(--color-secondary)', textTransform: 'uppercase', marginBottom: 8 }}>Or Custom</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <input className="input" style={{ height: 28, fontSize: 12 }} placeholder="Project name" value={name} onChange={e => setName(e.target.value)} />
        <input className="input" style={{ height: 28, fontSize: 12 }} placeholder="Tasks (comma-separated)" value={tasksStr} onChange={e => setTasksStr(e.target.value)} />
        <button className="btn btn-primary" style={{ height: 28, fontSize: 12 }}
          disabled={!name.trim() || isPending}
          onClick={() => onAssign(userId, name.trim(), tasksStr.split(',').map(t => t.trim()).filter(Boolean))}
        >
          Assign
        </button>
      </div>
    </div>
  );
}
