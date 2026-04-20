import React, { useState } from 'react';
import { Plus, Archive, Edit3, ChevronDown, ChevronRight, Check, X, Trash2, Edit2 } from 'lucide-react';
import { useProjects, useArchiveProject, useCreateProject, useUpdateProject, useTasks, useCreateTask, useUpdateTask, useDeleteTask, type Project } from '@/hooks/useProjects';
import { formatHours, PROJECT_COLORS } from '@/lib/utils';
import { showToast } from '@/components/ui/Toast';

export default function Projects() {
  const [showArchived, setShowArchived] = useState(false);
  const [showNewForm, setShowNewForm] = useState(false);
  const [editProjectObj, setEditProjectObj] = useState<Project | null>(null);
  const [expandedProject, setExpandedProject] = useState<string | null>(null);

  const { data: projects = [], isLoading } = useProjects(showArchived);
  const archiveProject = useArchiveProject();

  const handleArchive = async (id: string) => {
    try {
      await archiveProject.mutateAsync(id);
      showToast('Project archived', 'success');
    } catch {
      showToast('Failed to archive project', 'error');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <h1 className="text-h1">Projects</h1>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--color-secondary)', cursor: 'pointer', textTransform: 'none', letterSpacing: 'normal', marginBottom: 0 }}>
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
              style={{ accentColor: 'var(--color-accent)' }}
            />
            Show archived
          </label>
          <button className="btn btn-primary" onClick={() => setShowNewForm(true)}>
            <Plus size={16} strokeWidth={1.5} />
            New Project
          </button>
        </div>
      </div>

      {showNewForm && (
        <ProjectForm
          onClose={() => setShowNewForm(false)}
        />
      )}
      
      {editProjectObj && (
        <ProjectForm
          editData={editProjectObj}
          onClose={() => setEditProjectObj(null)}
        />
      )}

      {isLoading ? (
        <div className="text-caption" style={{ textAlign: 'center', padding: 48 }}>Loading projects...</div>
      ) : projects.length === 0 ? (
        <div className="card empty-state">
          <div style={{ fontSize: 16, fontWeight: 500 }}>No projects yet</div>
          <div className="text-caption">Create your first project to start tracking time.</div>
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <table>
            <thead>
              <tr>
                <th style={{ paddingLeft: 16 }}>Project</th>
                <th>Tasks</th>
                <th>Total Hours</th>
                <th>Status</th>
                <th style={{ width: 100 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((project: Project) => (
                <React.Fragment key={project.id}>
                  <tr style={{ background: expandedProject === project.id ? 'color-mix(in srgb, var(--color-bg) 50%, transparent)' : 'transparent' }}>
                    <td
                      style={{ paddingLeft: 16, cursor: 'pointer' }}
                      onClick={() => setExpandedProject(expandedProject === project.id ? null : project.id)}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span className="swatch" style={{ background: project.color || '#888' }} />
                        <span style={{ fontWeight: 500 }}>{project.name}</span>
                      </div>
                    </td>
                    <td className="text-mono" style={{ fontSize: 13 }}>{project.task_count}</td>
                    <td className="text-mono" style={{ fontSize: 13 }}>{formatHours(project.total_hours)}</td>
                    <td>
                      <span
                        className="pill"
                        style={{
                          background: project.is_archived
                            ? 'color-mix(in srgb, var(--color-secondary) 15%, transparent)'
                            : 'color-mix(in srgb, var(--color-success) 15%, transparent)',
                          color: project.is_archived ? 'var(--color-secondary)' : 'var(--color-success)',
                        }}
                      >
                        {project.is_archived ? 'Archived' : 'Active'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button
                          className="btn-ghost"
                          style={{ border: 'none', padding: 4, cursor: 'pointer', background: 'transparent', color: 'var(--color-secondary)' }}
                          onClick={() => setEditProjectObj(project)}
                          title="Edit"
                        >
                          <Edit3 size={14} strokeWidth={1.5} />
                        </button>
                        {!project.is_archived && (
                          <button
                            className="btn-ghost"
                            style={{ border: 'none', padding: 4, cursor: 'pointer', background: 'transparent', color: 'var(--color-secondary)' }}
                            onClick={() => handleArchive(project.id)}
                            title="Archive"
                          >
                            <Archive size={14} strokeWidth={1.5} />
                          </button>
                        )}
                        <button
                          className="btn-ghost"
                          style={{ border: 'none', padding: 4, cursor: 'pointer', background: 'transparent', color: 'var(--color-secondary)' }}
                          onClick={() => setExpandedProject(expandedProject === project.id ? null : project.id)}
                          title="Show tasks"
                        >
                          {expandedProject === project.id ? (
                            <ChevronDown size={14} strokeWidth={1.5} />
                          ) : (
                            <ChevronRight size={14} strokeWidth={1.5} />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                  {expandedProject === project.id && (
                    <tr>
                      <td colSpan={5} style={{ padding: 0 }}>
                        <TaskAccordion projectId={project.id} />
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function TaskAccordion({ projectId }: { projectId: string }) {
  const { data: tasks = [], isLoading } = useTasks(projectId);
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();

  const [newTaskName, setNewTaskName] = useState('');
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editTaskName, setEditTaskName] = useState('');

  const handleCreate = async () => {
    if (!newTaskName.trim()) return;
    try {
      await createTask.mutateAsync({ projectId, name: newTaskName.trim() });
      setNewTaskName('');
    } catch {
      showToast('Failed to create limit', 'error');
    }
  };

  const handleUpdate = async () => {
    if (!editingTaskId || !editTaskName.trim()) return;
    try {
      await updateTask.mutateAsync({ id: editingTaskId, name: editTaskName.trim() });
      setEditingTaskId(null);
    } catch {
      showToast('Failed to update task', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this task?')) return;
    try {
      await deleteTask.mutateAsync(id);
    } catch {
      showToast('Failed to delete task', 'error');
    }
  };

  if (isLoading) return <div className="text-caption" style={{ padding: 16 }}>Loading tasks...</div>;

  return (
    <div style={{ background: 'color-mix(in srgb, var(--color-bg) 50%, transparent)', padding: '16px 24px 16px 48px', borderBottom: '1px solid var(--color-border)' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {tasks.map((task: any) => (
          <div
            key={task.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '8px 12px',
              fontSize: 13,
              background: 'var(--color-card)',
              borderRadius: 6,
              border: '1px solid var(--color-border)'
            }}
          >
            {editingTaskId === task.id ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1 }}>
                <input
                  autoFocus
                  className="input-field"
                  style={{ height: 28, padding: '0 8px', flex: 1 }}
                  value={editTaskName}
                  onChange={(e) => setEditTaskName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleUpdate()}
                />
                <button onClick={handleUpdate} style={{ background: 'transparent', border: 'none', color: '#16A34A', cursor: 'pointer', padding: 4 }}><Check size={16} /></button>
                <button onClick={() => setEditingTaskId(null)} style={{ background: 'transparent', border: 'none', color: 'var(--color-secondary)', cursor: 'pointer', padding: 4 }}><X size={16} /></button>
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{ fontWeight: 500 }}>{task.name}</span>
                  <span className="text-mono text-caption" style={{ fontSize: 11 }}>{formatHours(task.total_hours)}</span>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button onClick={() => { setEditingTaskId(task.id); setEditTaskName(task.name); }} style={{ background: 'transparent', border: 'none', color: 'var(--color-secondary)', cursor: 'pointer', padding: 2 }}><Edit2 size={14} /></button>
                  <button onClick={() => handleDelete(task.id)} style={{ background: 'transparent', border: 'none', color: 'var(--color-danger)', cursor: 'pointer', padding: 2 }}><Trash2 size={14} /></button>
                </div>
              </>
            )}
          </div>
        ))}

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
          <input
            className="input-field"
            style={{ flex: 1, padding: '6px 12px', height: 32 }}
            placeholder="New task name..."
            value={newTaskName}
            onChange={(e) => setNewTaskName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
          />
          <button 
            className="btn btn-primary" 
            style={{ padding: '6px 16px', height: 32 }}
            onClick={handleCreate}
            disabled={!newTaskName.trim() || createTask.isPending}
          >
            Add Task
          </button>
        </div>

      </div>
    </div>
  );
}

function ProjectForm({ editData, onClose }: { editData?: Project, onClose: () => void }) {
  const [name, setName] = useState(editData?.name || '');
  const [description, setDescription] = useState(editData?.description || '');
  const [color, setColor] = useState(editData?.color || PROJECT_COLORS[0]);
  
  const createProject = useCreateProject();
  const updateProject = useUpdateProject();
  
  const isPending = createProject.isPending || updateProject.isPending;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      if (editData) {
        await updateProject.mutateAsync({ id: editData.id, name: name.trim(), description: description.trim() || undefined, color });
        showToast('Project updated', 'success');
      } else {
        await createProject.mutateAsync({ name: name.trim(), description: description.trim() || undefined, color });
        showToast('Project created', 'success');
      }
      onClose();
    } catch {
      showToast('Failed to save project', 'error');
    }
  };

  return (
    <div className="card" style={{ marginBottom: 24, padding: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h3 className="text-h2">{editData ? 'Edit Project' : 'New Project'}</h3>
        <button onClick={onClose} style={{ background: 'transparent', border: 'none', color: 'var(--color-secondary)', cursor: 'pointer' }}>
          <X size={18} />
        </button>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div>
          <label htmlFor="new-project-name">Name</label>
          <input id="new-project-name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Project name" />
        </div>
        <div>
          <label htmlFor="new-project-desc">Description</label>
          <textarea id="new-project-desc" className="textarea" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional description" style={{ minHeight: 60 }} />
        </div>
        <div>
          <label>Color</label>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {PROJECT_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 6,
                  background: c,
                  border: color === c ? '2px solid var(--color-primary)' : '2px solid rgba(255,255,255,0.1)',
                  cursor: 'pointer',
                  padding: 0,
                }}
              />
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 8 }}>
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={isPending}>
            {isPending ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>
    </div>
  );
}
