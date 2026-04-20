import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { useEntries, type TimeEntry } from '@/hooks/useEntries';
import { useProjects } from '@/hooks/useProjects';
import { toISODate, getWeekStart } from '@/lib/utils';
import { LogTimeModal } from '@/components/weekly/LogTimeModal';
import { CalendarToolbar } from '@/components/calendar/CalendarToolbar';
import { CalendarSidebar } from '@/components/calendar/CalendarSidebar';
import { MonthView } from '@/components/calendar/MonthView';
import { WeekView } from '@/components/calendar/WeekView';
import { DayView } from '@/components/calendar/DayView';

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function getWeekStartDate(d: Date): Date {
  const date = new Date(d);
  const day = date.getDay();
  const diff = day === 0 ? 6 : day - 1;
  date.setDate(date.getDate() - diff);
  date.setHours(0, 0, 0, 0);
  return date;
}

function formatWeekRange(ws: Date): string {
  const we = new Date(ws);
  we.setDate(we.getDate() + 6);
  const opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
  const startStr = ws.toLocaleDateString('en-US', opts);
  const endStr = we.toLocaleDateString('en-US', { ...opts, year: 'numeric' });
  return `${startStr} – ${endStr}`;
}

function formatDayTitle(d: Date): string {
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return `${dayNames[d.getDay()]}, ${MONTH_NAMES[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

export default function CalendarView() {
  const [viewMode, setViewMode] = useState<'month' | 'week' | 'day'>('week');
  const [prevViewMode, setPrevViewMode] = useState<'month' | 'week'>('week');
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());
  const [projectFilter, setProjectFilter] = useState<string | null>(null);

  const [showLogModal, setShowLogModal] = useState(false);
  const [editEntry, setEditEntry] = useState<TimeEntry | null>(null);
  const [logDefaultDate, setLogDefaultDate] = useState<string>(toISODate(new Date()));

  // Transition animation state
  const [transitioning, setTransitioning] = useState(false);
  const [slideDir, setSlideDir] = useState<'left' | 'right'>('left');

  // Compute visible date ranges for API queries
  const { startStr, endStr } = useMemo(() => {
    if (viewMode === 'month') {
      const first = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
      const dow = first.getDay();
      const offset = dow === 0 ? 6 : dow - 1;
      const start = new Date(first);
      start.setDate(start.getDate() - offset);
      const end = new Date(start);
      end.setDate(end.getDate() + 41);
      return { startStr: toISODate(start), endStr: toISODate(end) };
    } else if (viewMode === 'week') {
      const ws = getWeekStartDate(currentDate);
      const we = new Date(ws);
      we.setDate(we.getDate() + 6);
      return { startStr: toISODate(ws), endStr: toISODate(we) };
    } else {
      // Day view
      return { startStr: toISODate(selectedDate), endStr: toISODate(selectedDate) };
    }
  }, [viewMode, currentDate, selectedDate]);

  const { data: entries = [], isLoading } = useEntries(startStr, endStr);
  const { data: projects = [] } = useProjects();

  // Navigation
  const navigate = useCallback((dir: -1 | 1) => {
    setSlideDir(dir === 1 ? 'left' : 'right');
    setTransitioning(true);
    setTimeout(() => setTransitioning(false), 250);

    setCurrentDate(prev => {
      const next = new Date(prev);
      if (viewMode === 'month') {
        next.setMonth(next.getMonth() + dir);
      } else if (viewMode === 'week') {
        next.setDate(next.getDate() + dir * 7);
      } else {
        next.setDate(next.getDate() + dir);
        setSelectedDate(new Date(next));
      }
      return next;
    });
  }, [viewMode]);

  const goToToday = useCallback(() => {
    const now = new Date();
    setCurrentDate(now);
    setSelectedDate(now);
  }, []);

  const handleViewChange = useCallback((mode: 'month' | 'week' | 'day') => {
    if (mode !== 'day') setPrevViewMode(mode);
    setViewMode(mode);
  }, []);

  const handleDayClick = useCallback((date: Date) => {
    setPrevViewMode(viewMode === 'day' ? prevViewMode : viewMode as 'month' | 'week');
    setSelectedDate(date);
    setCurrentDate(date);
    setViewMode('day');
  }, [viewMode, prevViewMode]);

  const handleBackFromDay = useCallback(() => {
    setViewMode(prevViewMode);
  }, [prevViewMode]);

  const handleEntryClick = useCallback((entry: TimeEntry) => {
    setEditEntry(entry);
  }, []);

  const handleAddEntry = useCallback((dateStr: string) => {
    setLogDefaultDate(dateStr);
    setShowLogModal(true);
  }, []);

  const handleLogTime = useCallback(() => {
    setLogDefaultDate(toISODate(selectedDate || new Date()));
    setShowLogModal(true);
  }, [selectedDate]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      // Don't trigger if typing in an input
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      switch (e.key.toLowerCase()) {
        case 'm': handleViewChange('month'); break;
        case 'w': handleViewChange('week'); break;
        case 'd': handleViewChange('day'); break;
        case 't': goToToday(); break;
        case 'n': handleLogTime(); break;
        case 'arrowleft': navigate(-1); break;
        case 'arrowright': navigate(1); break;
        case 'escape':
          setShowLogModal(false);
          setEditEntry(null);
          break;
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [handleViewChange, goToToday, handleLogTime, navigate]);

  // Title
  const title = useMemo(() => {
    if (viewMode === 'month') {
      return `${MONTH_NAMES[currentDate.getMonth()]} ${currentDate.getFullYear()}`;
    } else if (viewMode === 'week') {
      return formatWeekRange(getWeekStartDate(currentDate));
    } else {
      return formatDayTitle(selectedDate);
    }
  }, [viewMode, currentDate, selectedDate]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 120px)', minHeight: 0 }}>
      {/* Toolbar */}
      <CalendarToolbar
        viewMode={viewMode}
        onViewChange={handleViewChange}
        title={title}
        onPrev={() => navigate(-1)}
        onNext={() => navigate(1)}
        onToday={goToToday}
        onLogTime={handleLogTime}
      />

      {/* Main area: sidebar + calendar */}
      <div style={{ display: 'flex', gap: 20, flex: 1, minHeight: 0 }}>
        {/* Sidebar */}
        <CalendarSidebar
          projects={projects}
          entries={entries}
          projectFilter={projectFilter}
          onProjectFilter={setProjectFilter}
        />

        {/* Calendar content with transition */}
        <div style={{
          flex: 1, minWidth: 0, position: 'relative',
          opacity: transitioning ? 0.6 : 1,
          transform: transitioning
            ? `translateX(${slideDir === 'left' ? '-10px' : '10px'})`
            : 'translateX(0)',
          transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
        }}>
          {isLoading && (
            <div style={{
              position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: 'color-mix(in srgb, var(--color-background) 80%, transparent)',
              zIndex: 5, borderRadius: 'var(--radius-md)',
            }}>
              <div style={{ fontSize: 14, color: 'var(--color-secondary)', fontWeight: 500 }}>Loading...</div>
            </div>
          )}

          {viewMode === 'month' && (
            <MonthView
              currentDate={currentDate}
              entries={entries}
              projectFilter={projectFilter}
              onDayClick={handleDayClick}
              onEntryClick={handleEntryClick}
              onAddEntry={handleAddEntry}
            />
          )}

          {viewMode === 'week' && (
            <WeekView
              weekStart={getWeekStartDate(currentDate)}
              entries={entries}
              projectFilter={projectFilter}
              onDayClick={handleDayClick}
              onEntryClick={handleEntryClick}
              onAddEntry={handleAddEntry}
            />
          )}

          {viewMode === 'day' && (
            <DayView
              date={selectedDate}
              entries={entries}
              projectFilter={projectFilter}
              onBack={handleBackFromDay}
              onEntryClick={handleEntryClick}
              onAddEntry={handleAddEntry}
            />
          )}
        </div>
      </div>

      {/* Log Time Modal */}
      {(showLogModal || editEntry) && (
        <LogTimeModal
          editEntry={editEntry || undefined}
          onClose={() => {
            setShowLogModal(false);
            setEditEntry(null);
          }}
          defaultDate={editEntry?.date || logDefaultDate}
        />
      )}
    </div>
  );
}
