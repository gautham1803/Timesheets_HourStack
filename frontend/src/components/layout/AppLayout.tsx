import React from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import { Sidebar, SidebarProvider, useSidebar } from './Sidebar';
import { Header } from './Header';
import { useAuth } from '@/providers/auth';
import { PageAnimator } from './PageAnimator';

function LayoutInner() {
  const { collapsed } = useSidebar();
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#0A0D14', color: '#fff' }}>
        Verifying secure session...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar />
      <div
        style={{
          flex: 1,
          marginLeft: collapsed ? 60 : 260,
          transition: 'margin-left 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
          display: 'flex',
          flexDirection: 'column',
          minWidth: 0,
        }}
      >
        <Header />
        <main
          style={{
            flex: 1,
            padding: '28px 36px',
            maxWidth: 1200,
            width: '100%',
            alignSelf: 'center',
          }}
        >
          <PageAnimator>
            <Outlet />
          </PageAnimator>
        </main>
      </div>
    </div>
  );
}

export function AppLayout() {
  return (
    <SidebarProvider>
      <LayoutInner />
    </SidebarProvider>
  );
}
