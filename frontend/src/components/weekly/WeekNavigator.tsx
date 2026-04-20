import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatDateRange } from '@/lib/utils';

interface Props {
  weekStart: Date;
  onPrev: () => void;
  onNext: () => void;
}

export function WeekNavigator({ weekStart, onPrev, onNext }: Props) {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 16,
    }}>
      <button className="btn btn-ghost" onClick={onPrev} style={{ padding: '4px 8px' }}>
        <ChevronLeft size={16} strokeWidth={1.5} />
        Prev
      </button>
      <span className="text-mono" style={{ fontSize: 14, fontWeight: 500, minWidth: 200, textAlign: 'center' }}>
        {formatDateRange(weekStart)}
      </span>
      <button className="btn btn-ghost" onClick={onNext} style={{ padding: '4px 8px' }}>
        Next
        <ChevronRight size={16} strokeWidth={1.5} />
      </button>
    </div>
  );
}
