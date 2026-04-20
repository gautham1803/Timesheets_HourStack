import React, { useState, useRef } from 'react';
import { Send } from 'lucide-react';

interface Props {
  onSend: (text: string) => void;
  disabled?: boolean;
}

export function ChatInput({ onSend, disabled }: Props) {
  const [value, setValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSend = () => {
    if (!value.trim() || disabled) return;
    onSend(value);
    setValue('');
    inputRef.current?.focus();
  };

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 8,
      padding: '12px 16px',
      borderTop: '1px solid var(--color-border)',
      background: 'var(--color-surface)',
      borderRadius: '0 0 20px 20px',
    }}>
      <input
        ref={inputRef}
        value={value}
        onChange={e => setValue(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
        placeholder="Ask anything..."
        disabled={disabled}
        style={{
          flex: 1, border: 'none', outline: 'none',
          fontSize: 14, padding: '8px 12px',
          background: 'var(--color-background)',
          borderRadius: 12, color: 'var(--color-primary)',
        }}
      />
      <button
        onClick={handleSend}
        disabled={disabled || !value.trim()}
        style={{
          width: 36, height: 36, borderRadius: '50%',
          border: 'none', cursor: disabled || !value.trim() ? 'default' : 'pointer',
          background: value.trim() ? 'var(--color-accent)' : 'var(--color-border)',
          color: '#fff',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          transition: 'all 0.15s',
          opacity: value.trim() ? 1 : 0.5,
        }}
      >
        <Send size={16} />
      </button>
    </div>
  );
}
