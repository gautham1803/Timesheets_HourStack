import React, { useState } from 'react';
import { Sparkles, MessageCircle } from 'lucide-react';

interface Props {
  onClick: () => void;
  unreadCount: number;
  isOpen: boolean;
}

export function ChatBubble({ onClick, unreadCount, isOpen }: Props) {
  const [isHovered, setIsHovered] = useState(false);

  if (isOpen) return null; // Hide when panel is open

  return (
    <button
      onClick={onClick}
      title="HourStack AI (Ctrl+/)"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        position: 'fixed',
        right: 0,
        top: '50%',
        transform: `translateY(-50%) ${isHovered ? 'translateX(0)' : 'translateX(4px)'}`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 6,
        padding: '16px 10px',
        border: 'none',
        borderRadius: '16px 0 0 16px',
        cursor: 'pointer',
        background: 'linear-gradient(180deg, #10B981 0%, #059669 100%)',
        color: '#fff',
        fontSize: 10,
        fontWeight: 700,
        fontFamily: 'inherit',
        letterSpacing: '0.05em',
        boxShadow: isHovered
          ? '-6px 0 24px rgba(16, 185, 129, 0.4)'
          : '-2px 0 12px rgba(16, 185, 129, 0.2)',
        transition: 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
        zIndex: 999,
        writingMode: 'vertical-rl',
        textOrientation: 'mixed',
      }}
    >
      {/* Sparkle icon */}
      <Sparkles size={18} style={{ writingMode: 'horizontal-tb' }} />

      {/* Vertical text */}
      <span style={{
        writingMode: 'vertical-rl',
        textOrientation: 'mixed',
        letterSpacing: '0.12em',
        fontSize: 11,
        fontWeight: 700,
      }}>
        AI
      </span>

      {/* Unread badge */}
      {unreadCount > 0 && (
        <span style={{
          position: 'absolute', top: -4, left: -4,
          background: '#dc2626', color: '#fff',
          fontSize: 9, fontWeight: 700,
          width: 18, height: 18, borderRadius: '50%',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          border: '2px solid var(--color-background)',
          writingMode: 'horizontal-tb',
          animation: 'chatPulse 2s ease-in-out infinite',
        }}>
          {unreadCount > 9 ? '9+' : unreadCount}
        </span>
      )}
    </button>
  );
}
