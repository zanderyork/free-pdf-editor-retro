'use client';

import React, { useState, useEffect } from 'react';
import Window from '@/components/win95/Window';
import MenuBar from '@/components/win95/MenuBar';
import StatusBar from '@/components/win95/StatusBar';
import DropZone from '@/components/landing/DropZone';
import FeatureList from '@/components/landing/FeatureList';
import { FileText } from 'lucide-react';

const statusMessages = [
  'Ready',
  '100% client-side — your files never leave this machine',
  'Free and open source — forever',
  'No sign-up required',
  'Works offline once loaded',
  'Built with PDF.js and pdf-lib',
];

export default function Home() {
  const [statusIdx, setStatusIdx] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setStatusIdx((i) => (i + 1) % statusMessages.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div
      className="w95-desktop"
      style={{
        width: '100%',
        height: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Window
        title="📄 PDFSign — Free Document Editor"
        icon={<FileText size={14} color="white" />}
        style={{
          width: '100%',
          maxWidth: 560,
          boxShadow: '4px 4px 0 rgba(0,0,0,0.3)',
        }}
      >
        <MenuBar
          menus={[
            { label: 'File', items: [{ label: 'Open PDF...', shortcut: 'Ctrl+O' }, { separator: true, label: '' }, { label: 'Exit' }] },
            { label: 'Help', items: [{ label: 'About PDFSign' }] },
          ]}
        />
        <DropZone />
        <FeatureList />
        <StatusBar sections={[statusMessages[statusIdx]]} />
      </Window>
    </div>
  );
}
