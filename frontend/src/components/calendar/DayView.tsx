import React, { useMemo, useEffect, useRef } from 'react';
import { ChevronLeft } from 'lucide-react';
import { type TimeEntry } from '@/hooks/useEntries';
import { toISODate } from '@/lib/utils';
import { EntryBlock } from './EntryBlock';

interface Props {
  date: Date;
  entries: TimeEntry[];
  projectFilter: string | null;
  onBack: () => void;
  onEntryClick: (entry: TimeEntry) => void;
  onAddEntry: (date: string) => void;
  dailyTarget?: number;
}

const HOUR_HEIGHT = 64;
const START_HOUR = 6;
const END_HOUR = 22;
const TOTAL_HOURS = END_HOUR - START_HOUR;

function timeToMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + (m || 0);
}

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAY_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function DayView({
  date, entries, projectFilter,
  onBack, onEntryClick, onAddEntry, dailyTarget = 8,
}: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const nowLineRef = useRef<HTMLDivElement>(null);

  const dateStr = toISODate(date);
  const todayStr = toISODate(new Date());
  const isToday = dateStr === todayStr;

  const dayEntries = useMemo(() => {
    return entries.filter(e => e.date === dateStr);
  }, [entries, dateStr]);

  const totalMins = dayEntries.reduce((s, e) => s + e.duration_minutes, 0);
  const totalHrs = totalMins / 60;

  useEffect(() => {
    if (scrollRef.current) {
      const now = new Date();
      const scrollTo = Math.max(0, (now.getHours() - START_HOUR - 1) * HOUR_HEIGHT);
      scrollRef.current.scrollTop = scrollTo;
    }
  }, []);

  useEffect(() => {
    const update = () => {
      if (nowLineRef.current) {
        const now = new Date();
        const mins = now.getHours() * 60 + now.getMinutes();
        const offset = ((mins - START_HOUR * 60) / 60) * HOUR_HEIGHT;
        nowLineRef.current.style.top = `${offset}px`;
        nowLineRef.current.style.display = isToday && mins >= START_HOUR * 60 && mins <= END_HOUR * 60 ? 'block' : 'none';
      }
    };
    update();
    const interval = setInterval(update, 60000);
    return () => clearInterval(interval);
  }, [isToday]);

  const hours = Array.from({ length: TOTAL_HOURS }, (_, i) => START_HOUR + i);

  return (
    <div className="card" style={{ flex: 1, padding: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Day header */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 12,
        padding: '14px 20px', borderBottom: '1px solid var(--color-border)',
        flexShrink: 0,
      }}>
        <button
          onClick={onBack}
          className="btn"
          style={{ height: 32, gap: 4, padding: '0 10px' }}
        >
          <ChevronLeft size={14} /> Back
        </button>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 18, fontWeight: 700 }}>
            {DAY_FULL[date.getDay()]}, {MONTH_NAMES[date.getMonth()]} {date.getDate()}
          </div>
          <div style={{ fontSize: 12, color: 'var(--color-secondary)', marginTop: 2 }}>
            {totalHrs.toFixed(1)}h logged · {Math.max(0, dailyTarget - totalHrs).toFixed(1)}h remaining
          </div>
        </div>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
        }}>
          {/* Progress bar */}
          <div style={{ width: 120, height: 6, borderRadius: 3, background: 'var(--color-border)', overflow: 'hidden' }}>
            <div style={{
              width: `${Math.min(100, (totalHrs / dailyTarget) * 100)}%`,
              height: '100%', borderRadius: 3,
              background: totalHrs >= dailyTarget ? 'var(--color-success)' : totalHrs >= dailyTarget * 0.5 ? 'var(--color-warning)' : 'var(--color-danger)',
              transition: 'width 0.3s',
            }} />
          </div>
          <span style={{
            fontSize: 13, fontWeight: 700,
            color: totalHrs >= dailyTarget ? 'var(--color-success)' : 'var(--color-secondary)',
          }}>
            {totalHrs.toFixed(1)}h / {dailyTarget}h
          </span>
        </div>
      </div>

      {/* Time grid */}
      <div ref={scrollRef} style={{ flex: 1, overflowY: 'auto', position: 'relative' }}>
        <div style={{ display: 'flex', position: 'relative', minHeight: TOTAL_HOURS * HOUR_HEIGHT }}>
          {/* Time gutter */}
          <div style={{ width: 70, flexShrink: 0, borderRight: '1px solid var(--color-border)', position: 'relative' }}>
            {hours.map(h => (
              <div key={h} style={{
                position: 'absolute',
                top: (h - START_HOUR) * HOUR_HEIGHT,
                right: 10,
                fontSize: 12,
                fontWeight: 500,
                color: 'var(--color-secondary)',
                transform: 'translateY(-50%)',
                fontFamily: 'var(--font-mono)',
              }}>
                {h.toString().padStart(2, '0')}:00
              </div>
            ))}
          </div>

          {/* Single day column */}
          <div
            style={{
              flex: 1, position: 'relative',
              background: isToday ? 'color-mix(in srgb, var(--color-success) 4%, var(--color-surface))' : 'transparent',
            }}
            onClick={() => onAddEntry(dateStr)}
          >
            {hours.map(h => (
              <div key={h} style={{
                position: 'absolute',
                top: (h - START_HOUR) * HOUR_HEIGHT,
                left: 0, right: 0,
                borderTop: '1px solid var(--color-border)',
              }} />
            ))}

            {dayEntries.map(entry => {
              const startMins = timeToMinutes(entry.start_time);
              const endMins = timeToMinutes(entry.end_time);
              const top = ((startMins - START_HOUR * 60) / 60) * HOUR_HEIGHT;
              const height = Math.max(24, ((endMins - startMins) / 60) * HOUR_HEIGHT);

              return (
                <EntryBlock
                  key={entry.id}
                  entry={entry}
                  variant="day"
                  onClick={onEntryClick}
                  dimmed={!!projectFilter && entry.project_id !== projectFilter}
                  style={{ top, height, left: 8, right: 8 }}
                />
              );
            })}
          </div>

          {/* Current time indicator */}
          {isToday && (
            <div
              ref={nowLineRef}
              style={{
                position: 'absolute', left: 66, right: 0,
                height: 2, background: 'var(--color-danger)',
                zIndex: 10, pointerEvents: 'none',
              }}
            >
              <div style={{
                position: 'absolute', left: -4, top: -4,
                width: 10, height: 10, borderRadius: '50%',
                background: 'var(--color-danger)',
              }} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
