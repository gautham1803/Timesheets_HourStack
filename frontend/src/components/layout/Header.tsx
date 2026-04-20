import React, { useState, useEffect, useRef } from 'react';
import { LogOut, Play, Square, Zap } from 'lucide-react';
import { useAuth } from '@/providers/auth';
import { useNavigate } from 'react-router-dom';
import { LogTimeModal } from '@/components/weekly/LogTimeModal';
import { toISODate } from '@/lib/utils';
import { useProjects, useTasks, type Project, type Task } from '@/hooks/useProjects';
import { useCreateEntry } from '@/hooks/useEntries';
import { showToast } from '@/components/ui/Toast';
import { NotificationBell } from '@/components/ui/NotificationBell';

export function Header() {
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();
  const [showLogModal, setShowLogModal] = useState(false);

  // Timer state
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerProjectId, setTimerProjectId] = useState('');
  const [timerTaskId, setTimerTaskId] = useState('');
  const [timerNote, setTimerNote] = useState('');
  const [showTimerSetup, setShowTimerSetup] = useState(false);
  const timerStart = useRef<Date | null>(null);
  const intervalRef = useRef<number | null>(null);

  const isManager = role === 'manager';

  const { data: projects = [] } = useProjects();
  const { data: tasks = [] } = useTasks(timerProjectId);
  const createEntry = useCreateEntry();
  const activeProjects = projects.filter((p: Project) => !p.is_archived);

  useEffect(() => {
    if (timerRunning) {
      intervalRef.current = window.setInterval(() => {
        setTimerSeconds(s => s + 1);
      }, 1000);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [timerRunning]);

  const formatTimer = (s: number) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  };

  const handleStartTimer = () => {
    if (!timerProjectId || !timerTaskId) {
      showToast('Select a project and task first', 'error');
      return;
    }
    timerStart.current = new Date();
    setTimerSeconds(0);
    setTimerRunning(true);
    setShowTimerSetup(false);
  };

  const handleStopTimer = async () => {
    setTimerRunning(false);
    if (intervalRef.current) clearInterval(intervalRef.current);

    if (!timerStart.current || !timerProjectId || !timerTaskId) return;

    const endTime = new Date();
    const startStr = `${timerStart.current.getHours().toString().padStart(2, '0')}:${timerStart.current.getMinutes().toString().padStart(2, '0')}:${timerStart.current.getSeconds().toString().padStart(2, '0')}`;
    const endStr = `${endTime.getHours().toString().padStart(2, '0')}:${endTime.getMinutes().toString().padStart(2, '0')}:${endTime.getSeconds().toString().padStart(2, '0')}`;

    // Only save if at least 1 minute elapsed roughly (60 seconds)
    if (timerSeconds < 60) {
      showToast('Timer too short (min 1 minute)', 'error');
      return;
    }

    try {
      await createEntry.mutateAsync({
        task_id: timerTaskId,
        date: toISODate(new Date()),
        start_time: startStr,
        end_time: endStr,
        note: timerNote || `Timer: ${formatTimer(timerSeconds)}`,
      });
      showToast('Timer entry saved!', 'success');
      setTimerSeconds(0);
      setTimerNote('');
      timerStart.current = null;
    } catch (err: unknown) {
      const detail =
        typeof err === 'object' && err && 'detail' in err
          ? (err as { detail?: string }).detail
          : undefined;
      showToast(detail || 'Failed to save entry', 'error');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <>
      <header style={{
        position: 'sticky',
        top: 0,
        zIndex: 100,
        height: 64,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'flex-end',
        padding: '0 28px',
        borderBottom: '1px solid var(--color-border)',
        background: 'var(--color-surface)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        gap: 8,
      }}>
        {/* Timer / Start Timer — only for employees */}
        {!isManager && (
          <>
            {timerRunning ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 8, padding: '6px 14px',
                  background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)',
                  borderRadius: 'var(--radius-sm)',
                }}>
                  <div style={{
                    width: 8, height: 8, borderRadius: '50%', background: '#ef4444',
                    animation: 'pulse 1.2s infinite',
                    boxShadow: '0 0 8px rgba(239,68,68,0.4)',
                  }} />
                  <span className="text-mono" style={{ fontSize: 14, fontWeight: 600, color: '#ef4444', letterSpacing: '0.02em' }}>
                    {formatTimer(timerSeconds)}
                  </span>
                </div>
                <button onClick={handleStopTimer} className="btn btn-danger" style={{ height: 34, padding: '0 14px', gap: 6 }}>
                  <Square size={12} fill="currentColor" /> Stop
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={() => setShowTimerSetup(!showTimerSetup)} className="btn" style={{ height: 34, padding: '0 14px', gap: 6 }}>
                  <Play size={12} fill="currentColor" /> Timer
                </button>
                <button onClick={() => setShowLogModal(true)} className="btn btn-primary" style={{ height: 34, padding: '0 18px', gap: 6 }}>
                  <Zap size={14} strokeWidth={2} /> Quick Log
                </button>
              </div>
            )}
          </>
        )}

        {/* Notifications — both roles */}
        <NotificationBell />

        {/* User Block */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 10, marginLeft: 4,
          padding: '4px 8px 4px 4px', borderRadius: 'var(--radius-sm)',
        }}>
          <div style={{
            width: 34, height: 34, borderRadius: 10,
            background: isManager
              ? 'linear-gradient(135deg, #8b5cf6, #6d28d9)'
              : 'linear-gradient(135deg, #10b981, #059669)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#fff', fontSize: 13, fontWeight: 700,
            boxShadow: `0 2px 8px ${isManager ? 'rgba(139,92,246,0.3)' : 'rgba(16,185,129,0.3)'}`,
          }}>
            {(user?.name || 'U').split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: 13, fontWeight: 600, letterSpacing: '-0.01em' }}>{user?.name || 'User'}</span>
            <span style={{ fontSize: 11, color: 'var(--color-secondary)', fontWeight: 400 }}>{isManager ? 'Manager' : 'Employee'}</span>
          </div>
          <button onClick={handleLogout} title="Logout" style={{
            padding: 6, marginLeft: 4, border: 'none', background: 'transparent',
            cursor: 'pointer', borderRadius: 'var(--radius-sm)', transition: 'all 0.15s',
            color: 'var(--color-secondary)',
          }}
          onMouseEnter={e => { e.currentTarget.style.color = 'var(--color-danger)'; e.currentTarget.style.background = 'rgba(244,63,94,0.08)'; }}
          onMouseLeave={e => { e.currentTarget.style.color = 'var(--color-secondary)'; e.currentTarget.style.background = 'transparent'; }}
          >
            <LogOut size={16} />
          </button>
        </div>
      </header>

      {/* Timer Setup Dropdown */}
      {showTimerSetup && !timerRunning && (
        <div className="slideDown" style={{
          position: 'fixed', top: 68, right: 160, zIndex: 60,
          background: 'color-mix(in srgb, var(--color-background) 97%, var(--color-primary))', border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-md)', padding: 20, width: 320,
          boxShadow: 'var(--shadow-elevated)',
        }}>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Play size={14} /> Start Timer
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label>Project</label>
              <select className="input" style={{ height: 36 }} value={timerProjectId} onChange={e => { setTimerProjectId(e.target.value); setTimerTaskId(''); }}>
                <option value="">Select project</option>
                {activeProjects.map((p: Project) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div>
              <label>Task</label>
              <select className="input" style={{ height: 36 }} value={timerTaskId} onChange={e => setTimerTaskId(e.target.value)} disabled={!timerProjectId}>
                <option value="">Select task</option>
                {tasks.map((t: Task) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
            <div>
              <label>Note (optional)</label>
              <input className="input" style={{ height: 36 }} value={timerNote} onChange={e => setTimerNote(e.target.value)} placeholder="What are you working on?" />
            </div>
            <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', height: 38 }} onClick={handleStartTimer}>
              <Play size={14} /> Start Timer
            </button>
          </div>
        </div>
      )}

      {showLogModal && (
        <LogTimeModal defaultDate={toISODate(new Date())} onClose={() => setShowLogModal(false)} />
      )}
    </>
  );
}
