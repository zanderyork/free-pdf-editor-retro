'use client';

import React from 'react';
import Toolbar, { type ToolbarButton } from '@/components/win95/Toolbar';
import { useStore, type ToolType } from '@/lib/store';
import {
  MousePointer2, PenLine, Type, Highlighter, EyeOff,
  Calendar, Check, ZoomIn, ZoomOut, RotateCw,
  Download, Undo2, Redo2,
} from 'lucide-react';

interface EditorToolbarProps {
  onSignature: () => void;
  onSave: () => void;
}

export default function EditorToolbar({ onSignature, onSave }: EditorToolbarProps) {
  const activeTool = useStore((s) => s.activeTool);
  const setActiveTool = useStore((s) => s.setActiveTool);
  const zoom = useStore((s) => s.zoom);
  const setZoom = useStore((s) => s.setZoom);
  const undo = useStore((s) => s.undo);
  const redo = useStore((s) => s.redo);
  const rotatePage = useStore((s) => s.rotatePage);
  const currentPage = useStore((s) => s.currentPage);
  const undoStack = useStore((s) => s.undoStack);
  const redoStack = useStore((s) => s.redoStack);

  const sz = 15;

  const toolBtn = (id: ToolType, icon: React.ReactNode, label: string): ToolbarButton => ({
    id,
    icon,
    label,
    active: activeTool === id,
    onClick: () => {
      if (id === 'signature') {
        onSignature();
      } else {
        setActiveTool(id);
      }
    },
  });

  const buttons: ToolbarButton[] = [
    toolBtn('select', <MousePointer2 size={sz} />, 'Select / Move (V)'),
    { id: 'sep1', icon: null, label: '', separator: true },
    toolBtn('signature', <PenLine size={sz} />, 'Signature (S)'),
    toolBtn('text', <Type size={sz} />, 'Text (T)'),
    toolBtn('highlight', <Highlighter size={sz} />, 'Highlight (H)'),
    toolBtn('redact', <EyeOff size={sz} />, 'Redact (R)'),
    toolBtn('date', <Calendar size={sz} />, 'Date Stamp (D)'),
    toolBtn('check', <Check size={sz} />, 'Checkmark (C)'),
    { id: 'sep2', icon: null, label: '', separator: true },
    {
      id: 'undo',
      icon: <Undo2 size={sz} style={undoStack.length === 0 ? { opacity: 0.4 } : {}} />,
      label: 'Undo (Ctrl+Z)',
      onClick: undo,
    },
    {
      id: 'redo',
      icon: <Redo2 size={sz} style={redoStack.length === 0 ? { opacity: 0.4 } : {}} />,
      label: 'Redo (Ctrl+Y)',
      onClick: redo,
    },
    { id: 'sep3', icon: null, label: '', separator: true },
    {
      id: 'zoom-in',
      icon: <ZoomIn size={sz} />,
      label: `Zoom In (+) — ${Math.round(zoom * 100)}%`,
      onClick: () => setZoom(zoom + 0.25),
    },
    {
      id: 'zoom-out',
      icon: <ZoomOut size={sz} />,
      label: `Zoom Out (-) — ${Math.round(zoom * 100)}%`,
      onClick: () => setZoom(zoom - 0.25),
    },
    {
      id: 'rotate',
      icon: <RotateCw size={sz} />,
      label: 'Rotate Page 90°',
      onClick: () => rotatePage(currentPage, 90),
    },
    { id: 'sep4', icon: null, label: '', separator: true },
    {
      id: 'save',
      icon: <Download size={sz} />,
      label: 'Save As... (Ctrl+S)',
      onClick: onSave,
    },
  ];

  return <Toolbar buttons={buttons} />;
}
