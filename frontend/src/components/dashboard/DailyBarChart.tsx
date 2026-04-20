import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import type { DailyHours } from '@/hooks/useDashboard';

interface Props {
  data: DailyHours[];
}

export function DailyBarChart({ data }: Props) {
  if (!data.length) {
    return <div className="empty-state" style={{ padding: 24 }}>No data for this week</div>;
  }

  return (
    <div style={{ width: '100%', height: 220 }}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
          <XAxis
            dataKey="day"
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 12, fill: 'var(--color-secondary)' }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 12, fill: 'var(--color-secondary)' }}
            tickFormatter={(v) => `${v}h`}
          />
          <Tooltip
            contentStyle={{
              background: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: 6,
              fontSize: 13,
              boxShadow: 'var(--shadow-dropdown)',
              color: 'var(--color-primary)',
            }}
            itemStyle={{ color: 'var(--color-primary)', opacity: 0.85 }} 
            labelStyle={{ fontWeight: 600, marginBottom: 4, color: 'var(--color-primary)' }}
            formatter={(value) => [`${Number(value || 0)}h`, 'Hours']}
            cursor={{ fill: 'color-mix(in srgb, var(--color-accent) 5%, transparent)' }}
          />
          <Bar dataKey="hours" radius={[4, 4, 0, 0]} maxBarSize={40}>
            {data.map((entry, index) => (
              <Cell
                key={index}
                fill={entry.hours > 0 ? 'var(--color-accent)' : 'var(--color-border)'}
                opacity={entry.hours > 0 ? 1 : 0.3}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
