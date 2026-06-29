'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from '@/lib/store';
import { exportPdf, downloadPdf } from '@/lib/pdf-engine';
import TitleBar from '@/components/win95/TitleBar';
import MenuBar, { type MenuGroup } from '@/components/win95/MenuBar';
import StatusBar from '@/components/win95/StatusBar';
import EditorToolbar from '@/components/editor/EditorToolbar';
import PDFViewer from '@/components/editor/PDFViewer';
import PageThumbnails from '@/components/editor/PageThumbnails';
import PropertiesPanel from '@/components/editor/PropertiesPanel';
import SignaturePadModal from '@/components/editor/SignaturePad';
import Dialog from '@/components/win95/Dialog';
import { FileText } from 'lucide-react';

export default function EditorPage() {
  const router = useRouter();
  const pdfFile = useStore((s) => s.pdfFile);
  const pdfBytes = useStore((s) => s.pdfBytes);
  const annotations = useStore((s) => s.annotations);
  const pageOrder = useStore((s) => s.pageOrder);
  const pageRotations = useStore((s) => s.pageRotations);
  const currentPage = useStore((s) => s.currentPage);
  const totalPages = useStore((s) => s.totalPages);
  const zoom = useStore((s) => s.zoom);
  const setZoom = useStore((s) => s.setZoom);
  const activeTool = useStore((s) => s.activeTool);
  const setActiveTool = useStore((s) => s.setActiveTool);
  const deleteSelected = useStore((s) => s.deleteSelected);
  const selectedId = useStore((s) => s.selectedId);
  const setSelectedId = useStore((s) => s.setSelectedId);
  const copySelected = useStore((s) => s.copySelected);
  const cutSelected = useStore((s) => s.cutSelected);
  const pasteClipboard = useStore((s) => s.pasteClipboard);
  const duplicateSelected = useStore((s) => s.duplicateSelected);
  const clipboard = useStore((s) => s.clipboard);
  const undo = useStore((s) => s.undo);
  const redo = useStore((s) => s.redo);
  const setCurrentPage = useStore((s) => s.setCurrentPage);
  const clearPdf = useStore((s) => s.clearPdf);
  const setStatusMessage = useStore((s) => s.setStatusMessage);
  const statusMessage = useStore((s) => s.statusMessage);

  const [signatureOpen, setSignatureOpen] = useState(false);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [redactWarning, setRedactWarning] = useState(false);

  // Displayed status text is derived directly from the store; the effect only
  // schedules clearing it (no synchronous setState inside the effect body).
  const statusText = statusMessage?.text ?? 'Ready';

  useEffect(() => {
    if (!pdfFile) {
      router.push('/');
    }
  }, [pdfFile, router]);

  useEffect(() => {
    if (!statusMessage) return;
    const timer = setTimeout(() => setStatusMessage(null), 4000);
    return () => clearTimeout(timer);
  }, [statusMessage, setStatusMessage]);

  const showStatus = useCallback((text: string, type: 'info' | 'success' | 'warning' | 'error' = 'info') => {
    setStatusMessage({ text, type, timestamp: Date.now() });
  }, [setStatusMessage]);

  const handleSave = useCallback(async () => {
    if (!pdfBytes) return;

    const hasRedact = annotations.some((a) => a.type === 'redact');
    if (hasRedact && !redactWarning) {
      setRedactWarning(true);
      return;
    }

    showStatus('Exporting PDF...', 'info');
    try {
      const exportedBytes = await exportPdf(pdfBytes, annotations, pageOrder, pageRotations);
      const baseName = pdfFile?.name?.replace('.pdf', '') || 'document';
      downloadPdf(exportedBytes, `${baseName}-signed.pdf`);
      showStatus('PDF saved successfully!', 'success');
      setSaveDialogOpen(true);
    } catch (err) {
      showStatus(`Export failed: ${err instanceof Error ? err.message : 'Unknown error'}`, 'error');
    }
    setRedactWarning(false);
  }, [pdfBytes, annotations, pageOrder, pageRotations, pdfFile, redactWarning, showStatus]);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

    if (e.ctrlKey || e.metaKey) {
      switch (e.key.toLowerCase()) {
        case 'z':
          e.preventDefault();
          if (e.shiftKey) redo();
          else undo();
          return;
        case 'y':
          e.preventDefault();
          redo();
          return;
        case 's':
          e.preventDefault();
          handleSave();
          return;
        case 'c':
          e.preventDefault();
          copySelected();
          return;
        case 'x':
          e.preventDefault();
          cutSelected();
          return;
        case 'v':
          e.preventDefault();
          pasteClipboard();
          return;
        case 'd':
          e.preventDefault();
          duplicateSelected();
          return;
        case '0':
          e.preventDefault();
          setZoom(1);
          return;
      }
      return;
    }

    switch (e.key.toLowerCase()) {
      case 'v': setActiveTool('select'); break;
      case 's': setSignatureOpen(true); break;
      case 't': setActiveTool('text'); break;
      case 'h': setActiveTool('highlight'); break;
      case 'r': setActiveTool('redact'); break;
      case 'd': setActiveTool('date'); break;
      case 'c': setActiveTool('check'); break;
      case 'delete':
      case 'backspace':
        deleteSelected();
        break;
      case 'escape':
        setActiveTool('select');
        setSelectedId(null);
        break;
      case '=':
      case '+':
        setZoom(zoom + 0.25);
        break;
      case '-':
        setZoom(zoom - 0.25);
        break;
      case 'arrowleft':
        if (currentPage > 1) setCurrentPage(currentPage - 1);
        break;
      case 'arrowright':
        if (currentPage < totalPages) setCurrentPage(currentPage + 1);
        break;
    }
  }, [
    zoom, currentPage, totalPages,
    setActiveTool, setZoom, setCurrentPage, deleteSelected,
    setSelectedId, undo, redo, handleSave,
    copySelected, cutSelected, pasteClipboard, duplicateSelected,
  ]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const menus: MenuGroup[] = [
    {
      label: 'File',
      items: [
        { label: 'Save As...', shortcut: 'Ctrl+S', onClick: handleSave },
        { separator: true, label: '' },
        { label: 'Close', onClick: () => { clearPdf(); router.push('/'); } },
      ],
    },
    {
      label: 'Edit',
      items: [
        { label: 'Undo', shortcut: 'Ctrl+Z', onClick: undo },
        { label: 'Redo', shortcut: 'Ctrl+Y', onClick: redo },
        { separator: true, label: '' },
        { label: 'Cut', shortcut: 'Ctrl+X', onClick: cutSelected, disabled: !selectedId },
        { label: 'Copy', shortcut: 'Ctrl+C', onClick: copySelected, disabled: !selectedId },
        { label: 'Paste', shortcut: 'Ctrl+V', onClick: pasteClipboard, disabled: !clipboard },
        { label: 'Duplicate', shortcut: 'Ctrl+D', onClick: duplicateSelected, disabled: !selectedId },
        { separator: true, label: '' },
        { label: 'Delete', shortcut: 'Del', onClick: deleteSelected, disabled: !selectedId },
      ],
    },
    {
      label: 'Tools',
      items: [
        { label: 'Select / Move', shortcut: 'V', onClick: () => setActiveTool('select') },
        { label: 'Signature...', shortcut: 'S', onClick: () => setSignatureOpen(true) },
        { label: 'Text', shortcut: 'T', onClick: () => setActiveTool('text') },
        { label: 'Highlight', shortcut: 'H', onClick: () => setActiveTool('highlight') },
        { label: 'Redact', shortcut: 'R', onClick: () => setActiveTool('redact') },
        { label: 'Date Stamp', shortcut: 'D', onClick: () => setActiveTool('date') },
        { label: 'Checkmark', shortcut: 'C', onClick: () => setActiveTool('check') },
      ],
    },
    {
      label: 'View',
      items: [
        { label: 'Zoom In', shortcut: '+', onClick: () => setZoom(zoom + 0.25) },
        { label: 'Zoom Out', shortcut: '-', onClick: () => setZoom(zoom - 0.25) },
        { label: 'Fit Page', shortcut: 'Ctrl+0', onClick: () => setZoom(1) },
        { separator: true, label: '' },
        { label: '50%', onClick: () => setZoom(0.5) },
        { label: '75%', onClick: () => setZoom(0.75) },
        { label: '100%', onClick: () => setZoom(1) },
        { label: '125%', onClick: () => setZoom(1.25) },
        { label: '150%', onClick: () => setZoom(1.5) },
        { label: '200%', onClick: () => setZoom(2) },
      ],
    },
    {
      label: 'Help',
      items: [
        { label: 'About PDFSign', onClick: () => showStatus('PDFSign — Free PDF Editor & Signer. 100% browser-based.', 'info') },
      ],
    },
  ];

  if (!pdfFile) return null;

  const toolLabel = {
    select: 'Select',
    signature: 'Signature',
    text: 'Text',
    highlight: 'Highlight',
    redact: 'Redact',
    date: 'Date Stamp',
    check: 'Checkmark',
  }[activeTool];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: 'var(--w95-gray)' }}>
      <TitleBar
        title={`📄 PDFSign — ${pdfFile.name}`}
        icon={<FileText size={14} color="white" />}
        onClose={() => { clearPdf(); router.push('/'); }}
      />
      <MenuBar menus={menus} />
      <EditorToolbar
        onSignature={() => setSignatureOpen(true)}
        onSave={handleSave}
      />
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        <PageThumbnails />
        <PDFViewer />
        <PropertiesPanel />
      </div>
      <StatusBar sections={[
        statusText,
        `Page ${currentPage} of ${totalPages}`,
        `${Math.round(zoom * 100)}%`,
        `Tool: ${toolLabel}`,
        `${annotations.length} annotation${annotations.length !== 1 ? 's' : ''}`,
      ]} />

      <SignaturePadModal open={signatureOpen} onClose={() => setSignatureOpen(false)} />

      <Dialog
        title="Redaction Warning"
        open={redactWarning}
        onClose={() => setRedactWarning(false)}
        width={380}
        footer={
          <>
            <button className="w95-button" style={{ width: 80 }} onClick={() => setRedactWarning(false)}>
              Cancel
            </button>
            <button className="w95-button" style={{ width: 80 }} onClick={handleSave}>
              Continue
            </button>
          </>
        }
      >
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
          <span style={{ fontSize: 32 }}>⚠️</span>
          <div>
            <div style={{ fontWeight: 'bold', marginBottom: 4 }}>Permanent Redaction</div>
            <div>Redacted areas will be permanently covered with black rectangles. The original content beneath them cannot be recovered. Continue?</div>
          </div>
        </div>
      </Dialog>

      <Dialog
        title="Save Complete"
        open={saveDialogOpen}
        onClose={() => setSaveDialogOpen(false)}
        width={320}
        footer={
          <button className="w95-button" style={{ width: 80 }} onClick={() => setSaveDialogOpen(false)}>
            OK
          </button>
        }
      >
        <div style={{ textAlign: 'center', padding: 8 }}>
          <div style={{ fontSize: 24, marginBottom: 8 }}>✅</div>
          <div style={{ fontWeight: 'bold' }}>Your PDF has been saved!</div>
          <div style={{ color: 'var(--w95-dark)', marginTop: 4 }}>
            Check your downloads folder.
          </div>
        </div>
      </Dialog>
    </div>
  );
}
