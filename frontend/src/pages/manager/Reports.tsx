import React, { useState, useMemo } from 'react';
import { Download, TrendingUp, Award, AlertTriangle, Printer, ChevronDown } from 'lucide-react';
import { useManagerReportSummary, useManagerUsers, useManagerProjects, type ManagerEntry, type ManagerUser } from '@/hooks/useManager';
import { formatHours } from '@/lib/utils';
import { printTimesheetPdf, buildTimesheetRows } from '@/components/ui/TimesheetDocument';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';

type RangeType = 'weekly' | 'monthly' | 'custom';

export default function Reports() {
  const [rangeType, setRangeType] = useState<RangeType>('monthly');
  const today = new Date();

  const getRange = () => {
    if (rangeType === 'weekly') {
      const ws = new Date(today);
      ws.setDate(today.getDate() - today.getDay() + (today.getDay() === 0 ? -6 : 1));
      const we = new Date(ws); we.setDate(ws.getDate() + 6);
      return [ws.toISOString().split('T')[0], we.toISOString().split('T')[0]];
    }
    if (rangeType === 'monthly') {
      const ms = new Date(today.getFullYear(), today.getMonth(), 1);
      const me = new Date(today.getFullYear(), today.getMonth() + 1, 0);
      return [ms.toISOString().split('T')[0], me.toISOString().split('T')[0]];
    }
    return [startDate, endDate];
  };

  const [startDate, setStartDate] = useState(() => {
    const ms = new Date(today.getFullYear(), today.getMonth(), 1);
    return ms.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => {
    const me = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    return me.toISOString().split('T')[0];
  });

  const [rangeStart, rangeEnd] = getRange();
  const { data: report, isLoading } = useManagerReportSummary(rangeStart, rangeEnd);
  const { data: users = [] } = useManagerUsers();
  const { data: projects = [] } = useManagerProjects();
  const entries = report?.entries || [];
  const leaves = report?.leaves || [];

  const employees = users.filter((u: ManagerUser) => u.role === 'employee');

  // Build the Employee × Project matrix
  const projectNames = useMemo(() => {
    const names = new Set<string>();
    entries.forEach((e: ManagerEntry) => { if (e.project_name) names.add(e.project_name); });
    return Array.from(names).sort();
  }, [entries]);

  const matrix = useMemo(() => {
    const map: Record<string, Record<string, number>> = {};
    employees.forEach((u: ManagerUser) => { map[u.id] = {}; projectNames.forEach(p => { map[u.id][p] = 0; }); });
    entries.forEach((e: ManagerEntry) => {
      if (map[e.user_id] && e.project_name) {
        map[e.user_id][e.project_name] = (map[e.user_id][e.project_name] || 0) + e.duration_minutes / 60;
      }
    });
    return map;
  }, [entries, employees, projectNames]);

  const memberTotals = employees.map((u: ManagerUser) => projectNames.reduce((s, p) => s + (matrix[u.id]?.[p] || 0), 0));
  const projectTotals = projectNames.map(p => employees.reduce((s: number, u: ManagerUser) => s + (matrix[u.id]?.[p] || 0), 0));
  const grandTotal = memberTotals.reduce((s, v) => s + v, 0);

  // Top contributors
  const topContributors = employees.map((u: ManagerUser, i: number) => ({ name: u.display_name, hours: memberTotals[i] })).sort((a, b) => b.hours - a.hours);

  const handleExport = (format: 'csv' | 'pdf_print' | 'pdf_download') => {
    if (format === 'csv') {
      let csv = 'Employee,' + projectNames.join(',') + ',Total\n';
      employees.forEach((u: ManagerUser, i: number) => {
        csv += u.display_name + ',' + projectNames.map(p => (matrix[u.id]?.[p] || 0).toFixed(1)).join(',') + ',' + memberTotals[i].toFixed(1) + '\n';
      });
      csv += 'Total,' + projectTotals.map(t => t.toFixed(1)).join(',') + ',' + grandTotal.toFixed(1) + '\n';
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = `report-${rangeStart}-to-${rangeEnd}.csv`; a.click();
      URL.revokeObjectURL(url);
    } else {
      printTimesheetPdf({
        employeeName: 'Team Summary',
        weekStartDate: new Date(rangeStart + 'T00:00:00'),
        rows: buildTimesheetRows(entries.slice(0, 50), new Date(rangeStart + 'T00:00:00')),
      }, format === 'pdf_print' ? 'print' : 'download');
    }
  };

  if (isLoading) return <div className="text-caption" style={{ padding: 48, textAlign: 'center' }}>Loading...</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="text-h1" style={{ marginBottom: 4 }}>Reports</h1>
          <p className="text-caption" style={{ margin: 0 }}>Analyze team hours and project allocation</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn" onClick={() => handleExport('csv')}><Download size={14} /> Export CSV</button>
          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <button className="btn" style={{ gap: 6 }}>
                <Download size={14} /> Export PDF <ChevronDown size={14} />
              </button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content align="end" sideOffset={8} style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: 6, minWidth: 160, boxShadow: 'var(--shadow-dropdown)', zIndex: 100 }}>
                <DropdownMenu.Item
                  style={{ padding: '8px 12px', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', borderRadius: 'var(--radius-sm)', outline: 'none' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--color-background)'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  onSelect={() => handleExport('pdf_print')}
                >
                  <Printer size={14} /> Print PDF
                </DropdownMenu.Item>
                <DropdownMenu.Item
                  style={{ padding: '8px 12px', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', borderRadius: 'var(--radius-sm)', outline: 'none' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--color-background)'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  onSelect={() => handleExport('pdf_download')}
                >
                  <Download size={14} /> Download PDF
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        </div>
      </div>

      {/* Date Range */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 24, alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: 4 }}>
          {(['weekly', 'monthly', 'custom'] as const).map(r => (
            <button key={r} className="btn" style={{
              background: rangeType === r ? 'var(--color-accent)' : 'transparent',
              color: rangeType === r ? '#fff' : 'var(--color-primary)',
              borderColor: rangeType === r ? 'var(--color-accent)' : 'var(--color-border)',
              textTransform: 'capitalize',
            }} onClick={() => setRangeType(r)}>{r}</button>
          ))}
        </div>
        {rangeType === 'custom' && (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input type="date" className="input" style={{ width: 150 }} value={startDate} onChange={e => setStartDate(e.target.value)} />
            <span style={{ color: 'var(--color-secondary)' }}>to</span>
            <input type="date" className="input" style={{ width: 150 }} value={endDate} onChange={e => setEndDate(e.target.value)} />
          </div>
        )}
      </div>

      {/* Matrix */}
      <div className="card" style={{ padding: 0, overflowX: 'auto', marginBottom: 24 }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--color-border)' }}>
          <h2 className="text-h2">Employee × Project Matrix</h2>
        </div>
        {projectNames.length === 0 ? (
          <div className="text-caption" style={{ padding: 32, textAlign: 'center' }}>No data for this period</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th style={{ paddingLeft: 20 }}>Employee</th>
                {projectNames.map(p => <th key={p} style={{ fontSize: 11, maxWidth: 120 }}>{p}</th>)}
                <th style={{ fontWeight: 700 }}>Total</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((u: ManagerUser, i: number) => (
                <tr key={u.id}>
                  <td style={{ paddingLeft: 20, fontWeight: 500 }}>{u.display_name}</td>
                  {projectNames.map(p => {
                    const h = matrix[u.id]?.[p] || 0;
                    return <td key={p} className="text-mono" style={{ fontSize: 13, color: h === 0 ? 'var(--color-secondary)' : 'var(--color-primary)' }}>{h > 0 ? `${h.toFixed(1)}h` : '—'}</td>;
                  })}
                  <td className="text-mono" style={{ fontWeight: 700, fontSize: 13 }}>{memberTotals[i].toFixed(1)}h</td>
                </tr>
              ))}
              <tr style={{ background: 'color-mix(in srgb, var(--color-border) 20%, transparent)' }}>
                <td style={{ paddingLeft: 20, fontWeight: 700 }}>Total</td>
                {projectTotals.map((t, i) => <td key={i} className="text-mono" style={{ fontWeight: 700, fontSize: 13 }}>{t.toFixed(1)}h</td>)}
                <td className="text-mono" style={{ fontWeight: 700, fontSize: 14, color: 'var(--color-accent)' }}>{grandTotal.toFixed(1)}h</td>
              </tr>
            </tbody>
          </table>
        )}
      </div>

      {/* Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        {/* Top Contributors */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
            <Award size={16} style={{ color: '#d97706' }} />
            <h2 className="text-h2" style={{ margin: 0 }}>Top Contributors</h2>
          </div>
          {topContributors.length === 0 ? (
            <div className="text-caption" style={{ textAlign: 'center', padding: 16 }}>No data</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {topContributors.map((c, i) => (
                <div key={c.name} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{
                    width: 22, height: 22, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 11, fontWeight: 700, flexShrink: 0,
                    background: i === 0 ? '#d97706' : i === 1 ? '#94a3b8' : 'var(--color-border)',
                    color: i < 2 ? '#fff' : 'var(--color-secondary)',
                  }}>{i + 1}</span>
                  <span style={{ flex: 1, fontSize: 13, fontWeight: 500 }}>{c.name}</span>
                  <span className="text-mono" style={{ fontSize: 13, fontWeight: 600 }}>{c.hours.toFixed(1)}h</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Project Budget Status */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
            <AlertTriangle size={16} style={{ color: '#ea580c' }} />
            <h2 className="text-h2" style={{ margin: 0 }}>Project Hours Summary</h2>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {projectNames.map((p, i) => (
              <div key={p} style={{ padding: 12, background: 'color-mix(in srgb, var(--color-border) 20%, transparent)', borderRadius: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                  <span style={{ fontWeight: 600 }}>{p}</span>
                  <span className="text-mono" style={{ fontWeight: 600 }}>{projectTotals[i].toFixed(1)}h</span>
                </div>
                <div style={{ height: 4, background: 'color-mix(in srgb, var(--color-border) 40%, transparent)', borderRadius: 2, overflow: 'hidden' }}>
                  <div style={{ height: '100%', borderRadius: 2, width: `${Math.min((projectTotals[i] / (grandTotal || 1)) * 100, 100)}%`, background: 'var(--color-accent)', transition: 'width 300ms ease' }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 24 }}>
        <h2 className="text-h2" style={{ marginBottom: 16 }}>Leave Report</h2>
        {leaves.length === 0 ? (
          <div className="text-caption">No leave activity in this range.</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Employee</th>
                <th>Type</th>
                <th>Status</th>
                <th>Range</th>
                <th>Days</th>
              </tr>
            </thead>
            <tbody>
              {leaves.map((leave) => {
                const employee = employees.find((item) => item.id === leave.user_id);
                return (
                  <tr key={leave.id}>
                    <td>{employee?.display_name || leave.user_id}</td>
                    <td>{leave.leave_type}</td>
                    <td>{leave.status}</td>
                    <td>{leave.start_date} to {leave.end_date}</td>
                    <td>{leave.duration_days}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
