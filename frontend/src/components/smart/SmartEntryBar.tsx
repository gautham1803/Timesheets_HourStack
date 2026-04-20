import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, ArrowRight, CheckCircle2, AlertTriangle, X, Clock, Calendar, FileText, Check, Zap } from 'lucide-react';
import { parseSmartEntry, type ParsedEntry } from '@/lib/smartParser';
import { useProjects } from '@/hooks/useProjects';
import { useCreateEntry, useEntries } from '@/hooks/useEntries';
import { formatHours, toISODate } from '@/lib/utils';
import { showToast } from '@/components/ui/Toast';
import gsap from 'gsap';

export function SmartEntryBar() {
  const [input, setInput] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [parsedItems, setParsedItems] = useState<(ParsedEntry & { id: string })[]>([]);
  const [clarifyingId, setClarifyingId] = useState<string | null>(null);
  
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const cardsRef = useRef<HTMLDivElement>(null);
  const { data: projects = [] } = useProjects();
  const createEntry = useCreateEntry();
  
  const today = new Date();
  const startDay = new Date();
  startDay.setDate(today.getDate() - 7);
  const { data: allEntries = [] } = useEntries(toISODate(startDay), toISODate(today));

  // Command K Shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleParse = () => {
    if (!input.trim()) return;
    try {
      const results = parseSmartEntry(input, projects, allEntries);
      const withIds = results.map(r => ({ ...r, id: Math.random().toString(36).substring(7) }));
      setParsedItems(prev => [...prev, ...withIds]);
      setInput('');
      
      // Animate new cards in
      requestAnimationFrame(() => {
        if (cardsRef.current) {
          const newCards = cardsRef.current.querySelectorAll('.smart-card:not(.animated)');
          gsap.fromTo(newCards,
            { y: 20, opacity: 0, scale: 0.97 },
            { y: 0, opacity: 1, scale: 1, duration: 0.3, stagger: 0.05, ease: 'power2.out' }
          );
          newCards.forEach(c => c.classList.add('animated'));
        }
      });
      
      const needsClarification = withIds.find(r => r.confidence.duration === 'low');
      if (needsClarification) {
        setClarifyingId(needsClarification.id);
      }
    } catch (err) {
      showToast('Could not parse entry', 'error');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleParse();
    }
    if (e.key === 'Escape') {
      setInput('');
      inputRef.current?.blur();
    }
  };

  const removeCard = (id: string) => {
    setParsedItems(prev => prev.filter(p => p.id !== id));
    if (clarifyingId === id) setClarifyingId(null);
  };

  const handleSaveAll = async () => {
    let successCount = 0;
    for (const item of parsedItems) {
      if (!item.projectId) {
        showToast(`Cannot save: No project specified for "${item.notes}"`, 'error');
        continue;
      }
      const project = projects.find((p: any) => p.id === item.projectId);
      const taskId = item.taskId || project?.tasks?.[0]?.id;
      
      if (!taskId) {
        showToast(`Project ${item.projectName || 'selected'} has no tasks.`, 'error');
        continue;
      }

      try {
        await createEntry.mutateAsync({
          task_id: taskId,
          date: item.date,
          start_time: item.startTime,
          end_time: item.endTime,
          note: item.notes || 'Smart Entry',
        });
        successCount++;
        removeCard(item.id);
      } catch {
        showToast('Failed to save some entries', 'error');
      }
    }
    if (successCount > 0) {
      showToast(`Saved ${successCount} entries!`, 'success');
    }
  };

  const handleTimeChange = (id: string, field: 'startTime' | 'endTime', newVal: string) => {
    setParsedItems(prev => prev.map(p => {
      if (p.id !== id) return p;
      const updated = { ...p, [field]: newVal };
      try {
        const [sh, sm] = updated.startTime.split(':').map(Number);
        const [eh, em] = updated.endTime.split(':').map(Number);
        let diff = (eh * 60 + em) - (sh * 60 + sm);
        if (diff < 0) diff += 24 * 60;
        if (!isNaN(diff)) updated.durationMinutes = diff;
      } catch (e) {}
      updated.confidence.timeAssumed = false;
      return updated;
    }));
  };

  const handleItemChange = (id: string, updates: Partial<ParsedEntry>) => {
    setParsedItems(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p));
  };

  return (
    <div style={{ marginBottom: 24 }}>
      {/* Input Bar */}
      <div style={{ position: 'relative', zIndex: 10 }}>
        {/* Glow effect behind */}
        <div style={{
          position: 'absolute', top: -3, left: -3, right: -3, bottom: -3,
          background: 'linear-gradient(135deg, var(--color-accent), var(--color-accent-secondary))',
          borderRadius: 'var(--radius-lg)', zIndex: -1,
          opacity: isFocused ? 0.6 : 0, transition: 'opacity 0.3s ease',
          filter: 'blur(12px)',
        }} />
        {/* Border gradient */}
        <div style={{
          position: 'absolute', top: -1, left: -1, right: -1, bottom: -1,
          background: 'linear-gradient(135deg, var(--color-accent), var(--color-accent-secondary))',
          borderRadius: 'calc(var(--radius-lg) - 1px)', zIndex: -1,
          opacity: isFocused ? 1 : 0.15, transition: 'opacity 0.3s ease',
        }} />
        
        <div style={{
          background: 'var(--color-surface)',
          borderRadius: 'var(--radius-lg)',
          padding: '14px 18px',
          display: 'flex', gap: 12, alignItems: 'flex-start',
          backdropFilter: 'blur(20px)',
        }}>
          <div style={{
            width: 34, height: 34, borderRadius: 10, flexShrink: 0,
            background: 'linear-gradient(135deg, var(--color-accent), var(--color-accent-secondary))',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 2px 10px rgba(16, 185, 129, 0.25)',
          }}>
            <Zap size={16} color="#fff" strokeWidth={2.5} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{
              fontSize: 10, fontWeight: 700, marginBottom: 4, textTransform: 'uppercase',
              letterSpacing: '0.08em',
              background: 'linear-gradient(135deg, var(--color-accent), var(--color-accent-secondary))',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            }}>
              Smart Entry · Ctrl+K
            </div>
            <textarea
              ref={inputRef}
              className="text-body"
              style={{
                width: '100%', background: 'transparent', border: 'none', outline: 'none',
                resize: 'none', minHeight: 24, padding: 0, margin: 0, color: 'var(--color-primary)',
                fontFamily: 'var(--font-sans)',
              }}
              placeholder="e.g. 2h on Frontend Development yesterday"
              value={input}
              onChange={e => setInput(e.target.value)}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              onKeyDown={handleKeyDown}
              rows={Math.max(1, input.split('\n').length)}
            />
          </div>
          <button 
            onClick={handleParse}
            style={{
              background: input.trim()
                ? 'linear-gradient(135deg, var(--color-accent), var(--color-accent-secondary))'
                : 'var(--color-border)',
              color: input.trim() ? '#fff' : 'var(--color-secondary)',
              border: 'none', borderRadius: 10, width: 38, height: 38,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: input.trim() ? 'pointer' : 'default',
              transition: 'all 0.2s ease', flexShrink: 0,
              boxShadow: input.trim() ? '0 2px 12px rgba(16, 185, 129, 0.3)' : 'none',
            }}
          >
            <ArrowRight size={18} strokeWidth={2.5} />
          </button>
        </div>
      </div>

      {/* Preview Cards Area */}
      {parsedItems.length > 0 && (
        <div ref={cardsRef} style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {parsedItems.map(item => (
            <div key={item.id} className="smart-card" style={{
              background: 'var(--color-surface)', borderRadius: 'var(--radius-md)',
              border: '1px solid var(--color-border)',
              borderLeft: `4px solid ${item.projectColor || 'var(--color-accent)'}`,
              padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12,
              position: 'relative', overflow: 'hidden',
              backdropFilter: 'blur(16px)',
              boxShadow: 'var(--shadow-card)',
            }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, rowGap: 10 }}>
                  
                  {/* Project Tag */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {item.confidence.project === 'high' ? (
                       <CheckCircle2 size={14} color="var(--color-success)" />
                    ) : (
                       <AlertTriangle size={14} color={item.projectId ? "var(--color-warning)" : "var(--color-danger)"} />
                    )}
                    <select
                      value={item.projectId || ''}
                      onChange={(e) => {
                        const proj = projects.find((p: any) => p.id === e.target.value);
                        handleItemChange(item.id, { 
                          projectId: proj?.id || null, 
                          projectName: proj?.name || null, 
                          projectColor: proj?.color || null 
                        });
                      }}
                      style={{ 
                        fontSize: 13, fontWeight: 600, color: item.projectId ? 'var(--color-primary)' : 'var(--color-danger)',
                        background: 'transparent', border: '1px solid transparent', outline: 'none', cursor: 'pointer',
                        padding: '3px 6px', borderRadius: 6, appearance: 'auto',
                      }}
                    >
                      <option value="" disabled>Select Project</option>
                      {projects.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </div>

                  {/* Task Tag */}
                  {(item.projectId || item.taskId) && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      {item.confidence.task === 'high' ? (
                         <CheckCircle2 size={14} color="var(--color-success)" />
                      ) : (
                         <AlertTriangle size={14} color={item.taskId ? "var(--color-warning)" : "var(--color-danger)"} />
                      )}
                      <select
                        value={item.taskId || ''}
                        onChange={(e) => {
                          const proj = projects.find((p: any) => p.id === item.projectId);
                          const tsk = proj?.tasks?.find((t: any) => t.id === e.target.value);
                          handleItemChange(item.id, { 
                            taskId: tsk?.id || null, 
                            taskName: tsk?.name || null
                          });
                        }}
                        style={{ 
                          fontSize: 13, fontWeight: 600, color: item.taskId ? 'var(--color-primary)' : 'var(--color-danger)',
                          background: 'transparent', border: '1px solid transparent', outline: 'none', cursor: 'pointer',
                          padding: '3px 6px', borderRadius: 6, appearance: 'auto',
                        }}
                      >
                        <option value="" disabled>Select Task</option>
                        {projects
                          .find((p: any) => p.id === item.projectId)?.tasks
                          ?.map((t: any) => <option key={t.id} value={t.id}>{t.name}</option>)}
                      </select>
                    </div>
                  )}

                  {/* Duration & Time Tag */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Clock size={14} color={item.confidence.timeAssumed ? "var(--color-warning)" : (item.confidence.duration === 'high' ? "var(--color-success)" : "var(--color-warning)")} />
                    <div style={{
                      display: 'flex', flexDirection: 'column',
                      background: item.confidence.timeAssumed ? 'color-mix(in srgb, var(--color-warning) 8%, transparent)' : 'transparent',
                      padding: item.confidence.timeAssumed ? '4px 10px' : '0 4px',
                      borderRadius: 8,
                      border: item.confidence.timeAssumed ? '1px solid color-mix(in srgb, var(--color-warning) 20%, transparent)' : '1px solid transparent',
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 13, fontWeight: 600 }}>
                        {formatHours(item.durationMinutes / 60)} 
                        <span style={{ fontWeight: 400, opacity: 0.6 }}>(</span>
                        <input type="time" value={item.startTime} onChange={e => handleTimeChange(item.id, 'startTime', e.target.value)}
                          style={{ background: 'transparent', border: '1px solid transparent', borderRadius: 6, color: 'inherit', fontWeight: 600, outline: 'none', cursor: 'pointer', padding: '0 2px' }} />
                        <span style={{ fontWeight: 400, opacity: 0.6 }}> – </span>
                        <input type="time" value={item.endTime} onChange={e => handleTimeChange(item.id, 'endTime', e.target.value)}
                          style={{ background: 'transparent', border: '1px solid transparent', borderRadius: 6, color: 'inherit', fontWeight: 600, outline: 'none', cursor: 'pointer', padding: '0 2px' }} />
                        <span style={{ fontWeight: 400, opacity: 0.6 }}>)</span>
                      </div>
                      {item.confidence.timeAssumed && (
                        <div style={{ fontSize: 10, color: 'var(--color-warning)', fontWeight: 500, marginTop: 2 }}>
                          Assumed — tap to adjust
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Date Tag */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Calendar size={14} color={item.confidence.date === 'high' ? "var(--color-success)" : "var(--color-warning)"} />
                    <input type="date" value={item.date} onChange={e => handleItemChange(item.id, { date: e.target.value })}
                      style={{ fontSize: 13, fontWeight: 500, background: 'transparent', border: '1px solid transparent', padding: '3px 6px', borderRadius: 6, color: 'inherit', outline: 'none', cursor: 'pointer' }} />
                  </div>
                  
                </div>
                
                <button onClick={() => removeCard(item.id)} style={{
                  background: 'transparent', border: 'none', color: 'var(--color-secondary)',
                  cursor: 'pointer', padding: 6, borderRadius: 8, transition: 'all 0.15s',
                }}
                onMouseEnter={e => { e.currentTarget.style.background = 'color-mix(in srgb, var(--color-danger) 10%, transparent)'; e.currentTarget.style.color = 'var(--color-danger)'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--color-secondary)'; }}
                >
                  <X size={16} />
                </button>
              </div>

              {/* Notes Section */}
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                <FileText size={14} style={{ marginTop: 10, flexShrink: 0, color: 'var(--color-secondary)' }} />
                <textarea
                  value={item.notes}
                  onChange={e => handleItemChange(item.id, { notes: e.target.value })}
                  placeholder="Add notes..."
                  rows={1}
                  style={{ 
                    fontSize: 13, 
                    background: 'color-mix(in srgb, var(--color-surface) 50%, var(--color-background))', 
                    border: '1px solid var(--color-border)', outline: 'none', 
                    color: 'var(--color-primary)', flex: 1, resize: 'vertical', padding: '8px 14px', margin: 0,
                    minHeight: 38, borderRadius: 'var(--radius-sm)', transition: 'border-color 0.2s, box-shadow 0.2s',
                    fontFamily: 'var(--font-sans)',
                  }}
                  onFocus={(e) => { e.target.style.borderColor = 'var(--color-accent)'; e.target.style.boxShadow = '0 0 0 3px rgba(16, 185, 129, 0.1)'; }}
                  onBlur={(e) => { e.target.style.borderColor = 'var(--color-border)'; e.target.style.boxShadow = 'none'; }}
                  onInput={(e) => {
                    const target = e.target as HTMLTextAreaElement;
                    target.style.height = 'auto';
                    target.style.height = `${target.scrollHeight}px`;
                  }}
                />
              </div>
              
              {/* Clarification Chat */}
              {clarifyingId === item.id && (
                <div style={{
                  marginTop: 4, padding: '10px 14px',
                  background: 'color-mix(in srgb, var(--color-accent-secondary) 6%, transparent)',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid color-mix(in srgb, var(--color-accent-secondary) 15%, transparent)',
                  display: 'flex', alignItems: 'center', gap: 12,
                }}>
                  🤖 <span style={{ fontSize: 13, color: 'var(--color-accent-secondary)', fontWeight: 500 }}>I inferred this was 1 hour. Did I get the duration right?</span>
                  <button className="btn" style={{ height: 28, fontSize: 11, padding: '0 14px' }} onClick={() => setClarifyingId(null)}>Looks Good</button>
                </div>
              )}
            </div>
          ))}
          
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
            <button className="btn btn-primary" onClick={handleSaveAll} disabled={createEntry.isPending || !!clarifyingId} style={{ gap: 6, padding: '0 20px' }}>
              <Check size={16} /> Save All Entries
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
