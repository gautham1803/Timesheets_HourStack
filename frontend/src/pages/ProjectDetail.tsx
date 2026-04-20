import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2, Edit3, Check, X } from 'lucide-react';
import { useProject, useCreateTask, useUpdateTask, useDeleteTask } from '@/hooks/useProjects';
import { useEntries } from '@/hooks/useEntries';
import { formatHours, formatDuration, getWeekStart, toISODate } from '@/lib/utils';
import { showToast } from '@/components/ui/Toast';

export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: project, isLoading } = useProject(id || '');
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();

  const [newTaskName, setNewTaskName] = useState('');
  const [editingTask, setEditingTask] = useState<string | null>(null);
  const [editTaskName, setEditTaskName] = useState('');

  // Fetch entries for recent display — use last 4 weeks range
  const weekStart = toISODate(new Date(getWeekStart().getTime() - 21 * 24 * 60 * 60 * 1000));
  const endDate = toISODate(new Date());
  const { data: entries = [] } = useEntries(weekStart, endDate);
  const projectEntries = entries.filter((e) => e.project_id === id);

  if (isLoading) {
    return <div className="text-caption" style={{ padding: 48, textAlign: 'center' }}>Loading project...</div>;
  }

  if (!project) {
    return <div className="text-caption" style={{ padding: 48, textAlign: 'center' }}>Project not found</div>;
  }

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskName.trim()) return;
    try {
      await createTask.mutateAsync({ projectId: project.id, name: newTaskName.trim() });
      setNewTaskName('');
      showToast('Task added', 'success');
    } catch { showToast('Failed to add task', 'error'); }
  };

  const handleUpdateTask = async (taskId: string) => {
    if (!editTaskName.trim()) return;
    try {
      await updateTask.mutateAsync({ id: taskId, name: editTaskName.trim() });
      setEditingTask(null);
      showToast('Task updated', 'success');
    } catch { showToast('Failed to update task', 'error'); }
  };

  const handleDeleteTask = async (taskId: string) => {
    try {
      await deleteTask.mutateAsync(taskId);
      showToast('Task deleted', 'success');
    } catch { showToast('Failed to delete task', 'error'); }
  };

  return (
    <div>
      {/* Header */}
      <button
        onClick={() => navigate('/projects')}
        className="btn btn-ghost"
        style={{ marginBottom: 16, padding: '4px 8px' }}
      >
        <ArrowLeft size={16} strokeWidth={1.5} />
        Back to Projects
      </button>

      <div style={{ marginBottom: 32 }}>
        <div
          style={{
            width: '100%',
            height: 4,
            background: project.color || 'var(--color-accent)',
            borderRadius: '6px 6px 0 0',
            marginBottom: 16,
          }}
        />
        <h1 className="text-h1" style={{ marginBottom: 4 }}>{project.name}</h1>
        {project.description && (
          <p className="text-body" style={{ color: 'var(--color-secondary)', marginTop: 4, marginBottom: 0 }}>
            {project.description}
          </p>
        )}
        <div style={{ display: 'flex', gap: 24, marginTop: 12 }}>
          <span className="text-caption">{project.task_count} tasks</span>
          <span className="text-caption">{formatHours(project.total_hours)} logged</span>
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
        </div>
      </div>

      {/* Tasks */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <h2 className="text-h2">Tasks</h2>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
          {project.tasks.map((task) => (
            <div
              key={task.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 0',
                borderBottom: '1px solid var(--color-border)',
              }}
            >
              {editingTask === task.id ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1 }}>
                  <input
                    className="input"
                    value={editTaskName}
                    onChange={(e) => setEditTaskName(e.target.value)}
                    style={{ flex: 1, height: 30 }}
                    autoFocus
                    onKeyDown={(e) => e.key === 'Enter' && handleUpdateTask(task.id)}
                  />
                  <button
                    onClick={() => handleUpdateTask(task.id)}
                    style={{ border: 'none', padding: 4, cursor: 'pointer', background: 'transparent', color: 'var(--color-success)' }}
                  >
                    <Check size={14} strokeWidth={1.5} />
                  </button>
                  <button
                    onClick={() => setEditingTask(null)}
                    style={{ border: 'none', padding: 4, cursor: 'pointer', background: 'transparent', color: 'var(--color-secondary)' }}
                  >
                    <X size={14} strokeWidth={1.5} />
                  </button>
                </div>
              ) : (
                <>
                  <span style={{ fontSize: 14 }}>{task.name}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span className="text-mono text-caption">{formatHours(task.total_hours)}</span>
                    <button
                      onClick={() => { setEditingTask(task.id); setEditTaskName(task.name); }}
                      style={{ border: 'none', padding: 4, cursor: 'pointer', background: 'transparent', color: 'var(--color-secondary)' }}
                      title="Edit task"
                    >
                      <Edit3 size={14} strokeWidth={1.5} />
                    </button>
                    <button
                      onClick={() => handleDeleteTask(task.id)}
                      style={{ border: 'none', padding: 4, cursor: 'pointer', background: 'transparent', color: 'var(--color-danger)' }}
                      title="Delete task"
                    >
                      <Trash2 size={14} strokeWidth={1.5} />
                    </button>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>

        {/* Add task */}
        <form onSubmit={handleAddTask} style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          <input
            className="input"
            placeholder="Add new task..."
            value={newTaskName}
            onChange={(e) => setNewTaskName(e.target.value)}
            style={{ flex: 1 }}
          />
          <button type="submit" className="btn btn-primary" disabled={createTask.isPending}>
            <Plus size={16} strokeWidth={1.5} />
            Add
          </button>
        </form>
      </div>

      {/* Time entries filtered to this project */}
      <div className="card">
        <h2 className="text-h2" style={{ marginBottom: 16 }}>Recent Time Entries</h2>
        {projectEntries.length === 0 ? (
          <div className="empty-state" style={{ padding: 24 }}>No entries for this project</div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Task</th>
                  <th>Time</th>
                  <th>Duration</th>
                  <th>Note</th>
                </tr>
              </thead>
              <tbody>
                {projectEntries.slice(0, 20).map((entry) => (
                  <tr key={entry.id}>
                    <td className="text-mono" style={{ fontSize: 13, color: 'var(--color-secondary)' }}>
                      {new Date(entry.date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </td>
                    <td>{entry.task_name}</td>
                    <td className="text-mono" style={{ fontSize: 13 }}>
                      {entry.start_time.slice(0, 5)}–{entry.end_time.slice(0, 5)}
                    </td>
                    <td className="text-mono" style={{ fontSize: 13 }}>{formatDuration(entry.duration_minutes)}</td>
                    <td className="text-caption" style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {entry.note || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
