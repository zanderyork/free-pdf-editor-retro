'use client';

import React from 'react';
import Window from './Window';

interface DialogProps {
  title: string;
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  width?: number;
  footer?: React.ReactNode;
}

export default function Dialog({ title, open, onClose, children, width = 400, footer }: DialogProps) {
  if (!open) return null;

  return (
    <div className="w95-overlay" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()}>
        <Window title={title} onClose={onClose} style={{ width }}>
          <div style={{ padding: 12 }}>{children}</div>
          {footer && (
            <div style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: 6,
              padding: '0 12px 12px',
            }}>
              {footer}
            </div>
          )}
        </Window>
      </div>
    </div>
  );
}
