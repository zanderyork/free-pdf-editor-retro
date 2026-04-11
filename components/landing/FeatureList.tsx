'use client';

import React from 'react';
import { PenLine, Type, EyeOff, Highlighter, Download, Heart, Code } from 'lucide-react';

const features = [
  { icon: <PenLine size={14} />, label: 'Draw Signature' },
  { icon: <Type size={14} />, label: 'Add Text' },
  { icon: <EyeOff size={14} />, label: 'Redact' },
  { icon: <Highlighter size={14} />, label: 'Highlight' },
  { icon: <Download size={14} />, label: 'Export PDF' },
  { icon: <Heart size={14} />, label: '100% Free' },
  { icon: <Code size={14} />, label: 'Open Source' },
];

export default function FeatureList() {
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 6,
        padding: '8px 20px 16px',
        justifyContent: 'center',
      }}
    >
      {features.map((f) => (
        <div
          key={f.label}
          className="w95-inset"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '4px 10px',
            fontSize: 11,
            background: 'var(--w95-gray)',
            borderTop: '2px solid var(--w95-darker)',
            borderLeft: '2px solid var(--w95-darker)',
            borderRight: '2px solid var(--w95-white)',
            borderBottom: '2px solid var(--w95-white)',
          }}
        >
          {f.icon}
          {f.label}
        </div>
      ))}
    </div>
  );
}
