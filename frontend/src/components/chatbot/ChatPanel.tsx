import React, { useRef, useEffect } from 'react';
import { Minus, X, Trash2, Keyboard } from 'lucide-react';
import { type ChatMessage as ChatMessageType } from '@/hooks/useChatBot';
import { type ChatAction } from '@/lib/chatHandlers';
import { ChatMessageBubble } from './ChatMessage';
import { TypingIndicator } from './TypingIndicator';
import { QuickActions } from './QuickActions';
import { ChatInput } from './ChatInput';

interface Props {
  messages: ChatMessageType[];
  isTyping: boolean;
  onSend: (text: string) => void;
  onAction: (action: ChatAction) => void;
  onClose: () => void;
  onMinimize: () => void;
  onClear: () => void;
}

export function ChatPanel({ messages, isTyping, onSend, onAction, onClose, onMinimize, onClear }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  return (
    <div
      className="chatPanelSlideLeft"
      style={{
        position: 'fixed',
        top: 24,
        right: 24,
        bottom: 24,
        width: 380,
        borderRadius: 20,
        background: 'var(--color-background)',
        border: '1px solid var(--color-border)',
        boxShadow: '-10px 0 60px rgba(0,0,0,0.15)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        zIndex: 1000,
      }}
    >
      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '14px 16px',
        background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
        color: '#fff',
        flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 32, height: 32, borderRadius: '50%',
            background: 'rgba(255,255,255,0.2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 16,
          }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2z" />
              <circle cx="9" cy="13" r="1" fill="currentColor" />
              <circle cx="15" cy="13" r="1" fill="currentColor" />
              <path d="M9 17h6" />
            </svg>
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, letterSpacing: '-0.01em' }}>HourStack AI</div>
            <div style={{ fontSize: 11, opacity: 0.85, display: 'flex', alignItems: 'center', gap: 4 }}>
              <span style={{
                width: 6, height: 6, borderRadius: '50%',
                background: '#4ADE80', display: 'inline-block',
              }} />
              Online
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          {/* Clear chat */}
          <button
            onClick={onClear}
            title="Clear conversation"
            style={{
              background: 'rgba(255,255,255,0.15)', border: 'none',
              borderRadius: 8, padding: 6, cursor: 'pointer',
              color: '#fff', display: 'flex', transition: 'background 0.15s',
            }}
            onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.25)'}
            onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.15)'}
          >
            <Trash2 size={13} />
          </button>
          <button
            onClick={onMinimize}
            title="Minimize"
            style={{
              background: 'rgba(255,255,255,0.15)', border: 'none',
              borderRadius: 8, padding: 6, cursor: 'pointer',
              color: '#fff', display: 'flex', transition: 'background 0.15s',
            }}
            onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.25)'}
            onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.15)'}
          >
            <Minus size={14} />
          </button>
          <button
            onClick={onClose}
            title="Close"
            style={{
              background: 'rgba(255,255,255,0.15)', border: 'none',
              borderRadius: 8, padding: 6, cursor: 'pointer',
              color: '#fff', display: 'flex', transition: 'background 0.15s',
            }}
            onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.25)'}
            onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.15)'}
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div
        ref={scrollRef}
        className="chatScrollArea"
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '12px 0',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        {messages.length === 0 && (
          <div style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center',
            justifyContent: 'center', height: '100%', opacity: 0.5,
            padding: '40px 20px', textAlign: 'center',
          }}>
            <Keyboard size={32} style={{ marginBottom: 12, color: 'var(--color-secondary)' }} />
            <p style={{ fontSize: 13, color: 'var(--color-secondary)', margin: 0 }}>
              Type a message or use <strong>Ctrl+/</strong> to toggle
            </p>
          </div>
        )}
        {messages.map(msg => (
          <ChatMessageBubble key={msg.id} message={msg} onAction={onAction} />
        ))}
        {isTyping && <TypingIndicator />}
      </div>

      {/* Quick actions */}
      <QuickActions onAction={onAction} />

      {/* Input */}
      <ChatInput onSend={onSend} disabled={isTyping} />
    </div>
  );
}
