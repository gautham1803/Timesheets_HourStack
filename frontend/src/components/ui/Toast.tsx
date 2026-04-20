/* eslint-disable react-refresh/only-export-components */
import React, { useState } from 'react';
import { X } from 'lucide-react';

interface ToastMessage {
  id: number;
  message: string;
  type: 'info' | 'error' | 'success';
}

let toastId = 0;
let addToastFn: ((msg: string, type?: 'info' | 'error' | 'success') => void) | null = null;

export function showToast(message: string, type: 'info' | 'error' | 'success' = 'info') {
  addToastFn?.(message, type);
}

export function ToastContainer() {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  addToastFn = (message: string, type: 'info' | 'error' | 'success' = 'info') => {
    const id = ++toastId;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  return (
    <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 100, display: 'flex', flexDirection: 'column', gap: 8 }}>
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`toast ${t.type === 'error' ? 'toast-error' : ''}`}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            borderColor: t.type === 'success' ? 'var(--color-success)' : undefined,
            color: t.type === 'success' ? 'var(--color-success)' : undefined,
          }}
        >
          <span>{t.message}</span>
          <button
            onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: 'inherit' }}
          >
            <X size={14} strokeWidth={1.5} />
          </button>
        </div>
      ))}
    </div>
  );
}
