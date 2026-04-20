import React, { useRef, useEffect } from 'react';
import { Clock, Calendar, Star, TrendingUp, Sparkles } from 'lucide-react';
import { useDashboardSummary, useDashboardByProject } from '@/hooks/useDashboard';
import { useAuth } from '@/providers/auth';
import { formatHours } from '@/lib/utils';
import { DailyBarChart } from '@/components/dashboard/DailyBarChart';
import { ProjectDonut } from '@/components/dashboard/ProjectDonut';
import { RecentEntries } from '@/components/dashboard/RecentEntries';
import gsap from 'gsap';

export default function Dashboard() {
  const { data: summary, isLoading } = useDashboardSummary();
  const { data: breakdown } = useDashboardByProject();
  const { user } = useAuth();
  const kpiRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isLoading) {
      if (headerRef.current) {
        gsap.fromTo(headerRef.current,
          { y: -20, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.5, ease: 'back.out(1.7)' }
        );
      }
      if (kpiRef.current) {
        gsap.fromTo(kpiRef.current.children,
          { y: 20, opacity: 0, scale: 0.95 },
          { y: 0, opacity: 1, scale: 1, duration: 0.35, stagger: 0.06, ease: 'power2.out', delay: 0.1 }
        );
      }
    }
  }, [isLoading]);

  if (isLoading) {
    return (
      <div style={{ padding: '48px 0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
        <div style={{
          width: 40, height: 40, borderRadius: 12,
          background: 'linear-gradient(135deg, var(--color-accent), var(--color-accent-secondary))',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          animation: 'float 2s ease-in-out infinite',
        }}>
          <Sparkles size={20} color="#fff" />
        </div>
        <div className="text-caption">Loading dashboard...</div>
      </div>
    );
  }

  const kpis = [
    { label: 'This Week', value: formatHours(summary?.this_week || 0), icon: Clock, color: 'var(--color-accent)', gradient: 'linear-gradient(135deg, rgba(16,185,129,0.1), rgba(16,185,129,0.03))' },
    { label: 'This Month', value: formatHours(summary?.this_month || 0), icon: Calendar, color: 'var(--color-success)', gradient: 'linear-gradient(135deg, rgba(52,211,153,0.1), rgba(52,211,153,0.03))' },
    { label: 'Top Project', value: summary?.top_project || '—', icon: Star, color: '#f59e0b', gradient: 'linear-gradient(135deg, rgba(245,158,11,0.1), rgba(245,158,11,0.03))' },
    { label: 'Avg Daily', value: formatHours(summary?.avg_daily || 0), icon: TrendingUp, color: 'var(--color-accent-secondary)', gradient: 'linear-gradient(135deg, rgba(139,92,246,0.1), rgba(139,92,246,0.03))' },
  ];

  return (
    <div>
      <div className="page-header" ref={headerRef}>
        <div>
          <h1 className="text-display" style={{ marginBottom: 4, display: 'flex', alignItems: 'center', gap: 12 }}>
            Welcome back, {user?.name?.split(' ')[0]}
          </h1>
          <p className="text-caption" style={{ margin: 0, fontSize: 14 }}>Your time tracking overview at a glance</p>
        </div>
      </div>

      {/* KPI Cards */}
      <div ref={kpiRef} style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 28 }}>
        {kpis.map((kpi) => (
          <div key={kpi.label} className="kpi-card" style={{ background: kpi.gradient }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <span className="kpi-label">{kpi.label}</span>
              <div style={{
                width: 32, height: 32, borderRadius: 10,
                background: `color-mix(in srgb, ${kpi.color} 12%, transparent)`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <kpi.icon size={16} strokeWidth={2} style={{ color: kpi.color }} />
              </div>
            </div>
            <div className="kpi-value">{kpi.value}</div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16, marginBottom: 28 }}>
        <div className="card">
          <h2 className="text-h2" style={{ marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
            <TrendingUp size={18} style={{ color: 'var(--color-accent)' }} />
            This Week
          </h2>
          <DailyBarChart data={summary?.daily_hours || []} />
        </div>
        <div className="card">
          <h2 className="text-h2" style={{ marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Star size={18} style={{ color: '#f59e0b' }} />
            By Project
          </h2>
          <ProjectDonut data={breakdown || []} />
        </div>
      </div>

      {/* Recent Entries */}
      <div className="card">
        <h2 className="text-h2" style={{ marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Clock size={18} style={{ color: 'var(--color-accent-secondary)' }} />
          Recent Entries
        </h2>
        <RecentEntries entries={summary?.recent_entries || []} />
      </div>
    </div>
  );
}
