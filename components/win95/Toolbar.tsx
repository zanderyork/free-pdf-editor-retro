'use client';

import React, { useState } from 'react';

export interface ToolbarButton {
  id: string;
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  onClick?: () => void;
  separator?: boolean;
}

interface ToolbarProps {
  buttons: ToolbarButton[];
}

export default function Toolbar({ buttons }: ToolbarProps) {
  const [tooltip, setTooltip] = useState<{ text: string; x: number; y: number } | null>(null);

  return (
    <div
      className="w95-raised"
      style={{
        display: 'flex',
        alignItems: 'center',
        padding: '2px 4px',
        gap: 1,
        borderTop: 'none',
        borderLeft: 'none',
        borderRight: 'none',
      }}
    >
      {buttons.map((btn) => {
        if (btn.separator) {
          return (
            <div
              key={btn.id}
              style={{
                width: 2,
                height: 22,
                borderLeft: '1px solid var(--w95-dark)',
                borderRight: '1px solid var(--w95-white)',
                margin: '0 3px',
              }}
            />
          );
        }
        return (
          <button
            key={btn.id}
            className={btn.active ? 'w95-button-active' : ''}
            onClick={btn.onClick}
            onMouseEnter={(e) => {
              const rect = (e.target as HTMLElement).getBoundingClientRect();
              setTooltip({ text: btn.label, x: rect.left, y: rect.bottom + 4 });
            }}
            onMouseLeave={() => setTooltip(null)}
            style={{
              width: 28,
              height: 26,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 0,
              ...(btn.active
                ? {
                    borderTop: '2px solid var(--w95-darker)',
                    borderLeft: '2px solid var(--w95-darker)',
                    borderRight: '2px solid var(--w95-white)',
                    borderBottom: '2px solid var(--w95-white)',
                    background: '#b0b0b0',
                  }
                : {
                    borderTop: '2px solid var(--w95-white)',
                    borderLeft: '2px solid var(--w95-white)',
                    borderRight: '2px solid var(--w95-darker)',
                    borderBottom: '2px solid var(--w95-darker)',
                    background: 'var(--w95-gray)',
                  }),
              cursor: 'pointer',
              fontFamily: 'inherit',
              fontSize: '11px',
            }}
            aria-label={btn.label}
          >
            {btn.icon}
          </button>
        );
      })}
      {tooltip && (
        <div
          className="w95-tooltip"
          style={{ left: tooltip.x, top: tooltip.y }}
        >
          {tooltip.text}
        </div>
      )}
    </div>
  );
}
