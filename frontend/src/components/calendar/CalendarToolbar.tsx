import React from 'react';
import { ChevronLeft, ChevronRight, Plus, Copy, Calendar } from 'lucide-react';

interface Props {
  viewMode: 'month' | 'week' | 'day';
  onViewChange: (mode: 'month' | 'week' | 'day') => void;
  title: string;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  onLogTime: () => void;
  onCopyLastWeek?: () => void;
  showCopyLastWeek?: boolean;
}

export function CalendarToolbar({
  viewMode, onViewChange, title,
  onPrev, onNext, onToday, onLogTime,
  onCopyLastWeek, showCopyLastWeek,
}: Props) {
  const viewBtnStyle = (mode: string): React.CSSProperties => ({
    padding: '6px 14px',
    fontSize: 13,
    fontWeight: 500,
    borderRadius: 6,
    border: '1px solid transparent',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    background: viewMode === mode
      ? 'linear-gradient(135deg, var(--color-accent), color-mix(in srgb, var(--color-accent) 80%, var(--color-accent-secondary)))'
      : 'transparent',
    color: viewMode === mode ? '#fff' : 'var(--color-secondary)',
    boxShadow: viewMode === mode ? '0 2px 8px rgba(16, 185, 129, 0.25)' : 'none',
  });

  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      marginBottom: 20, flexWrap: 'wrap', gap: 12,
    }}>
      {/* Left: View toggle */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 2,
        background: 'var(--color-surface)', border: '1px solid var(--color-border)',
        borderRadius: 8, padding: 3,
      }}>
        <button style={viewBtnStyle('month')} onClick={() => onViewChange('month')}>Month</button>
        <button style={viewBtnStyle('week')} onClick={() => onViewChange('week')}>Week</button>
        <button style={viewBtnStyle('day')} onClick={() => onViewChange('day')}>Day</button>
      </div>

      {/* Center: Navigation + Title */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{
          display: 'flex', alignItems: 'center',
          background: 'var(--color-surface)', borderRadius: 8,
          border: '1px solid var(--color-border)', overflow: 'hidden',
        }}>
          <button onClick={onPrev} style={{
            border: 'none', background: 'transparent', padding: '8px 12px',
            cursor: 'pointer', color: 'var(--color-secondary)',
            borderRight: '1px solid var(--color-border)',
            transition: 'all 0.15s', display: 'flex', alignItems: 'center',
          }}
          onMouseEnter={e => e.currentTarget.style.background = 'color-mix(in srgb, var(--color-primary) 5%, transparent)'}
          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
          >
            <ChevronLeft size={16} />
          </button>
          <button onClick={onToday} style={{
            border: 'none', background: 'transparent', padding: '6px 18px',
            cursor: 'pointer', fontSize: 13, fontWeight: 600,
            color: 'var(--color-primary)', transition: 'all 0.15s',
          }}
          onMouseEnter={e => e.currentTarget.style.background = 'color-mix(in srgb, var(--color-primary) 5%, transparent)'}
          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
          >
            Today
          </button>
          <button onClick={onNext} style={{
            border: 'none', background: 'transparent', padding: '8px 12px',
            cursor: 'pointer', color: 'var(--color-secondary)',
            borderLeft: '1px solid var(--color-border)',
            transition: 'all 0.15s', display: 'flex', alignItems: 'center',
          }}
          onMouseEnter={e => e.currentTarget.style.background = 'color-mix(in srgb, var(--color-primary) 5%, transparent)'}
          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
          >
            <ChevronRight size={16} />
          </button>
        </div>
        <h1 style={{
          fontSize: 20, fontWeight: 700, letterSpacing: '-0.02em',
          margin: 0, whiteSpace: 'nowrap',
        }}>
          {title}
        </h1>
      </div>

      {/* Right: Actions */}
      <div style={{ display: 'flex', gap: 8 }}>
        {showCopyLastWeek && onCopyLastWeek && (
          <button className="btn" onClick={onCopyLastWeek} style={{ gap: 6, height: 36 }}>
            <Copy size={14} /> Copy Last Week
          </button>
        )}
        <button className="btn btn-primary" onClick={onLogTime} style={{ gap: 6, height: 36 }}>
          <Plus size={16} strokeWidth={2.5} /> Log Time
        </button>
      </div>
    </div>
  );
}
