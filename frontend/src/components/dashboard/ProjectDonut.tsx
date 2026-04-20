import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import type { ProjectBreakdown } from '@/hooks/useDashboard';
import { formatHours } from '@/lib/utils';

interface Props {
  data: ProjectBreakdown[];
}

const FALLBACK_COLORS = ['#2563EB', '#16A34A', '#D97706', '#DC2626', '#7C3AED', '#0891B2'];

export function ProjectDonut({ data }: Props) {
  if (!data.length) {
    return <div className="empty-state" style={{ padding: 24 }}>No project data</div>;
  }

  return (
    <div>
      <div style={{ width: '100%', height: 180 }}>
        <ResponsiveContainer>
          <PieChart>
            <Pie
              data={data}
              dataKey="total_hours"
              nameKey="project_name"
              cx="50%"
              cy="50%"
              innerRadius={50}
              outerRadius={75}
              paddingAngle={2}
              strokeWidth={0}
            >
              {data.map((entry, index) => (
                <Cell
                  key={entry.project_id}
                  fill={entry.project_color || FALLBACK_COLORS[index % FALLBACK_COLORS.length]}
                />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                background: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: 6,
                fontSize: 13,
                boxShadow: 'var(--shadow-dropdown)',
              }}
              formatter={(value) => [formatHours(Number(value || 0)), 'Hours']}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
      {/* Legend */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
        {data.map((item, index) => (
          <div key={item.project_id} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
            <span
              className="swatch"
              style={{ background: item.project_color || FALLBACK_COLORS[index % FALLBACK_COLORS.length] }}
            />
            <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {item.project_name}
            </span>
            <span className="text-mono" style={{ color: 'var(--color-secondary)', fontSize: 12 }}>
              {formatHours(item.total_hours)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
