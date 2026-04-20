import React, { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, PersonStanding, ChevronDown } from 'lucide-react';
import { useEntries } from '@/hooks/useEntries';
import { toISODate } from '@/lib/utils';

export default function WorkingTimes() {
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [showMatrix, setShowMatrix] = useState(true);
  
  // Fetch entire year
  const startDateStr = toISODate(new Date(selectedYear, 0, 1, 12));
  const endDateStr = toISODate(new Date(selectedYear, 11, 31, 12));
  const { data: entries = [], isLoading } = useEntries(startDateStr, endDateStr);

  // Group entries by month and by exact date
  const { monthlyTotals, grandTotal, entriesByDate } = useMemo(() => {
    const totals = Array(12).fill(0);
    const byDate: Record<string, number> = {};
    let grand = 0;

    entries.forEach(e => {
      const d = new Date(e.date);
      const m = d.getMonth(); // 0-11
      const mins = e.duration_minutes;
      
      totals[m] += mins;
      grand += mins;
      
      const dateStr = toISODate(d);
      byDate[dateStr] = (byDate[dateStr] || 0) + mins;
    });

    return { monthlyTotals: totals, grandTotal: grand, entriesByDate: byDate };
  }, [entries]);

  const monthNames = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"];

  // Helper formatter: 67h 48m -> "67:48", prefaced w/ "+" if positive
  const formatHMM = (mins: number, allowPlus = false) => {
    if (mins === 0) return "0:00";
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    const str = `${h}:${m.toString().padStart(2, '0')}`;
    return allowPlus && mins > 0 ? `+${str}` : str;
  };

  const getColor = (mins: number) => {
    if (mins === 0) return 'inherit'; // usually white/gray
    return '#16A34A'; // green for positive worked hours
  };

  const getCellBg = (mins: number) => {
     if (mins === 0) return 'transparent';
     return 'color-mix(in srgb, var(--color-accent) 20%, transparent)'; // purple tint box
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <h1 className="text-h1">Working hours</h1>
      </div>

      <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', background: 'var(--color-bg)', borderRadius: 6, border: '1px solid var(--color-border)' }}>
          <button onClick={() => setSelectedYear(y => y - 1)} className="btn-ghost" style={{ border: 'none', padding: '6px 12px', borderRight: '1px solid var(--color-border)', borderRadius: '6px 0 0 6px' }}>
            <ChevronLeft size={16} />
          </button>
          <button className="btn-ghost" style={{ border: 'none', padding: '6px 16px', borderRadius: 0, fontWeight: 500, fontSize: 13 }}>
            {selectedYear}
            <ChevronDown size={14} style={{ display: 'inline-block', marginLeft: 4, verticalAlign: 'middle' }} />
          </button>
          <button onClick={() => setSelectedYear(y => y + 1)} className="btn-ghost" style={{ border: 'none', padding: '6px 12px', borderLeft: '1px solid var(--color-border)', borderRadius: '0 6px 6px 0' }}>
            <ChevronRight size={16} />
          </button>
        </div>
        
        <button className="btn" style={{ background: 'var(--color-bg)' }}>
           <PersonStanding size={18} />
        </button>
      </div>

      <div style={{ padding: '16px', background: '#3B82F6', color: '#fff', borderRadius: 4, fontSize: 13, marginBottom: 24 }}>
        No target hours have been configured for this user in the employment contract settings.
      </div>

      {isLoading ? (
        <div style={{ padding: 48, textAlign: 'center', color: 'var(--color-secondary)' }}>Loading data...</div>
      ) : (
        <>
          {/* Summary Block */}
          <div className="card" style={{ padding: 0, overflowX: 'auto', marginBottom: 24 }}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--color-border)' }}>
               <h2 style={{ fontSize: 15, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 12 }}>
                 Summary 
                 <span style={{ color: '#16A34A', fontWeight: 500, fontSize: 13 }}>
                   {formatHMM(grandTotal, true)}
                 </span>
               </h2>
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'right', fontSize: 12, minWidth: 900 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid color-mix(in srgb, var(--color-border) 40%, transparent)' }}>
                  <th style={{ padding: '12px 24px', textAlign: 'left', fontWeight: 600, color: 'var(--color-secondary)' }}></th>
                  <th style={{ padding: '12px 16px', fontWeight: 600 }}>TOTAL</th>
                  {monthNames.map(m => (
                    <th key={m} style={{ padding: '12px 8px', fontWeight: 600, color: 'var(--color-secondary)' }}>{m}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr style={{ borderBottom: '1px solid color-mix(in srgb, var(--color-border) 40%, transparent)' }}>
                  <td style={{ padding: '16px 24px', textAlign: 'left', fontWeight: 500 }}>Working hours</td>
                  <td style={{ padding: '16px 16px', fontWeight: 700 }}>{formatHMM(grandTotal)}</td>
                  {monthlyTotals.map((tot, i) => (
                    <td key={i} style={{ padding: '16px 8px', color: getColor(tot) }}>{formatHMM(tot, true)}</td>
                  ))}
                </tr>
                <tr style={{ borderBottom: '1px solid color-mix(in srgb, var(--color-border) 40%, transparent)' }}>
                  <td style={{ padding: '16px 24px', textAlign: 'left', fontWeight: 500 }}>Manual reservations</td>
                  <td style={{ padding: '16px 16px', fontWeight: 700 }}>0:00</td>
                  {monthNames.map((m, i) => (
                    <td key={i} style={{ padding: '16px 8px' }}>0:00</td>
                  ))}
                </tr>
                <tr style={{ background: 'color-mix(in srgb, var(--color-bg) 50%, transparent)' }}>
                  <td style={{ padding: '16px 24px', textAlign: 'left', fontWeight: 600 }}>Total</td>
                  <td style={{ padding: '16px 16px', fontWeight: 700, color: getColor(grandTotal) }}>{formatHMM(grandTotal, true)}</td>
                  {monthlyTotals.map((tot, i) => (
                    <td key={i} style={{ padding: '16px 8px', fontWeight: 600, color: getColor(tot) }}>{formatHMM(tot, true)}</td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>

          {/* Working Hours Month Matrix */}
          <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
            <div 
              style={{ padding: '20px 24px', borderBottom: '1px solid var(--color-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}
              onClick={() => setShowMatrix(!showMatrix)}
            >
               <h2 style={{ fontSize: 15, fontWeight: 600 }}>Working hours</h2>
               <ChevronDown size={18} style={{ transform: showMatrix ? 'rotate(180deg)' : 'none', transition: 'transform 150ms ease', color: 'var(--color-secondary)' }} />
            </div>

            {showMatrix && (
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'right', fontSize: 11, minWidth: 1200 }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <th style={{ padding: '12px 24px', textAlign: 'left', fontWeight: 600, color: 'var(--color-secondary)', width: 100 }}>MONTH</th>
                    <th style={{ padding: '12px 16px', fontWeight: 600, color: 'var(--color-secondary)', width: 80 }}>TOTAL</th>
                    <th style={{ padding: '12px 16px', fontWeight: 600, color: 'var(--color-secondary)', width: 100 }}>SCHEDULED<br/>TIMES</th>
                    <th style={{ padding: '12px 16px', fontWeight: 600, color: 'var(--color-secondary)', width: 90 }}>HOURS<br/>WORKED</th>
                    {Array.from({ length: 31 }).map((_, i) => (
                      <th key={i} style={{ padding: '12px 4px', fontWeight: 600, color: 'var(--color-secondary)', width: 34, textAlign: 'center' }}>
                        {(i + 1).toString().padStart(2, '0')}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {monthNames.map((m, mIdx) => {
                    const daysInMonth = new Date(selectedYear, mIdx + 1, 0).getDate();
                    
                    return (
                      <tr key={m} style={{ borderBottom: '1px solid color-mix(in srgb, var(--color-border) 40%, transparent)' }}>
                        <td style={{ padding: '16px 24px', textAlign: 'left', fontWeight: 500, color: 'var(--color-secondary)' }}>{m}</td>
                        <td style={{ padding: '16px 16px', fontWeight: 600, color: getColor(monthlyTotals[mIdx]) }}>{formatHMM(monthlyTotals[mIdx], true)}</td>
                        <td style={{ padding: '16px 16px' }}>0:00</td>
                        <td style={{ padding: '16px 16px', color: 'var(--color-secondary)' }}>{formatHMM(monthlyTotals[mIdx])}</td>
                        
                        {Array.from({ length: 31 }).map((_, dIdx) => {
                          const dateObj = new Date(selectedYear, mIdx, dIdx + 1, 12);
                          const isInvalid = dIdx + 1 > daysInMonth;
                          let blockUI = null;

                          if (isInvalid) {
                             blockUI = <div style={{ width: '100%', height: 28, background: 'color-mix(in srgb, var(--color-bg) 50%, transparent)' }} />;
                          } else {
                             const dateStr = toISODate(dateObj);
                             const mins = entriesByDate[dateStr] || 0;
                             
                             blockUI = (
                               <div style={{ 
                                  width: '100%', height: 28, 
                                  background: getCellBg(mins),
                                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                                  color: getColor(mins),
                                  borderRadius: 2
                               }}>
                                 {mins > 0 ? formatHMM(mins, true) : ''}
                               </div>
                             );
                          }

                          return (
                            <td key={dIdx} style={{ padding: '4px' }}>
                              {blockUI}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
}
