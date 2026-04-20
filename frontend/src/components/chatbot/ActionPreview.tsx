import React, { useState } from 'react';
import { AlertTriangle, User, CheckCircle } from 'lucide-react';
import { type ChatAction } from '@/lib/chatHandlers';

interface Props {
  data: {
    title: string;
    description: string;
    users?: Array<{ id: string; name: string; hours?: number; target?: number }>;
    actionLabel: string;
  };
  actionId: string;
  onAction: (action: ChatAction) => void;
}

export function ActionPreview({ data, actionId, onAction }: Props) {
  const [loading, setLoading] = useState(false);

  const handleApprove = () => {
    setLoading(true);
    onAction({
      intent: actionId,
      label: data.actionLabel,
      variant: 'primary',
      params: data // Pass all data through to the handler
    });
  };

  const handleCancel = () => {
    onAction({
      intent: 'CANCEL_ACTION',
      label: 'Cancel',
    });
  };

  return (
    <div style={{
      background: 'var(--color-surface)',
      border: '1px solid var(--color-border)',
      borderRadius: 12,
      padding: 16,
      marginTop: 8,
      boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
      width: '100%',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        <AlertTriangle size={16} color="var(--color-accent)" />
        <h4 style={{ margin: 0, fontSize: 13, fontWeight: 700, color: 'var(--color-primary)' }}>
          {data.title}
        </h4>
      </div>
      
      <p style={{ margin: '0 0 12px 0', fontSize: 12, color: 'var(--color-secondary)' }}>
        {data.description}
      </p>

      {/* Render internal lists if provided */}
      {data.users && data.users.length > 0 && (
        <div style={{
          background: 'rgba(0,0,0,0.02)',
          border: '1px solid var(--color-border)',
          borderRadius: 8,
          padding: 8,
          marginBottom: 12,
          maxHeight: 120,
          overflowY: 'auto',
        }}>
          {data.users.map((u, i) => (
            <div key={i} style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '4px 0',
              borderBottom: i < data.users!.length - 1 ? '1px solid var(--color-border)' : 'none',
              fontSize: 12,
              color: 'var(--color-primary)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <User size={12} color="var(--color-secondary)" />
                <strong>{u.name}</strong>
              </div>
              {u.hours !== undefined && (
                <span style={{ fontSize: 11, color: 'var(--color-secondary)' }}>
                  {u.hours}h / {u.target || 40}h
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Buttons */}
      <div style={{ display: 'flex', gap: 8 }}>
        <button
          onClick={handleApprove}
          disabled={loading}
          style={{
            flex: 1,
            padding: '8px 0',
            background: 'var(--color-accent)',
            color: '#fff',
            border: 'none',
            borderRadius: 6,
            fontSize: 12,
            fontWeight: 600,
            cursor: loading ? 'wait' : 'pointer',
            opacity: loading ? 0.7 : 1,
          }}
        >
          {loading ? 'Processing...' : data.actionLabel}
        </button>
        <button
          onClick={handleCancel}
          disabled={loading}
          style={{
            flex: 1,
            padding: '8px 0',
            background: 'transparent',
            color: 'var(--color-secondary)',
            border: '1px solid var(--color-border)',
            borderRadius: 6,
            fontSize: 12,
            fontWeight: 600,
            cursor: loading ? 'wait' : 'pointer',
          }}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
