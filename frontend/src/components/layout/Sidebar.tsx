/* eslint-disable react-refresh/only-export-components */
import React, { useState, createContext, useContext, useRef, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { 
  FolderKanban, 
  Settings, 
  PanelLeftClose, 
  PanelLeft, 
  Moon, 
  Sun,
  Clock,
  Grid,
  Calendar as CalendarIcon,
  ChevronDown,
  ChevronRight,
  PersonStanding,
  Gauge,
  LayoutDashboard,
  CheckCircle,
  Users,
  FolderOpen,
  BarChart3,
  CalendarCheck2,
  LogOut,
  Layers,
} from 'lucide-react';
import { useTheme } from '@/providers/ThemeProvider';
import { useAuth } from '@/providers/auth';
import gsap from 'gsap';

type IconType = React.ComponentType<{ size?: number; strokeWidth?: number; color?: string; fill?: string }>;

interface SidebarContextType {
  collapsed: boolean;
  setCollapsed: (v: boolean) => void;
}

const SidebarContext = createContext<SidebarContextType>({ collapsed: false, setCollapsed: () => {} });

export function useSidebar() {
  return useContext(SidebarContext);
}

// Employee nav items
const timeTrackingItems = [
  { to: '/my-times', icon: Clock, label: 'My Times' },
  { to: '/week', icon: Grid, label: 'Weekly Hours' },
  { to: '/calendar', icon: CalendarIcon, label: 'Calendar' },
];

// Manager nav items
const managerItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/manager/approvals', icon: CheckCircle, label: 'Approvals' },
  { to: '/manager/team', icon: Users, label: 'Team Members' },
  { to: '/manager/projects', icon: FolderOpen, label: 'Projects' },
  { to: '/manager/leave', icon: CalendarCheck2, label: 'Leave' },
  { to: '/manager/reports', icon: BarChart3, label: 'Reports' },
];

function NavItem({ to, icon: Icon, label, collapsed, end }: { to: string; icon: IconType; label: string; collapsed: boolean; end?: boolean }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) => `sidebar-nav-item${isActive ? ' active' : ''}${collapsed ? ' collapsed' : ''}`}
      style={{
        width: '100%',
      }}
      title={collapsed ? label : undefined}
    >
      <Icon size={18} strokeWidth={1.8} style={{ flexShrink: 0 }} />
      {!collapsed && <span style={{ flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{label}</span>}
    </NavLink>
  );
}

function SectionLabel({ label, collapsed }: { label: string; collapsed: boolean }) {
  if (collapsed) return <div style={{ height: 1, background: 'var(--color-border)', margin: '8px 4px' }} />;
  return (
    <div style={{
      fontSize: 10,
      fontWeight: 700,
      textTransform: 'uppercase',
      letterSpacing: '0.1em',
      color: 'var(--color-secondary)',
      padding: '16px 12px 6px',
      opacity: 0.7,
    }}>
      {label}
    </div>
  );
}

function CollapsibleSection({ title, icon: Icon, items, collapsed, setCollapsed: setSidebarCollapsed }: {
  title: string; icon: IconType; items: typeof timeTrackingItems; collapsed: boolean; setCollapsed: (v: boolean) => void;
}) {
  const [expanded, setExpanded] = useState(true);
  
  if (collapsed) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {items.map(item => (
          <NavItem key={item.to} {...item} collapsed={collapsed} />
        ))}
      </div>
    );
  }

  return (
    <div>
      <button
        onClick={() => {
          if (collapsed) setSidebarCollapsed(false);
          setExpanded(!expanded);
        }}
        style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          width: '100%', background: 'transparent', border: 'none',
          padding: collapsed ? '9px' : '9px 12px', cursor: 'pointer',
          color: 'var(--color-secondary)', borderRadius: 'var(--radius-sm)',
          transition: 'all 0.15s ease',
        }}
        onMouseEnter={e => e.currentTarget.style.background = 'color-mix(in srgb, var(--color-accent) 4%, transparent)'}
        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Icon size={18} strokeWidth={1.8} />
          {!collapsed && <span style={{ fontSize: 13, fontWeight: 500 }}>{title}</span>}
        </div>
        {!collapsed && (
          expanded ? <ChevronDown size={14} strokeWidth={1.8} color="var(--color-secondary)" /> : <ChevronRight color="var(--color-secondary)" size={14} strokeWidth={1.8} />
        )}
      </button>
      {(expanded || collapsed) && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, paddingLeft: collapsed ? 0 : 26 }}>
          {items.map(item => (
            <NavItem key={item.to} {...item} collapsed={collapsed} />
          ))}
        </div>
      )}
    </div>
  );
}

export function Sidebar() {
  const { collapsed, setCollapsed } = useSidebar();
  const { theme, toggleTheme } = useTheme();
  const { role, user, logout } = useAuth();
  const sidebarRef = useRef<HTMLElement>(null);

  const isManager = role === 'manager';

  useEffect(() => {
    if (sidebarRef.current) {
      gsap.fromTo(sidebarRef.current,
        { x: -20, opacity: 0 },
        { x: 0, opacity: 1, duration: 0.4, ease: 'power2.out' }
      );
    }
  }, []);

  return (
    <aside
      ref={sidebarRef}
      style={{
        width: collapsed ? 60 : 260,
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        padding: collapsed ? '16px 8px' : '20px 16px',
        transition: 'width 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
        flexShrink: 0,
        position: 'fixed',
        left: 0, top: 0, bottom: 0,
        zIndex: 40,
        background: 'var(--color-surface)',
        borderRight: '1px solid var(--color-border)',
        backdropFilter: 'blur(24px)',
        WebkitBackdropFilter: 'blur(24px)',
      }}
    >
      {/* Logo */}
      <div style={{ marginBottom: 8, display: 'flex', flexDirection: collapsed ? 'column' : 'row', alignItems: 'center', justifyContent: collapsed ? 'center' : 'space-between', gap: collapsed ? 16 : 0 }}>
        {!collapsed ? (
          <NavLink to="/" style={{ textDecoration: 'none', color: 'inherit', display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{
              width: 32, height: 32, borderRadius: 10,
              background: 'linear-gradient(135deg, #10b981, #8b5cf6)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 2px 12px rgba(16, 185, 129, 0.3)',
            }}>
              <Layers size={17} color="#fff" strokeWidth={2.5} />
            </div>
            <span style={{
              fontSize: 20, fontWeight: 700, letterSpacing: '-0.03em',
              background: 'linear-gradient(135deg, var(--color-accent), var(--color-accent-secondary))',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            }}>
              HourStack
            </span>
          </NavLink>
        ) : (
          <NavLink to="/" style={{ textDecoration: 'none' }}>
            <div style={{
              width: 36, height: 36, borderRadius: 10,
              background: 'linear-gradient(135deg, #10b981, #8b5cf6)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 2px 12px rgba(16, 185, 129, 0.3)',
            }}>
              <Layers size={18} color="#fff" strokeWidth={2.5} />
            </div>
          </NavLink>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          style={{
            border: 'none', padding: 6, cursor: 'pointer',
            background: 'transparent', color: 'var(--color-secondary)',
            borderRadius: 'var(--radius-sm)', transition: 'all 0.15s ease',
            display: 'flex',
          }}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <PanelLeft size={16} strokeWidth={1.8} /> : <PanelLeftClose size={16} strokeWidth={1.8} />}
        </button>
      </div>

      {/* Divider below logo */}
      <div style={{ height: 1, background: 'linear-gradient(90deg, transparent, var(--color-border), transparent)', margin: '10px 0 14px' }} />

      {/* Role badge */}
      {!collapsed && (
        <div style={{
          marginBottom: 14, padding: '6px 12px', borderRadius: 'var(--radius-sm)',
          background: isManager
            ? 'linear-gradient(135deg, rgba(139,92,246,0.1), rgba(139,92,246,0.05))'
            : 'linear-gradient(135deg, rgba(16,185,129,0.1), rgba(16,185,129,0.05))',
          border: `1px solid ${isManager ? 'rgba(139,92,246,0.15)' : 'rgba(16,185,129,0.15)'}`,
          color: isManager ? 'var(--color-accent-secondary)' : 'var(--color-accent)',
          fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em',
          textAlign: 'center',
        }}>
          {isManager ? '🛡️ Manager' : '👤 Employee'}
        </div>
      )}

      {/* Nav Links */}
      <nav style={{ display: 'flex', flexDirection: 'column', gap: 2, flex: 1, overflowY: 'auto', overflowX: 'hidden' }}>
        
        {isManager ? (
          <>
            <SectionLabel label="Management" collapsed={collapsed} />
            {managerItems.slice(0, 3).map(item => (
              <NavItem key={item.to} {...item} collapsed={collapsed} end={item.to === '/'} />
            ))}
            <SectionLabel label="Operations" collapsed={collapsed} />
            {managerItems.slice(3).map(item => (
              <NavItem key={item.to} {...item} collapsed={collapsed} />
            ))}
          </>
        ) : (
          <>
            <SectionLabel label="Overview" collapsed={collapsed} />
            <NavItem to="/" icon={Gauge} label="Dashboard" collapsed={collapsed} end />

            <SectionLabel label="Time Tracking" collapsed={collapsed} />
            <CollapsibleSection title="Timesheets" icon={Clock} items={timeTrackingItems} collapsed={collapsed} setCollapsed={setCollapsed} />

            <SectionLabel label="Manage" collapsed={collapsed} />
            <NavItem to="/absence" icon={PersonStanding} label="Absence" collapsed={collapsed} />
            <NavItem to="/tasks" icon={FolderKanban} label="Projects" collapsed={collapsed} />
          </>
        )}
      </nav>

      {/* Divider before bottom */}
      <div style={{ height: 1, background: 'linear-gradient(90deg, transparent, var(--color-border), transparent)', margin: '12px 0' }} />

      {/* Bottom section */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <NavItem to="/settings" icon={Settings} label="Settings" collapsed={collapsed} />

        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          style={{
            display: 'flex', alignItems: 'center', gap: 10,
            padding: collapsed ? '9px' : '9px 12px', borderRadius: 'var(--radius-sm)',
            fontSize: 13, color: 'var(--color-secondary)',
            background: 'transparent', border: 'none', cursor: 'pointer',
            justifyContent: collapsed ? 'center' : 'flex-start', width: '100%',
            transition: 'all 0.15s ease',
          }}
          onMouseEnter={e => e.currentTarget.style.background = 'color-mix(in srgb, var(--color-accent) 5%, transparent)'}
          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark' ? <Sun size={18} strokeWidth={1.8} /> : <Moon size={18} strokeWidth={1.8} />}
          {!collapsed && <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>}
        </button>

        {/* Divider */}
        <div style={{ height: 1, background: 'var(--color-border)', margin: '4px 0' }} />

        {/* User info */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 10,
          padding: collapsed ? '8px 4px' : '10px 12px',
          justifyContent: collapsed ? 'center' : 'flex-start',
          borderRadius: 'var(--radius-sm)',
        }}>
          <div style={{
            width: 32, height: 32, borderRadius: 10,
            background: isManager
              ? 'linear-gradient(135deg, #8b5cf6, #6d28d9)'
              : 'linear-gradient(135deg, #10b981, #059669)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#fff', fontSize: 12, fontWeight: 700, flexShrink: 0,
            boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
          }}>
            {(user?.name || 'U').split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)}
          </div>
          {!collapsed && (
            <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0, flex: 1 }}>
              <span style={{ fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user?.name || 'User'}
              </span>
              <span style={{ fontSize: 11, color: 'var(--color-secondary)', fontWeight: 400 }}>
                {isManager ? 'Team Manager' : 'Employee'}
              </span>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}

export function SidebarProvider({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  return (
    <SidebarContext.Provider value={{ collapsed, setCollapsed }}>
      {children}
    </SidebarContext.Provider>
  );
}
