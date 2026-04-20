import React, { useMemo, useEffect, useRef } from 'react';
import { type TimeEntry } from '@/hooks/useEntries';
import { toISODate } from '@/lib/utils';
import { EntryBlock } from './EntryBlock';

interface Props {
  weekStart: Date;
  entries: TimeEntry[];
  projectFilter: string | null;
  onDayClick: (date: Date) => void;
  onEntryClick: (entry: TimeEntry) => void;
  onAddEntry: (date: string) => void;
  dailyTarget?: number;
}

const HOUR_HEIGHT = 60; // pixels per hour
const START_HOUR = 6;
const END_HOUR = 22;
const TOTAL_HOURS = END_HOUR - START_HOUR;
const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function timeToMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + (m || 0);
}

export function WeekView({
  weekStart, entries, projectFilter,
  onDayClick, onEntryClick, onAddEntry, dailyTarget = 8,
}: Props) {

  const scrollRef = useRef<HTMLDivElement>(null);
  const nowLineRef = useRef<HTMLDivElement>(null);

  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(weekStart);
      d.setDate(d.getDate() + i);
      return d;
    });
  }, [weekStart]);

  const entriesByDate = useMemo(() => {
    const map: Record<string, TimeEntry[]> = {};
    entries.forEach(e => {
      if (!map[e.date]) map[e.date] = [];
      map[e.date].push(e);
    });
    return map;
  }, [entries]);

  const todayStr = toISODate(new Date());

  // Scroll to current time on mount
  useEffect(() => {
    if (scrollRef.current) {
      const now = new Date();
      const currentHour = now.getHours();
      const scrollTo = Math.max(0, (currentHour - START_HOUR - 1) * HOUR_HEIGHT);
      scrollRef.current.scrollTop = scrollTo;
    }
  }, []);

  // Update current time line every minute
  useEffect(() => {
    const update = () => {
      if (nowLineRef.current) {
        const now = new Date();
        const mins = now.getHours() * 60 + now.getMinutes();
        const offset = ((mins - START_HOUR * 60) / 60) * HOUR_HEIGHT;
        nowLineRef.current.style.top = `${offset}px`;
        nowLineRef.current.style.display = mins >= START_HOUR * 60 && mins <= END_HOUR * 60 ? 'block' : 'none';
      }
    };
    update();
    const interval = setInterval(update, 60000);
    return () => clearInterval(interval);
  }, []);

  const hours = Array.from({ length: TOTAL_HOURS }, (_, i) => START_HOUR + i);

  return (
    <div className="card" style={{ flex: 1, padding: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Column headers */}
      <div style={{ display: 'flex', borderBottom: '1px solid var(--color-border)', flexShrink: 0 }}>
        {/* Time gutter header */}
        <div style={{ width: 60, flexShrink: 0, borderRight: '1px solid var(--color-border)' }} />

        {weekDays.map((d, i) => {
          const dateStr = toISODate(d);
          const isToday = dateStr === todayStr;
          const dayEntries = entriesByDate[dateStr] || [];
          const totalMins = dayEntries.reduce((s, e) => s + e.duration_minutes, 0);
          const totalHrs = totalMins / 60;
          const pct = Math.min(100, (totalHrs / dailyTarget) * 100);

          return (
            <div
              key={dateStr}
              style={{
                flex: 1, padding: '10px 8px 8px', textAlign: 'center',
                borderRight: i < 6 ? '1px solid var(--color-border)' : 'none',
                background: isToday ? 'color-mix(in srgb, var(--color-success) 6%, var(--color-surface))' : 'transparent',
                cursor: 'pointer',
              }}
              onClick={() => onDayClick(d)}
            >
              <div style={{
                fontSize: 11, fontWeight: 600, color: 'var(--color-secondary)',
                textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 2,
              }}>
                {DAY_NAMES[i]}
              </div>
              <div style={{
                fontSize: 20, fontWeight: 700,
                width: 32, height: 32, margin: '0 auto 6px',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                borderRadius: '50%',
                background: isToday ? 'var(--color-success)' : 'transparent',
                color: isToday ? '#fff' : 'var(--color-primary)',
              }}>
                {d.getDate()}
              </div>
              {/* Daily target progress */}
              <div style={{
                height: 4, borderRadius: 2, background: 'var(--color-border)',
                overflow: 'hidden', margin: '0 8px',
              }}>
                <div style={{
                  width: `${pct}%`, height: '100%', borderRadius: 2,
                  background: totalHrs >= dailyTarget
                    ? 'var(--color-success)'
                    : totalHrs >= dailyTarget * 0.5
                      ? 'var(--color-warning)'
                      : totalHrs > 0 ? 'var(--color-danger)' : 'transparent',
                  transition: 'width 0.3s ease',
                }} />
              </div>
              <div style={{
                fontSize: 10, fontWeight: 600, marginTop: 4,
                color: totalHrs >= dailyTarget ? 'var(--color-success)' : totalHrs > 0 ? 'var(--color-secondary)' : 'transparent',
              }}>
                {totalHrs > 0 ? `${totalHrs.toFixed(1)}h / ${dailyTarget}h` : '\u00A0'}
              </div>
            </div>
          );
        })}
      </div>

      {/* Scrollable time grid */}
      <div ref={scrollRef} style={{ flex: 1, overflowY: 'auto', position: 'relative' }}>
        <div style={{ display: 'flex', position: 'relative', minHeight: TOTAL_HOURS * HOUR_HEIGHT }}>
          {/* Time gutter */}
          <div style={{ width: 60, flexShrink: 0, borderRight: '1px solid var(--color-border)', position: 'relative' }}>
            {hours.map(h => (
              <div key={h} style={{
                position: 'absolute',
                top: (h - START_HOUR) * HOUR_HEIGHT,
                right: 8,
                fontSize: 11,
                fontWeight: 500,
                color: 'var(--color-secondary)',
                transform: 'translateY(-50%)',
                fontFamily: 'var(--font-mono)',
              }}>
                {h.toString().padStart(2, '0')}:00
              </div>
            ))}
          </div>

          {/* Day columns */}
          {weekDays.map((d, i) => {
            const dateStr = toISODate(d);
            const isToday = dateStr === todayStr;
            const dayEntries = entriesByDate[dateStr] || [];

            return (
              <div
                key={dateStr}
                style={{
                  flex: 1, position: 'relative',
                  borderRight: i < 6 ? '1px solid var(--color-border)' : 'none',
                  background: isToday ? 'color-mix(in srgb, var(--color-success) 4%, var(--color-surface))' : 'transparent',
                }}
                onClick={() => onAddEntry(dateStr)}
              >
                {/* Hour grid lines */}
                {hours.map(h => (
                  <div key={h} style={{
                    position: 'absolute',
                    top: (h - START_HOUR) * HOUR_HEIGHT,
                    left: 0, right: 0,
                    borderTop: '1px solid var(--color-border)',
                  }} />
                ))}

                {/* Entry blocks */}
                {dayEntries.map(entry => {
                  const startMins = timeToMinutes(entry.start_time);
                  const endMins = timeToMinutes(entry.end_time);
                  const top = ((startMins - START_HOUR * 60) / 60) * HOUR_HEIGHT;
                  const height = Math.max(20, ((endMins - startMins) / 60) * HOUR_HEIGHT);

                  return (
                    <EntryBlock
                      key={entry.id}
                      entry={entry}
                      variant="week"
                      onClick={onEntryClick}
                      dimmed={!!projectFilter && entry.project_id !== projectFilter}
                      style={{ top, height }}
                    />
                  );
                })}
              </div>
            );
          })}

          {/* Current time indicator */}
          <div
            ref={nowLineRef}
            style={{
              position: 'absolute',
              left: 56, right: 0,
              height: 2,
              background: 'var(--color-danger)',
              zIndex: 10,
              pointerEvents: 'none',
            }}
          >
            <div style={{
              position: 'absolute', left: -4, top: -4,
              width: 10, height: 10, borderRadius: '50%',
              background: 'var(--color-danger)',
            }} />
          </div>
        </div>
      </div>
    </div>
  );
}
