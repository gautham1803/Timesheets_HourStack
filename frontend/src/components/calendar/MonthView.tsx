import React, { useMemo } from 'react';
import { Plus } from 'lucide-react';
import { type TimeEntry } from '@/hooks/useEntries';
import { toISODate } from '@/lib/utils';
import { EntryBlock } from './EntryBlock';

interface Props {
  currentDate: Date;
  entries: TimeEntry[];
  projectFilter: string | null;
  onDayClick: (date: Date) => void;
  onEntryClick: (entry: TimeEntry) => void;
  onAddEntry: (date: string) => void;
  dailyTarget?: number;
}

const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function MonthView({
  currentDate, entries, projectFilter,
  onDayClick, onEntryClick, onAddEntry, dailyTarget = 8,
}: Props) {

  const days = useMemo(() => {
    const first = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
    const dow = first.getDay();
    const offset = dow === 0 ? 6 : dow - 1; // Monday start
    const start = new Date(first);
    start.setDate(start.getDate() - offset);

    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [currentDate]);

  const entriesByDate = useMemo(() => {
    const map: Record<string, TimeEntry[]> = {};
    entries.forEach(e => {
      if (!map[e.date]) map[e.date] = [];
      map[e.date].push(e);
    });
    return map;
  }, [entries]);

  const todayStr = toISODate(new Date());

  return (
    <div className="card" style={{ flex: 1, padding: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Day name headers */}
      <div style={{ display: 'flex', borderBottom: '1px solid var(--color-border)' }}>
        {DAY_NAMES.map((name, i) => (
          <div key={name} style={{
            flex: 1, padding: '10px 0', textAlign: 'center',
            fontSize: 12, fontWeight: 600, color: 'var(--color-secondary)',
            textTransform: 'uppercase', letterSpacing: '0.06em',
            background: i >= 5 ? 'color-mix(in srgb, var(--color-primary) 2%, transparent)' : 'transparent',
          }}>
            {name}
          </div>
        ))}
      </div>

      {/* Grid */}
      <div style={{
        flex: 1, display: 'grid',
        gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
        gridTemplateRows: 'repeat(6, minmax(120px, 1fr))',
        background: 'var(--color-border)', gap: 1,
      }}>
        {days.map((d, i) => {
          const dateStr = toISODate(d);
          const isCurrentMonth = d.getMonth() === currentDate.getMonth();
          const isToday = dateStr === todayStr;
          const isWeekend = i % 7 >= 5;
          const dayEntries = entriesByDate[dateStr] || [];
          const totalMins = dayEntries.reduce((s, e) => s + e.duration_minutes, 0);
          const totalHrs = totalMins / 60;
          const isPast = d < new Date(todayStr + 'T00:00:00') && !isWeekend && isCurrentMonth;

          // Hour badge color
          let badgeColor = 'var(--color-secondary)';
          let badgeBg = 'color-mix(in srgb, var(--color-secondary) 10%, transparent)';
          if (totalHrs >= dailyTarget) {
            badgeColor = 'var(--color-success)'; badgeBg = 'color-mix(in srgb, var(--color-success) 12%, transparent)';
          } else if (totalHrs > 0) {
            badgeColor = 'var(--color-warning)'; badgeBg = 'color-mix(in srgb, var(--color-warning) 12%, transparent)';
          } else if (isPast) {
            badgeColor = 'var(--color-danger)'; badgeBg = 'color-mix(in srgb, var(--color-danger) 8%, transparent)';
          }

          const visibleEntries = dayEntries.slice(0, 3);
          const moreCount = dayEntries.length - 3;

          return (
            <div
              key={dateStr}
              style={{
                background: isToday
                  ? 'color-mix(in srgb, var(--color-success) 6%, var(--color-surface))'
                  : isWeekend
                    ? 'color-mix(in srgb, var(--color-primary) 2%, var(--color-surface))'
                    : isCurrentMonth ? 'var(--color-surface)' : 'var(--color-background)',
                padding: 8,
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
                position: 'relative',
                cursor: 'pointer',
                transition: 'background 0.15s',
              }}
              onClick={() => onDayClick(d)}
              onMouseEnter={e => {
                const addBtn = e.currentTarget.querySelector('.add-btn') as HTMLElement;
                if (addBtn) addBtn.style.opacity = '1';
              }}
              onMouseLeave={e => {
                const addBtn = e.currentTarget.querySelector('.add-btn') as HTMLElement;
                if (addBtn) addBtn.style.opacity = '0';
              }}
            >
              {/* Top row: date number + hour badge */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <span style={{
                  fontSize: 16, fontWeight: 700,
                  width: 28, height: 28,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  borderRadius: '50%',
                  color: isToday ? '#fff' : (isCurrentMonth ? 'var(--color-primary)' : 'var(--color-secondary)'),
                  background: isToday ? 'var(--color-success)' : 'transparent',
                  transition: 'all 0.15s',
                }}>
                  {d.getDate()}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  {/* Add button (hidden until hover) */}
                  <button
                    className="add-btn"
                    onClick={(e) => { e.stopPropagation(); onAddEntry(dateStr); }}
                    style={{
                      opacity: 0, transition: 'opacity 0.15s',
                      border: 'none', background: 'color-mix(in srgb, var(--color-accent) 10%, transparent)',
                      borderRadius: 4, cursor: 'pointer', padding: '2px 4px',
                      display: 'flex', alignItems: 'center', color: 'var(--color-accent)',
                    }}
                  >
                    <Plus size={12} strokeWidth={2.5} />
                  </button>
                  {(totalMins > 0 || isPast) && (
                    <span style={{
                      fontSize: 10, fontWeight: 700,
                      padding: '2px 7px', borderRadius: 10,
                      background: badgeBg, color: badgeColor,
                    }}>
                      {totalHrs > 0 ? `${totalHrs.toFixed(1)}h` : '0h'}
                    </span>
                  )}
                </div>
              </div>

              {/* Entry blocks */}
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 3, overflow: 'hidden' }}>
                {visibleEntries.map(e => (
                  <EntryBlock
                    key={e.id}
                    entry={e}
                    variant="month"
                    onClick={onEntryClick}
                    dimmed={!!projectFilter && e.project_id !== projectFilter}
                  />
                ))}
                {moreCount > 0 && (
                  <div style={{
                    fontSize: 10, fontWeight: 600, color: 'var(--color-accent)',
                    padding: '2px 6px', cursor: 'pointer',
                  }}>
                    +{moreCount} more
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
