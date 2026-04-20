import React, { useMemo, useState } from 'react';
import { Bell, CheckCircle, CheckCheck, MessageSquare, Send, X, XCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useMarkAllNotificationsRead, useMarkNotificationRead, useNotifications } from '@/hooks/useNotifications';

export function NotificationBell() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const { data: notifications = [] } = useNotifications();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  const unreadNotifications = useMemo(
    () => notifications.filter((notification) => !notification.is_read),
    [notifications]
  );

  const iconFor = (type: string) => {
    if (type.includes('approved')) return <CheckCircle size={16} color="#16a34a" />;
    if (type.includes('rejected')) return <XCircle size={16} color="#dc2626" />;
    if (type.includes('submitted')) return <Send size={16} color="#ea580c" />;
    return <MessageSquare size={16} color="#7c3aed" />;
  };

  const handleClick = async (notification: typeof notifications[number]) => {
    setOpen(false);
    if (!notification.is_read) {
      await markRead.mutateAsync(notification.id);
    }
    navigate(notification.link || '/');
  };

  const handleDismiss = async (e: React.MouseEvent, notification: typeof notifications[number]) => {
    e.stopPropagation();
    e.preventDefault();
    try {
      await markRead.mutateAsync(notification.id);
    } catch {
      // silently fail
    }
  };

  const handleMarkAllRead = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    try {
      await markAllRead.mutateAsync();
    } catch {
      // silently fail
    }
  };

  return (
    <div style={{ position: 'relative' }}>
      <button
        onClick={() => setOpen(!open)}
        style={{
          background: 'transparent', border: '1px solid var(--color-border)',
          borderRadius: 8, padding: '6px 8px', cursor: 'pointer', color: 'var(--color-secondary)',
          position: 'relative', display: 'flex', alignItems: 'center',
        }}
      >
        <Bell size={16} />
        {unreadNotifications.length > 0 && (
          <span style={{
            position: 'absolute', top: -4, right: -4,
            background: '#dc2626', color: '#fff', fontSize: 9, fontWeight: 700,
            width: 16, height: 16, borderRadius: '50%',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            {unreadNotifications.length > 9 ? '9+' : unreadNotifications.length}
          </span>
        )}
      </button>

      {open && (
        <>
          <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 40 }} onClick={() => setOpen(false)} />
          <div className="slideDown" style={{
            position: 'absolute', top: '100%', right: 0, marginTop: 8,
            width: 400, maxHeight: 480, overflow: 'hidden',
            background: 'color-mix(in srgb, var(--color-background) 97%, var(--color-primary))', border: '1px solid var(--color-border)',
            borderRadius: 10, boxShadow: 'var(--shadow-dropdown)', zIndex: 110,
            display: 'flex', flexDirection: 'column',
          }}>
            {/* Header */}
            <div style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '14px 16px', borderBottom: '1px solid var(--color-border)',
              flexShrink: 0,
            }}>
              <span style={{ fontWeight: 600, fontSize: 14 }}>Notifications</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {unreadNotifications.length > 0 && (
                  <button
                    onClick={handleMarkAllRead}
                    disabled={markAllRead.isPending}
                    style={{
                      fontSize: 12, color: 'var(--color-accent)', background: 'none',
                      border: '1px solid color-mix(in srgb, var(--color-accent) 30%, transparent)',
                      cursor: 'pointer', fontWeight: 600, padding: '4px 10px',
                      borderRadius: 6, display: 'flex', alignItems: 'center', gap: 4,
                      transition: 'all 0.15s',
                    }}
                    onMouseEnter={e => { e.currentTarget.style.background = 'color-mix(in srgb, var(--color-accent) 8%, transparent)'; }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'none'; }}
                  >
                    <CheckCheck size={13} />
                    {markAllRead.isPending ? 'Marking...' : 'Mark all read'}
                  </button>
                )}
              </div>
            </div>

            {/* Items */}
            <div style={{ flex: 1, overflowY: 'auto' }}>
              {notifications.length === 0 ? (
                <div style={{ padding: '32px 16px', textAlign: 'center', color: 'var(--color-secondary)', fontSize: 13 }}>
                  No notifications
                </div>
              ) : (
                notifications.slice(0, 25).map(n => (
                  <div
                    key={n.id}
                    onClick={() => handleClick(n)}
                    style={{
                      display: 'flex', gap: 10, padding: '12px 16px', borderBottom: '1px solid var(--color-border)',
                      background: n.is_read ? 'transparent' : 'color-mix(in srgb, var(--color-accent) 5%, transparent)',
                      cursor: 'pointer', transition: 'background 0.15s',
                    }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'color-mix(in srgb, var(--color-primary) 5%, transparent)')}
                    onMouseLeave={e => (e.currentTarget.style.background = n.is_read ? 'transparent' : 'color-mix(in srgb, var(--color-accent) 5%, transparent)')}
                  >
                    <div style={{ flexShrink: 0, marginTop: 2 }}>
                      {iconFor(n.type)}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: n.is_read ? 500 : 600, marginBottom: 2 }}>
                        {n.title}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--color-secondary)' }}>
                        {n.message}
                      </div>
                      <div style={{ fontSize: 10, color: 'var(--color-secondary)', marginTop: 3, opacity: 0.7 }}>
                        {new Date(n.created_at).toLocaleString()}
                      </div>
                    </div>
                    {!n.is_read && (
                      <button
                        onClick={(e) => handleDismiss(e, n)}
                        disabled={markRead.isPending}
                        title="Mark as read"
                        style={{
                          background: 'none', border: 'none', cursor: 'pointer',
                          color: 'var(--color-secondary)', padding: 4, flexShrink: 0,
                          borderRadius: 6, transition: 'all 0.15s', display: 'flex',
                          alignItems: 'center', justifyContent: 'center',
                          width: 24, height: 24, marginTop: 2,
                        }}
                        onMouseEnter={e => { e.currentTarget.style.background = 'color-mix(in srgb, var(--color-danger) 10%, transparent)'; e.currentTarget.style.color = 'var(--color-danger)'; }}
                        onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = 'var(--color-secondary)'; }}
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
