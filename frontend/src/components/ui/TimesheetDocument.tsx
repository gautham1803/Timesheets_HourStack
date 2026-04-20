/* eslint-disable react-refresh/only-export-components */
import React from 'react';

const LOGO_BASE64 = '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';

interface TimesheetRow {
  project: string;
  projectColor: string;
  task: string;
  dailyHours: number[]; // 7 days Mon-Sun in minutes
  total: number; // total minutes
  notes: string[];
}

interface TimesheetDocProps {
  employeeName: string;
  managerName?: string;
  companyName?: string;
  weekStartDate: Date;
  rows: TimesheetRow[];
  status?: string;
  submittedDate?: string;
}

const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function fmtMins(m: number) {
  if (m <= 0) return '—';
  return `${Math.floor(m / 60)}:${(m % 60).toString().padStart(2, '0')}`;
}

function fmtDate(d: Date) {
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function fmtFullDate(d: Date) {
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

// Shared professional timesheet component for preview and PDF
export function TimesheetDocument({
  employeeName,
  managerName = 'Sarah Mitchell',
  companyName = 'Webilent',
  weekStartDate,
  rows,
  status,
  submittedDate,
}: TimesheetDocProps) {
  const weekDates: Date[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(weekStartDate);
    d.setDate(d.getDate() + i);
    weekDates.push(d);
  }
  const weekEnd = weekDates[6];

  const dailyTotals = Array(7).fill(0);
  let grandTotal = 0;
  rows.forEach(r => {
    r.dailyHours.forEach((h, i) => { dailyTotals[i] += h; });
    grandTotal += r.total;
  });

  const weekdayTotal = dailyTotals.slice(0, 5).reduce((a, b) => a + b, 0);

  return (
    <div style={{ fontFamily: "'Segoe UI', Arial, sans-serif", color: '#222', fontSize: 12 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '3px solid #1e3a5f', paddingBottom: 16, marginBottom: 20 }}>
        <div>
          <img src="/company-logo.png" alt={companyName} style={{ height: 130, margin: '-15px 0 -10px -10px', display: 'block', objectFit: 'contain' }} />
          <div style={{ fontSize: 18, fontWeight: 600, marginTop: 4, color: '#333' }}>Weekly Timesheet</div>
          <div style={{ fontSize: 11, color: '#888', marginTop: 4 }}>
            Period: {fmtDate(weekStartDate)} – {fmtFullDate(weekEnd)}
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          {status && (
            <div style={{
              display: 'inline-block', padding: '3px 12px', borderRadius: 4, fontWeight: 600, fontSize: 11,
              textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8,
              background: status === 'approved' ? '#dcfce7' : status === 'submitted' ? '#fef3c7' : status === 'rejected' ? '#fecaca' : '#f3f4f6',
              color: status === 'approved' ? '#16a34a' : status === 'submitted' ? '#d97706' : status === 'rejected' ? '#dc2626' : '#888',
            }}>
              {status}
            </div>
          )}
          <div style={{ fontSize: 28, fontWeight: 700, color: '#1e3a5f' }}>{fmtMins(grandTotal)}</div>
          <div style={{ fontSize: 10, color: '#888', textTransform: 'uppercase', letterSpacing: 1 }}>Total Hours</div>
        </div>
      </div>

      {/* Employee & Manager info */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20, padding: '12px 16px', background: '#f8f9fa', borderRadius: 6, border: '1px solid #e5e7eb' }}>
        <div>
          <div style={{ fontSize: 9, color: '#888', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 2 }}>Employee</div>
          <div style={{ fontSize: 14, fontWeight: 600 }}>{employeeName}</div>
        </div>
        <div>
          <div style={{ fontSize: 9, color: '#888', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 2 }}>Manager / Approver</div>
          <div style={{ fontSize: 14, fontWeight: 600 }}>{managerName}</div>
        </div>
        {submittedDate && (
          <div>
            <div style={{ fontSize: 9, color: '#888', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 2 }}>Submitted On</div>
            <div style={{ fontSize: 13 }}>{submittedDate}</div>
          </div>
        )}
        <div>
          <div style={{ fontSize: 9, color: '#888', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 2 }}>Company</div>
          <div style={{ fontSize: 13 }}>{companyName}</div>
        </div>
      </div>

      {/* Weekly hours table */}
      <table style={{ width: '100%', borderCollapse: 'collapse', border: '1px solid #d1d5db', marginBottom: 16 }}>
        <thead>
          <tr style={{ background: '#1e3a5f' }}>
            <th style={{ padding: '8px 10px', textAlign: 'left', fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5, width: 140, color: '#ffffff' }}>Project</th>
            <th style={{ padding: '8px 10px', textAlign: 'left', fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5, width: 130, color: '#ffffff' }}>Task / Activity</th>
            {weekDates.map((d, i) => (
              <th key={i} style={{ padding: '8px 4px', textAlign: 'center', fontSize: 9, fontWeight: 600, width: 55, color: '#ffffff' }}>
                <div>{DAY_NAMES[i]}</div>
                <div style={{ fontWeight: 400, opacity: 0.7, fontSize: 8 }}>{fmtDate(d)}</div>
              </th>
            ))}
            <th style={{ padding: '8px 6px', textAlign: 'center', fontSize: 10, fontWeight: 700, width: 60, background: '#162d4a', color: '#ffffff' }}>Total</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => (
            <tr key={idx} style={{ borderBottom: '1px solid #e5e7eb', background: idx % 2 === 0 ? '#fff' : '#f9fafb' }}>
              <td style={{ padding: '6px 10px', fontSize: 11, fontWeight: 500 }}>
                <span style={{ display: 'inline-block', width: 6, height: 6, borderRadius: 1, background: row.projectColor, marginRight: 4, verticalAlign: 'middle' }} />
                {row.project}
              </td>
              <td style={{ padding: '6px 10px', fontSize: 11, color: '#555' }}>
                <div>{row.task}</div>
              </td>
              {row.dailyHours.map((h, i) => (
                <td key={i} style={{
                  padding: '6px 4px', textAlign: 'center', fontSize: 11, fontFamily: 'monospace',
                  color: h > 0 ? '#222' : '#ccc', fontWeight: h > 0 ? 600 : 400,
                  background: i >= 5 ? 'rgba(0,0,0,0.02)' : 'transparent',
                }}>
                  {fmtMins(h)}
                </td>
              ))}
              <td style={{ padding: '6px 6px', textAlign: 'center', fontSize: 11, fontWeight: 700, fontFamily: 'monospace', background: '#f0f4f8' }}>
                {fmtMins(row.total)}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr style={{ background: '#1e3a5f', color: '#fff', fontWeight: 700 }}>
            <td colSpan={2} style={{ padding: '8px 10px', fontSize: 11 }}>Daily Total</td>
            {dailyTotals.map((t, i) => (
              <td key={i} style={{ padding: '8px 4px', textAlign: 'center', fontSize: 11, fontFamily: 'monospace' }}>
                {fmtMins(t)}
              </td>
            ))}
            <td style={{ padding: '8px 6px', textAlign: 'center', fontSize: 12, fontFamily: 'monospace', background: '#162d4a' }}>
              {fmtMins(grandTotal)}
            </td>
          </tr>
        </tfoot>
      </table>

      {/* Summary row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 20 }}>
        <div style={{ padding: '10px 12px', background: '#f0f4f8', borderRadius: 6, border: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: 9, color: '#888', textTransform: 'uppercase', letterSpacing: 1 }}>Weekday Hours</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: '#1e3a5f', fontFamily: 'monospace' }}>{fmtMins(weekdayTotal)}</div>
        </div>
        <div style={{ padding: '10px 12px', background: '#f0f4f8', borderRadius: 6, border: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: 9, color: '#888', textTransform: 'uppercase', letterSpacing: 1 }}>Total Billable</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: '#16a34a', fontFamily: 'monospace' }}>{fmtMins(grandTotal)}</div>
        </div>
        <div style={{ padding: '10px 12px', background: '#f0f4f8', borderRadius: 6, border: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: 9, color: '#888', textTransform: 'uppercase', letterSpacing: 1 }}>Projects</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: '#1e3a5f' }}>{new Set(rows.map(r => r.project)).size}</div>
        </div>
      </div>
    </div>
  );
}

import html2pdf from 'html2pdf.js';

// Generate printable HTML and handle print or download
export function printTimesheetPdf(props: TimesheetDocProps, action: 'print' | 'download' = 'print') {
  const {
    employeeName,
    managerName = 'Sarah Mitchell',
    companyName = 'Webilent',
    weekStartDate,
    rows,
    status,
    submittedDate,
  } = props;

  const weekDates: Date[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(weekStartDate);
    d.setDate(d.getDate() + i);
    weekDates.push(d);
  }

  const dailyTotals = Array(7).fill(0);
  let grandTotal = 0;
  rows.forEach(r => {
    r.dailyHours.forEach((h, i) => { dailyTotals[i] += h; });
    grandTotal += r.total;
  });
  const weekdayTotal = dailyTotals.slice(0, 5).reduce((a: number, b: number) => a + b, 0);

  const statusBadge = status ?
    `<div style="display:inline-block;padding:3px 12px;border-radius:4px;font-weight:600;font-size:11px;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:8px;background:${status === 'approved' ? '#dcfce7' : status === 'submitted' ? '#fef3c7' : status === 'rejected' ? '#fecaca' : '#f3f4f6'};color:${status === 'approved' ? '#16a34a' : status === 'submitted' ? '#d97706' : status === 'rejected' ? '#dc2626' : '#888'}">${status}</div>` : '';

  const tableRowsHtml = rows.map(r => {
    const cellsHtml = r.dailyHours.map((h, i) => `
      <td style="padding: 6px 4px; text-align: center; font-size: 11px; font-family: monospace; color: ${h > 0 ? '#222' : '#ccc'}; font-weight: ${h > 0 ? 600 : 400}; background: ${i >= 5 ? 'rgba(0,0,0,0.02)' : 'transparent'};">
        ${fmtMins(h)}
      </td>
    `).join('');
    
    return `
      <tr style="border-bottom: 1px solid #e5e7eb; background: ${rows.indexOf(r) % 2 === 0 ? '#fff' : '#f9fafb'};">
        <td style="padding: 6px 10px; font-size: 11px; font-weight: 500;">
          <span style="display:inline-block;width:6px;height:6px;border-radius:1px;background:${r.projectColor};margin-right:4px;vertical-align:middle;"></span>
          ${r.project}
        </td>
        <td style="padding: 6px 10px; font-size: 11px; color: #555;">
          <div>${r.task}</div>
        </td>
        ${cellsHtml}
        <td style="padding: 6px 6px; text-align: center; font-size: 11px; font-weight: 700; font-family: monospace; background: #f0f4f8;">
          ${fmtMins(r.total)}
        </td>
      </tr>
    `;
  }).join('');

  const htmlContent = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; color: #222; font-size: 12px; max-width: 900px; margin: 0 auto; padding: 20px;">
      
      <!-- Header -->
      <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #1e3a5f; padding-bottom: 16px; margin-bottom: 20px;">
        <div>
          <img src="${window.location.origin}/company-logo.png" alt="${companyName}" style="height: 130px; object-fit: contain; margin: -15px 0 -10px -10px; display: block; image-rendering: -webkit-optimize-contrast;" />
          <div style="font-size: 18px; font-weight: 600; margin-top: 4px; color: #333;">Weekly Timesheet</div>
          <div style="font-size: 11px; color: #888; margin-top: 4px;">
            Period: ${fmtDate(weekStartDate)} – ${fmtFullDate(weekDates[6])}
          </div>
        </div>
        <div style="text-align: right;">
          ${statusBadge}
          <div style="font-size: 28px; font-weight: 700; color: #1e3a5f;">${fmtMins(grandTotal)}</div>
          <div style="font-size: 10px; color: #888; text-transform: uppercase; letter-spacing: 1px;">Total Hours</div>
        </div>
      </div>

      <!-- General Info Panel -->
      <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 16px; margin-bottom: 20px; padding: 12px 16px; background: #f8f9fa; border-radius: 6px; border: 1px solid #e5e7eb; page-break-inside: avoid;">
        <div>
          <div style="font-size: 9px; color: #888; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 2px;">Employee</div>
          <div style="font-size: 14px; font-weight: 600;">${employeeName}</div>
        </div>
        <div>
          <div style="font-size: 9px; color: #888; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 2px;">Manager / Approver</div>
          <div style="font-size: 14px; font-weight: 600;">${managerName}</div>
        </div>
        <div>
          <div style="font-size: 9px; color: #888; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 2px;">Company</div>
          <div style="font-size: 13px;">${companyName}</div>
        </div>
      </div>

      <!-- Main Table -->
      <table style="width: 100%; border-collapse: collapse; border: 1px solid #d1d5db; margin-bottom: 16px; page-break-inside: avoid;">
        <thead>
          <tr style="background: #1e3a5f;">
            <th style="padding: 8px 10px; text-align: left; font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; width: 140px; color: #ffffff;">Project</th>
            <th style="padding: 8px 10px; text-align: left; font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; width: 130px; color: #ffffff;">Task / Activity</th>
            ${weekDates.map((d, i) => `
              <th style="padding: 8px 4px; text-align: center; font-size: 9px; font-weight: 600; width: 55px; color: #ffffff;">
                <div>${DAY_NAMES[i]}</div>
                <div style="font-weight: 400; opacity: 0.8; font-size: 8px;">${fmtDate(d)}</div>
              </th>
            `).join('')}
            <th style="padding: 8px 6px; text-align: center; font-size: 10px; font-weight: 700; width: 60px; background: #162d4a; color: #ffffff;">Total</th>
          </tr>
        </thead>
        <tbody>
          ${tableRowsHtml || `<tr><td colspan="9" style="padding: 32px; text-align: center; color: #888;">No hours logged for this period.</td></tr>`}
        </tbody>
        <tfoot>
          <tr style="background: #1e3a5f; color: #fff; font-weight: 700;">
            <td colspan="2" style="padding: 8px 10px; font-size: 11px;">Daily Total</td>
            ${dailyTotals.map((t) => `
              <td style="padding: 8px 4px; text-align: center; font-size: 11px; font-family: monospace;">
                ${fmtMins(t)}
              </td>
            `).join('')}
            <td style="padding: 8px 6px; text-align: center; font-size: 12px; font-family: monospace; background: #162d4a;">
              ${fmtMins(grandTotal)}
            </td>
          </tr>
        </tfoot>
      </table>

      <!-- Summary Blocks -->
      <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px; margin-bottom: 24px; page-break-inside: avoid;">
        <div style="padding: 10px 12px; background: #f0f4f8; border-radius: 6px; border: 1px solid #e2e8f0;">
          <div style="font-size: 9px; color: #888; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px;">Weekday Hours</div>
          <div style="font-size: 18px; font-weight: 700; color: #1e3a5f; font-family: monospace;">${fmtMins(weekdayTotal)}</div>
        </div>
        <div style="padding: 10px 12px; background: #f0f4f8; border-radius: 6px; border: 1px solid #e2e8f0;">
          <div style="font-size: 9px; color: #888; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px;">Total Billable</div>
          <div style="font-size: 18px; font-weight: 700; color: #16a34a; font-family: monospace;">${fmtMins(grandTotal)}</div>
        </div>
        <div style="padding: 10px 12px; background: #f0f4f8; border-radius: 6px; border: 1px solid #e2e8f0;">
          <div style="font-size: 9px; color: #888; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px;">Projects</div>
          <div style="font-size: 18px; font-weight: 700; color: #1e3a5f;">${new Set(rows.map(r => r.project)).size}</div>
        </div>
      </div>

      <!-- Signature Area -->
      <div style="margin-top:24px; padding-top:16px; page-break-inside: avoid;">
        <div style="font-size: 10px; color: #555; margin-bottom: 32px;">
          This timesheet was generated by HourStack on ${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })} at ${new Date().toLocaleTimeString('en-US')}. All hours are billable unless otherwise categorized.
        </div>
        
        <div style="display: flex; justify-content: space-between; gap: 40px;">
          <div style="flex: 1;">
            <div style="border-bottom: 1px solid #333; height: 30px; margin-bottom: 8px;"></div>
            <div style="font-size: 10px; color: #555;">Employee Signature</div>
          </div>
          <div style="flex: 1;">
            <div style="border-bottom: 1px solid #333; height: 30px; margin-bottom: 8px;"></div>
            <div style="font-size: 10px; color: #555;">Manager Signature</div>
          </div>
          <div style="width: 140px;">
            <div style="border-bottom: 1px solid #333; height: 30px; margin-bottom: 8px;"></div>
            <div style="font-size: 10px; color: #555;">Date</div>
          </div>
        </div>
      </div>
      
    </div>
  `;

  if (action === 'download') {
    const opt = {
      margin: [10, 10, 10, 10], // top, left, bottom, right in mm
      filename: `Timesheet_${employeeName.replace(/\s+/g, '_')}_${weekDates[0].toISOString().split('T')[0]}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };
    const div = document.createElement('div');
    div.innerHTML = htmlContent;
    html2pdf().set(opt).from(div).save();
  } else {
    // Standard Print flow (open window and trigger print)
    const win = window.open('', '_blank');
    if (!win) return;
    win.document.write(`<!DOCTYPE html><html><head><title>Timesheet - ${employeeName}</title></head><body style="margin:0;padding:20px;">${htmlContent}</body></html>`);
    win.document.close();
    setTimeout(() => win.print(), 400);
  }
}

// Helper to build rows from entries
export function buildTimesheetRows(
  entries: Array<{ project_name?: string | null; project_color?: string | null; task_name?: string | null; date: string; duration_minutes: number; note?: string | null }>,
  weekStartDate: Date
): TimesheetRow[] {
  const weekDates: string[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(weekStartDate);
    d.setDate(d.getDate() + i);
    weekDates.push(d.toISOString().split('T')[0]);
  }

  const map: Record<string, TimesheetRow> = {};
  entries.forEach(e => {
    const key = `${e.project_name}|${e.task_name}`;
    if (!map[key]) {
      map[key] = {
        project: e.project_name || 'Unknown',
        projectColor: e.project_color || '#888',
        task: e.task_name || 'General',
        dailyHours: [0, 0, 0, 0, 0, 0, 0],
        total: 0,
        notes: [],
      };
    }
    if (e.note && !map[key].notes.includes(e.note)) {
      map[key].notes.push(e.note);
    }
    const dayIdx = weekDates.indexOf(e.date);
    if (dayIdx >= 0) {
      map[key].dailyHours[dayIdx] += e.duration_minutes;
    }
    map[key].total += e.duration_minutes;
  });

  return Object.values(map);
}

export type { TimesheetRow, TimesheetDocProps };
