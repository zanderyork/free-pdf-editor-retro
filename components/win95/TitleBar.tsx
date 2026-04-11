'use client';

import React from 'react';

interface TitleBarProps {
  title: string;
  icon?: React.ReactNode;
  onClose?: () => void;
  active?: boolean;
}

export default function TitleBar({ title, icon, onClose, active = true }: TitleBarProps) {
  return (
    <div className={`w95-titlebar ${!active ? 'w95-titlebar-inactive' : ''}`}>
      {icon && <span style={{ marginRight: 4, display: 'flex', alignItems: 'center' }}>{icon}</span>}
      <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {title}
      </span>
      <div style={{ display: 'flex', gap: 2, marginLeft: 8 }}>
        <button className="w95-control-btn" aria-label="Minimize">_</button>
        <button className="w95-control-btn" aria-label="Maximize">□</button>
        <button className="w95-control-btn" onClick={onClose} aria-label="Close">✕</button>
      </div>
    </div>
  );
}
