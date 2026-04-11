'use client';

import React from 'react';

interface StatusBarProps {
  sections: string[];
}

export default function StatusBar({ sections }: StatusBarProps) {
  return (
    <div className="w95-statusbar">
      {sections.map((text, i) => (
        <div
          key={i}
          className="w95-statusbar-section"
          style={i === 0 ? { flex: 3 } : {}}
        >
          {text}
        </div>
      ))}
    </div>
  );
}
