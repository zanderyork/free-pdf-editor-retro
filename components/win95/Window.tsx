'use client';

import React from 'react';
import TitleBar from './TitleBar';

interface WindowProps {
  title: string;
  icon?: React.ReactNode;
  onClose?: () => void;
  children: React.ReactNode;
  style?: React.CSSProperties;
  className?: string;
  active?: boolean;
}

export default function Window({ title, icon, onClose, children, style, className, active = true }: WindowProps) {
  return (
    <div
      className={`w95-raised ${className || ''}`}
      style={{
        display: 'flex',
        flexDirection: 'column',
        ...style,
      }}
    >
      <TitleBar title={title} icon={icon} onClose={onClose} active={active} />
      {children}
    </div>
  );
}
