import React, { useEffect } from 'react';
import { useChatBot } from '@/hooks/useChatBot';
import { useAuth } from '@/providers/auth';
import { ChatBubble } from './ChatBubble';
import { ChatPanel } from './ChatPanel';

export function ChatBot() {
  const { isAuthenticated } = useAuth();
  const {
    messages, isTyping, isOpen, isMinimized, unreadCount,
    sendMessage, handleAction, toggle, close, minimize, clearChat,
  } = useChatBot();

  // Global Ctrl+/ shortcut + Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === '/') {
        e.preventDefault();
        toggle();
      }
      if (e.key === 'Escape' && isOpen) {
        close();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [toggle, close, isOpen]);

  if (!isAuthenticated) return null;

  return (
    <>
      <ChatBubble onClick={toggle} unreadCount={unreadCount} isOpen={isOpen && !isMinimized} />

      {isOpen && !isMinimized && (
        <ChatPanel
          messages={messages}
          isTyping={isTyping}
          onSend={sendMessage}
          onAction={handleAction}
          onClose={close}
          onMinimize={minimize}
          onClear={clearChat}
        />
      )}
    </>
  );
}
