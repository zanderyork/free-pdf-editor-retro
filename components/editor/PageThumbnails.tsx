'use client';

import React, { useRef, useEffect, useCallback, useState } from 'react';
import { useStore } from '@/lib/store';
import { loadPdfDocument, renderPageThumbnail, type PDFDocProxy } from '@/lib/pdf-renderer';

export default function PageThumbnails() {
  const pdfBytes = useStore((s) => s.pdfBytes);
  const totalPages = useStore((s) => s.totalPages);
  const currentPage = useStore((s) => s.currentPage);
  const setCurrentPage = useStore((s) => s.setCurrentPage);
  const pageOrder = useStore((s) => s.pageOrder);
  const deletePage = useStore((s) => s.deletePage);
  const rotatePage = useStore((s) => s.rotatePage);

  const [pdfDoc, setPdfDoc] = useState<PDFDocProxy | null>(null);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; page: number } | null>(null);
  const canvasRefs = useRef<Map<number, HTMLCanvasElement>>(new Map());

  useEffect(() => {
    if (!pdfBytes) return;
    loadPdfDocument(pdfBytes).then(setPdfDoc);
  }, [pdfBytes]);

  useEffect(() => {
    if (!pdfDoc) return;
    pageOrder.forEach((pageNum) => {
      const canvas = canvasRefs.current.get(pageNum);
      if (canvas) {
        renderPageThumbnail(pdfDoc, pageNum, canvas, 130);
      }
    });
  }, [pdfDoc, pageOrder]);

  const setCanvasRef = useCallback((pageNum: number) => (el: HTMLCanvasElement | null) => {
    if (el) {
      canvasRefs.current.set(pageNum, el);
    }
  }, []);

  const handleContextMenu = useCallback((e: React.MouseEvent, page: number) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, page });
  }, []);

  useEffect(() => {
    if (!contextMenu) return;
    const handler = () => setContextMenu(null);
    document.addEventListener('click', handler);
    return () => document.removeEventListener('click', handler);
  }, [contextMenu]);

  if (totalPages === 0) return null;

  return (
    <div
      className="w95-scrollbar"
      style={{
        width: 160,
        background: 'var(--w95-gray)',
        borderRight: '2px solid var(--w95-darker)',
        overflowY: 'auto',
        padding: 8,
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
      }}
    >
      {pageOrder.map((pageNum, idx) => (
        <div
          key={pageNum}
          onClick={() => setCurrentPage(pageNum)}
          onContextMenu={(e) => handleContextMenu(e, pageNum)}
          style={{
            cursor: 'pointer',
            textAlign: 'center',
          }}
        >
          <div
            className="w95-inset"
            style={{
              padding: 2,
              background: currentPage === pageNum ? '#e0e0ff' : 'var(--w95-white)',
              outline: currentPage === pageNum ? '2px solid var(--w95-blue)' : 'none',
            }}
          >
            <canvas
              ref={setCanvasRef(pageNum)}
              style={{ display: 'block', width: '100%', height: 'auto' }}
            />
          </div>
          <div style={{
            fontSize: 10,
            marginTop: 2,
            color: currentPage === pageNum ? 'var(--w95-blue)' : 'var(--w95-black)',
            fontWeight: currentPage === pageNum ? 'bold' : 'normal',
          }}>
            {idx + 1}
          </div>
        </div>
      ))}
      <div style={{ fontSize: 10, textAlign: 'center', color: 'var(--w95-dark)', marginTop: 4 }}>
        Page {pageOrder.indexOf(currentPage) + 1} of {totalPages}
      </div>

      {contextMenu && (
        <div
          className="w95-dropdown"
          style={{
            position: 'fixed',
            left: contextMenu.x,
            top: contextMenu.y,
            zIndex: 99999,
          }}
        >
          <div
            className="w95-dropdown-item"
            onClick={() => { rotatePage(contextMenu.page, 90); setContextMenu(null); }}
          >
            Rotate 90° CW
          </div>
          <div
            className="w95-dropdown-item"
            onClick={() => { rotatePage(contextMenu.page, -90); setContextMenu(null); }}
          >
            Rotate 90° CCW
          </div>
          <div className="w95-dropdown-separator" />
          <div
            className="w95-dropdown-item"
            onClick={() => {
              if (totalPages > 1) {
                deletePage(contextMenu.page);
              }
              setContextMenu(null);
            }}
            data-disabled={totalPages <= 1 || undefined}
          >
            Delete Page
          </div>
        </div>
      )}
    </div>
  );
}
