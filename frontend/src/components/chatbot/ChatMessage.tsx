import React, { useState } from 'react';
import { type ChatMessage } from '@/hooks/useChatBot';
import { type ChatAction } from '@/lib/chatHandlers';
import { ActionPreview } from './ActionPreview';

interface Props {
  message: ChatMessage;
  onAction?: (action: ChatAction) => void;
}

function formatTimestamp(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// Simple markdown-like formatting
function formatText(text: string): React.ReactNode[] {
  const lines = text.split('\n');
  return lines.map((line, i) => {
    // Bold
    let formatted: React.ReactNode = line;
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    if (parts.length > 1) {
      formatted = parts.map((part, j) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return <strong key={j}>{part.slice(2, -2)}</strong>;
        }
        return part;
      });
    }
    return (
      <React.Fragment key={i}>
        {i > 0 && <br />}
        {formatted}
      </React.Fragment>
    );
  });
}

export function ChatMessageBubble({ message, onAction }: Props) {
  const [showTime, setShowTime] = useState(false);
  const isBot = message.role === 'bot';

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: isBot ? 'row' : 'row-reverse',
        alignItems: 'flex-start',
        gap: 8,
        padding: '4px 16px',
      }}
      onMouseEnter={() => setShowTime(true)}
      onMouseLeave={() => setShowTime(false)}
    >
      {/* Avatar */}
      {isBot && (
        <div style={{
          width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
          background: 'linear-gradient(135deg, #10B981, #059669)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 12, color: '#fff', marginTop: 2,
        }}>
          🤖
        </div>
      )}

      <div style={{ maxWidth: '80%', display: 'flex', flexDirection: 'column', gap: 4 }}>
        {/* Bubble */}
        <div style={{
          padding: '10px 14px',
          borderRadius: isBot ? '4px 18px 18px 18px' : '18px 4px 18px 18px',
          background: isBot ? 'var(--color-surface)' : 'var(--color-accent)',
          color: isBot ? 'var(--color-primary)' : '#fff',
          border: isBot ? '1px solid var(--color-border)' : 'none',
          fontSize: 13,
          lineHeight: 1.55,
          wordBreak: 'break-word',
          boxShadow: isBot ? '0 1px 3px rgba(0,0,0,0.04)' : '0 2px 6px rgba(16,185,129,0.3)',
        }}>
          {formatText(message.text)}
        </div>

        {/* Action chips */}
        {isBot && message.actions && message.actions.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, paddingLeft: 2 }}>
            {message.actions.map((action, i) => (
              <button
                key={i}
                onClick={() => onAction?.(action)}
                style={{
                  padding: '5px 12px',
                  fontSize: 12,
                  fontWeight: 600,
                  borderRadius: 16,
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                  border: action.variant === 'primary'
                    ? 'none'
                    : '1.5px solid var(--color-accent)',
                  background: action.variant === 'primary'
                    ? 'var(--color-accent)'
                    : 'transparent',
                  color: action.variant === 'primary'
                    ? '#fff'
                    : 'var(--color-accent)',
                }}
                onMouseEnter={e => {
                  if (action.variant !== 'primary') {
                    e.currentTarget.style.background = 'var(--color-accent)';
                    e.currentTarget.style.color = '#fff';
                  } else {
                    e.currentTarget.style.opacity = '0.85';
                  }
                }}
                onMouseLeave={e => {
                  if (action.variant !== 'primary') {
                    e.currentTarget.style.background = 'transparent';
                    e.currentTarget.style.color = 'var(--color-accent)';
                  } else {
                    e.currentTarget.style.opacity = '1';
                  }
                }}
              >
                {action.label}
              </button>
            ))}
          </div>
        )}

        {/* UI Component Previews (Agentic Actions) */}
        {message.uiComponent?.type === 'preview' && (
          <ActionPreview
            data={message.uiComponent.data}
            actionId={message.uiComponent.action}
            onAction={action => onAction?.(action)}
          />
        )}

        {/* Timestamp on hover */}
        <div style={{
          fontSize: 10, color: 'var(--color-secondary)',
          paddingLeft: 2, transition: 'all 0.2s ease-out',
          opacity: showTime ? 0.7 : 0,
          maxHeight: showTime ? 15 : 0,
          overflow: 'hidden',
          marginTop: showTime ? 2 : 0,
        }}>
          {formatTimestamp(message.timestamp)}
        </div>
      </div>
    </div>
  );
}
