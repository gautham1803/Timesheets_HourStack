import React, { useState, useMemo } from 'react';
import { X, Calendar, Clock, Timer as TimerIcon } from 'lucide-react';
import { useProjects, useTasks, type Project, type Task } from '@/hooks/useProjects';
import { useCreateEntry, useUpdateEntry, type TimeEntry } from '@/hooks/useEntries';
import { ApiError } from '@/lib/api';
import { showToast } from '@/components/ui/Toast';

interface Props {
  onClose: () => void;
  defaultDate?: string;
  editEntry?: TimeEntry;
}

export function LogTimeModal({ onClose, defaultDate, editEntry }: Props) {
  const { data: projects = [] } = useProjects();
  const createEntry = useCreateEntry();
  const updateEntry = useUpdateEntry();

  const [projectId, setProjectId] = useState(editEntry?.project_id || '');
  const [taskId, setTaskId] = useState(editEntry?.task_id || '');
  const [date, setDate] = useState(editEntry?.date || defaultDate || new Date().toISOString().split('T')[0]);
  const [startTime, setStartTime] = useState(editEntry?.start_time.slice(0, 5) || '09:00');
  const [endTime, setEndTime] = useState(editEntry?.end_time.slice(0, 5) || '10:00');
  const [note, setNote] = useState(editEntry?.note || '');
  const [error, setError] = useState('');

  const { data: tasks = [] } = useTasks(projectId);

  const durationStr = useMemo(() => {
    if (!startTime || !endTime) return '0:00';
    const [sh, sm] = startTime.split(':').map(Number);
    const [eh, em] = endTime.split(':').map(Number);
    const totalMins = (eh * 60 + em) - (sh * 60 + sm);
    if (totalMins <= 0) return '0:00';
    const h = Math.floor(totalMins / 60);
    const m = totalMins % 60;
    return `${h}:${m.toString().padStart(2, '0')}`;
  }, [startTime, endTime]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!projectId || !taskId || !date || !startTime || !endTime) {
      setError('All required fields must be filled');
      return;
    }

    if (endTime <= startTime) {
      setError('End time must be after start time');
      return;
    }

    try {
      if (editEntry) {
        await updateEntry.mutateAsync({
          id: editEntry.id,
          task_id: taskId,
          date,
          start_time: startTime + ':00',
          end_time: endTime + ':00',
          note: note || undefined,
        });
        showToast('Time entry updated', 'success');
      } else {
        await createEntry.mutateAsync({
          task_id: taskId,
          date,
          start_time: startTime + ':00',
          end_time: endTime + ':00',
          note: note || undefined,
        });
        showToast('Time entry created', 'success');
      }
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.detail);
      } else {
        setError('Something went wrong');
      }
    }
  };

  const [showTooltip, setShowTooltip] = useState(false);
  const activeProjects = projects.filter((p: Project) => !p.is_archived);

  // Reusable label style
  const labelStyle: React.CSSProperties = { 
    fontSize: 13, 
    fontWeight: 600, 
    color: '#888', 
    textTransform: 'uppercase', 
    letterSpacing: 1 
  };

  return (
    <div className="overlay" onClick={onClose} style={{ zIndex: 100 }}>
      {showTooltip && (
        <div style={{
          position: 'absolute',
          top: '20%',
          left: '50%',
          transform: 'translateX(-50%)',
          background: 'var(--color-surface)',
          color: 'var(--color-primary)',
          padding: '12px 16px',
          borderRadius: 8,
          boxShadow: 'var(--shadow-dropdown)',
          zIndex: 200,
          width: 300,
          fontSize: 13,
          lineHeight: 1.5,
          border: '1px solid var(--color-border)',
          backdropFilter: 'blur(20px)'
        }}>
          <b>How to log time:</b><br/>
          Select the date and time range for your work. Choose the designated project and its corresponding activity. The duration will calculate automatically based on your start and end times.
        </div>
      )}

      <div
        className="card slideDown"
        style={{ width: 620, maxHeight: '90vh', overflow: 'auto', padding: 24, zIndex: 101 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--color-border)', paddingBottom: 16, marginBottom: 24 }}>
          <h2 style={{ fontSize: 16, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8, margin: 0 }}>
            {editEntry ? 'Edit' : 'Create'} 
            <span 
              onMouseEnter={() => setShowTooltip(true)}
              onMouseLeave={() => setShowTooltip(false)}
              style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 16, height: 16, borderRadius: '50%', background: 'var(--color-secondary)', color: 'var(--color-background)', fontSize: 11, cursor: 'help' }}
            >
              ?
            </span>
          </h2>
          <button onClick={onClose} style={{ border: 'none', background: 'transparent', color: 'var(--color-secondary)', cursor: 'pointer' }}>
            <X size={20} strokeWidth={1.5} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          
          {/* Row 1: Of */}
          <div style={{ display: 'grid', gridTemplateColumns: '140px 1fr 1fr', gap: 16, alignItems: 'center' }}>
            <label style={labelStyle}>OF <span style={{ color: '#ef4444' }}>*</span></label>
            <div style={{ position: 'relative' }}>
              <div style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-secondary)' }}><Calendar size={16} /></div>
              <input
                type="date"
                required
                className="input"
                style={{ paddingLeft: 36 }}
                max={new Date().toISOString().split('T')[0]}
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <div style={{ position: 'relative' }}>
              <div style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-secondary)' }}><Clock size={16} /></div>
              <input
                type="time"
                required
                className="input"
                style={{ paddingLeft: 36 }}
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
            </div>
          </div>

          {/* Row 2: Duration / End */}
          <div style={{ display: 'grid', gridTemplateColumns: '140px 1fr 1fr', gap: 16, alignItems: 'center' }}>
            <label style={labelStyle}>DURATION / END</label>
            <div style={{ position: 'relative' }}>
              <div style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-secondary)' }}><TimerIcon size={16} /></div>
              <input
                type="text"
                readOnly
                className="input"
                style={{ paddingLeft: 36, borderColor: 'var(--color-accent)', color: 'var(--color-accent)' }}
                value={durationStr}
              />
            </div>
            <div style={{ position: 'relative' }}>
              <div style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-secondary)' }}><Clock size={16} /></div>
              <input
                type="time"
                required
                className="input"
                style={{ paddingLeft: 36 }}
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
            </div>
          </div>

          {/* Row 3: Customer */}
          <div style={{ display: 'grid', gridTemplateColumns: '140px 1fr', gap: 16, alignItems: 'center' }}>
            <label style={labelStyle}>CUSTOMER</label>
            <select className="input custom-select">
              <option value="">Select Customer (Mock)</option>
            </select>
          </div>

          {/* Row 4: Project */}
          <div style={{ display: 'grid', gridTemplateColumns: '140px 1fr', gap: 16, alignItems: 'center' }}>
            <label style={labelStyle}>PROJECT <span style={{ color: '#ef4444' }}>*</span></label>
            <select
              required
              className="input custom-select"
              value={projectId}
              onChange={(e) => {
                setProjectId(e.target.value);
                setTaskId('');
              }}
            >
              <option value="">Select project</option>
              {activeProjects.map((p: Project) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          {/* Row 5: Activity */}
          <div style={{ display: 'grid', gridTemplateColumns: '140px 1fr', gap: 16, alignItems: 'center' }}>
            <label style={labelStyle}>ACTIVITY <span style={{ color: '#ef4444' }}>*</span></label>
            <select
              required
              className="input custom-select"
              value={taskId}
              onChange={(e) => setTaskId(e.target.value)}
              disabled={!projectId}
            >
              <option value="">Select activity</option>
              {tasks.map((t: Task) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>

          {/* Row 6: Description */}
          <div style={{ display: 'grid', gridTemplateColumns: '140px 1fr', gap: 16, alignItems: 'flex-start' }}>
            <label style={{ ...labelStyle, paddingTop: 10 }}>DESCRIPTION</label>
            <textarea
              className="textarea"
              style={{ minHeight: 90 }}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          {/* Row 7: Keyword */}
          <div style={{ display: 'grid', gridTemplateColumns: '140px 1fr', gap: 16, alignItems: 'center' }}>
            <label style={labelStyle}>KEYWORD</label>
            <select className="input custom-select">
              <option value="">Select Keyword (Mock)</option>
            </select>
          </div>

          {/* Rejection context */}
          {editEntry?.status === 'rejected' && editEntry.manager_comment && (
            <div style={{
              padding: '10px 14px', background: 'color-mix(in srgb, var(--color-danger) 10%, transparent)', border: '1px solid color-mix(in srgb, var(--color-danger) 20%, transparent)',
              borderRadius: 6, display: 'flex', flexDirection: 'column', gap: 4,
            }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--color-danger)', textTransform: 'uppercase', letterSpacing: 1 }}>Rejection Reason</div>
              <div style={{ fontSize: 13, color: 'var(--color-danger)' }}>{editEntry.manager_comment}</div>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div style={{ width: '100%', padding: '12px', background: 'color-mix(in srgb, var(--color-danger) 10%, transparent)', border: '1px solid color-mix(in srgb, var(--color-danger) 20%, transparent)', borderRadius: 4, color: 'var(--color-danger)', fontSize: 14 }}>
              {error}
            </div>
          )}

          {/* Footer Buttons */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 8, borderTop: '1px solid var(--color-border)', paddingTop: 24 }}>
            <button
              type="submit"
              disabled={createEntry.isPending || updateEntry.isPending}
              className={editEntry?.status === 'rejected' ? "btn btn-primary" : "btn btn-primary"}
              style={{ padding: '0 28px', height: 40 }}
            >
              {createEntry.isPending || updateEntry.isPending ? 'Saving...' : editEntry?.status === 'rejected' ? 'Save & Resubmit' : 'Save'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="btn"
              style={{ padding: '0 28px', height: 40 }}
            >
              Close
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}
