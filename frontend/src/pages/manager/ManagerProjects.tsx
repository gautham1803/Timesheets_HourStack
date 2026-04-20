import React, { useState } from 'react';
import { Plus, Edit3, Archive, ChevronDown, ChevronRight, X, Users, Trash2 } from 'lucide-react';
import { showToast } from '@/components/ui/Toast';
import { PROJECT_COLORS } from '@/lib/utils';
import { useManagerProjects, useManagerUsers, useAssignProject, useDeleteManagerProject, useUpdateManagerProject, type ManagerProject, type ManagerUser } from '@/hooks/useManager';

export default function ManagerProjects() {
  const { data: projects = [], isLoading } = useManagerProjects();
  const { data: users = [] } = useManagerUsers();
  const assignProject = useAssignProject();
  const updateProject = useUpdateManagerProject();
  const deleteProject = useDeleteManagerProject();

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);

  // Form state
  const [formName, setFormName] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formColor, setFormColor] = useState(PROJECT_COLORS[0]);
  const [formUserId, setFormUserId] = useState('');
  const [formTasks, setFormTasks] = useState('');
  const [formClient, setFormClient] = useState('');
  const [formBudget, setFormBudget] = useState('40');
  const [formDeadline, setFormDeadline] = useState('');
  const [formStatus, setFormStatus] = useState('active');

  const employees = users.filter((u: ManagerUser) => u.role === 'employee');

  const handleCreate = async () => {
    if (!formName.trim() || !formUserId) return;
    try {
      await assignProject.mutateAsync({
        project_name: formName.trim(),
        description: formDesc.trim(),
        color: formColor,
        user_id: formUserId,
        tasks: formTasks.split(',').map(t => t.trim()).filter(Boolean),
        client: formClient.trim(),
        budget_hours: Number(formBudget),
        deadline: formDeadline || undefined,
        status: formStatus,
      });
      showToast('Project created & assigned', 'success');
      setShowModal(false);
      setFormName(''); setFormDesc(''); setFormTasks(''); setFormClient(''); setFormBudget('40'); setFormDeadline('');
    } catch {
      showToast('Failed to create project', 'error');
    }
  };

  if (isLoading) return <div className="text-caption" style={{ padding: 48, textAlign: 'center' }}>Loading...</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="text-h1" style={{ marginBottom: 4 }}>Project Management</h1>
          <p className="text-caption" style={{ margin: 0 }}>Create, assign, and manage team projects</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)} style={{ gap: 6 }}>
          <Plus size={14} strokeWidth={2.5} /> New Project
        </button>
      </div>

      {projects.length === 0 ? (
        <div className="card empty-state">
          <div style={{ fontSize: 16, fontWeight: 500 }}>No projects yet</div>
          <div className="text-caption">Create and assign projects to your team.</div>
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <table>
            <thead>
              <tr>
                <th style={{ paddingLeft: 16 }}>Project</th>
                <th>Assigned To</th>
                <th>Tasks</th>
                <th>Hours Logged</th>
                <th>Status</th>
                <th>Budget</th>
                <th style={{ width: 80 }}>Details</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((proj: ManagerProject) => (
                <React.Fragment key={proj.id}>
                  <tr>
                    <td style={{ paddingLeft: 16 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span style={{ width: 14, height: 14, borderRadius: 3, background: proj.color || '#888', display: 'inline-block', flexShrink: 0 }} />
                        <span style={{ fontWeight: 500 }}>{proj.name}</span>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <div style={{ width: 24, height: 24, borderRadius: 6, background: 'linear-gradient(135deg, var(--color-accent-secondary), #6d28d9)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 9, fontWeight: 700 }}>
                          {(proj.user_name || 'U').split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)}
                        </div>
                        <span style={{ fontSize: 13 }}>{proj.user_name}</span>
                      </div>
                    </td>
                    <td className="text-mono" style={{ fontSize: 13 }}>{proj.task_count}</td>
                    <td className="text-mono" style={{ fontSize: 13, fontWeight: 600 }}>{proj.total_hours}h</td>
                    <td>
                      <span className="pill" style={{
                        background: proj.is_archived ? 'color-mix(in srgb, var(--color-secondary) 10%, transparent)' : 'color-mix(in srgb, var(--color-success) 10%, transparent)',
                        color: proj.is_archived ? 'var(--color-secondary)' : 'var(--color-success)',
                      }}>
                        {proj.is_archived ? 'Archived' : (proj.status || 'Active')}
                      </span>
                    </td>
                    <td className="text-mono" style={{ fontSize: 12 }}>
                      {proj.budget_hours ? `${proj.total_hours}/${proj.budget_hours}h` : `${proj.total_hours}h`}
                    </td>
                    <td>
                      <button onClick={() => setExpandedId(expandedId === proj.id ? null : proj.id)} style={{ background: 'transparent', border: 'none', color: 'var(--color-secondary)', cursor: 'pointer', padding: 4 }}>
                        {expandedId === proj.id ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      </button>
                    </td>
                  </tr>
                  {expandedId === proj.id && (
                    <tr>
                      <td colSpan={7} style={{ padding: 0 }}>
                        <div style={{ background: 'color-mix(in srgb, var(--color-bg) 50%, transparent)', padding: '16px 24px 16px 48px' }}>
                          <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 1, color: 'var(--color-secondary)', marginBottom: 10 }}>
                            Tasks in this project
                          </div>
                          {proj.tasks.length === 0 ? (
                            <div style={{ fontSize: 12, color: 'var(--color-secondary)' }}>No tasks</div>
                          ) : (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                              {proj.tasks.map(t => (
                                <span key={t.id} className="pill" style={{ background: 'color-mix(in srgb, var(--color-accent) 10%, transparent)', color: 'var(--color-accent)' }}>
                                  {t.name}
                                </span>
                              ))}
                            </div>
                          )}
                          {proj.description && (
                            <div style={{ marginTop: 10, fontSize: 12, color: 'var(--color-secondary)' }}>{proj.description}</div>
                          )}
                          <div style={{ marginTop: 12, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                            <button className="btn" onClick={() => updateProject.mutate({ id: proj.id, status: proj.status === 'completed' ? 'active' : 'completed' })}>
                              <Edit3 size={12} /> Mark {proj.status === 'completed' ? 'Active' : 'Completed'}
                            </button>
                            <button className="btn" onClick={() => updateProject.mutate({ id: proj.id, is_archived: !proj.is_archived, status: !proj.is_archived ? 'archived' : 'active' })}>
                              <Archive size={12} /> {proj.is_archived ? 'Restore' : 'Archive'}
                            </button>
                            <button className="btn btn-danger" onClick={() => deleteProject.mutate(proj.id)}>
                              <Trash2 size={12} /> Delete
                            </button>
                          </div>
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

      {/* Create Modal */}
      {showModal && (
        <div className="overlay" onClick={() => setShowModal(false)} style={{ zIndex: 100 }}>
          <div className="card slideDown" style={{ width: 560, padding: 0, maxHeight: '90vh', overflow: 'auto' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px', borderBottom: '1px solid var(--color-border)' }}>
              <h2 style={{ fontSize: 16, fontWeight: 600, margin: 0 }}>New Project</h2>
              <button onClick={() => setShowModal(false)} style={{ background: 'transparent', border: 'none', color: 'var(--color-secondary)', cursor: 'pointer', padding: 4, borderRadius: 6 }}><X size={18} /></button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: '20px 24px' }}>
              <div>
                <label>Name</label>
                <input className="input" value={formName} onChange={e => setFormName(e.target.value)} placeholder="Project name" />
              </div>
              <div>
                <label>Description</label>
                <input className="input" value={formDesc} onChange={e => setFormDesc(e.target.value)} placeholder="Optional description" />
              </div>
              <div>
                <label>Client</label>
                <input className="input" value={formClient} onChange={e => setFormClient(e.target.value)} placeholder="Client name" />
              </div>
              <div>
                <label>Color</label>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {PROJECT_COLORS.map(c => (
                    <button key={c} type="button" onClick={() => setFormColor(c)} style={{ width: 28, height: 28, borderRadius: 8, background: c, border: formColor === c ? '2px solid var(--color-accent)' : '2px solid transparent', cursor: 'pointer', padding: 0, transition: 'transform 0.15s', boxShadow: formColor === c ? `0 0 8px ${c}50` : 'none' }} />
                  ))}
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label>Budget Hours</label>
                  <input className="input" value={formBudget} onChange={e => setFormBudget(e.target.value)} />
                </div>
                <div>
                  <label>Deadline</label>
                  <input className="input" type="date" value={formDeadline} onChange={e => setFormDeadline(e.target.value)} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label>Status</label>
                  <select className="input" style={{ height: 40 }} value={formStatus} onChange={e => setFormStatus(e.target.value)}>
                    <option value="active">Active</option>
                    <option value="on_hold">On Hold</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
                <div>
                  <label>Assign To</label>
                  <select className="input" style={{ height: 40 }} value={formUserId} onChange={e => setFormUserId(e.target.value)}>
                    <option value="">Select employee</option>
                    {employees.map((u: ManagerUser) => <option key={u.id} value={u.id}>{u.display_name}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label>Tasks (comma-separated)</label>
                <input className="input" value={formTasks} onChange={e => setFormTasks(e.target.value)} placeholder="e.g. Development, Testing, Design" />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, padding: '16px 24px', borderTop: '1px solid var(--color-border)' }}>
              <button className="btn" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={assignProject.isPending}>
                {assignProject.isPending ? 'Creating...' : 'Create & Assign'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
