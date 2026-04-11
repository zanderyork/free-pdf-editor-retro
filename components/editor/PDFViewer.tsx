'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { useStore } from '@/lib/store';
import { loadPdfDocument, renderPageToCanvas, clearRenderCache, type PDFDocProxy } from '@/lib/pdf-renderer';
import AnnotationLayer from './AnnotationLayer';

export default function PDFViewer() {
  const pdfBytes = useStore((s) => s.pdfBytes);
  const currentPage = useStore((s) => s.currentPage);
  const zoom = useStore((s) => s.zoom);
  const setTotalPages = useStore((s) => s.setTotalPages);
  const totalPages = useStore((s) => s.totalPages);
  const setCurrentPage = useStore((s) => s.setCurrentPage);
  const pageRotations = useStore((s) => s.pageRotations);

  const [pdfDoc, setPdfDoc] = useState<PDFDocProxy | null>(null);
  const [pageSize, setPageSize] = useState<{ width: number; height: number }>({ width: 0, height: 0 });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const renderingRef = useRef(false);

  useEffect(() => {
    if (!pdfBytes) return;
    let cancelled = false;
    clearRenderCache();
    loadPdfDocument(pdfBytes).then((doc) => {
      if (cancelled) return;
      setPdfDoc(doc);
      setTotalPages(doc.numPages);
    });
    return () => { cancelled = true; };
  }, [pdfBytes, setTotalPages]);

  const renderPage = useCallback(async () => {
    if (!pdfDoc || !canvasRef.current || renderingRef.current) return;
    renderingRef.current = true;
    try {
      const rotation = pageRotations[currentPage] || 0;
      const size = await renderPageToCanvas(pdfDoc, currentPage, canvasRef.current, zoom, rotation);
      setPageSize(size);
    } finally {
      renderingRef.current = false;
    }
  }, [pdfDoc, currentPage, zoom, pageRotations]);

  useEffect(() => {
    renderPage();
  }, [renderPage]);

  const handleScroll = useCallback((e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) return;
    const el = containerRef.current;
    if (!el) return;
    const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 5;
    const atTop = el.scrollTop <= 5;

    if (atBottom && e.deltaY > 0 && currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
      if (el) el.scrollTop = 0;
    } else if (atTop && e.deltaY < 0 && currentPage > 1) {
      setCurrentPage(currentPage - 1);
      if (el) el.scrollTop = el.scrollHeight;
    }
  }, [currentPage, totalPages, setCurrentPage]);

  if (!pdfBytes) {
    return (
      <div style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'var(--w95-dark)',
        fontSize: 13,
      }}>
        No PDF loaded
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="w95-scrollbar"
      onWheel={handleScroll}
      style={{
        flex: 1,
        overflow: 'auto',
        background: '#808080',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'flex-start',
        padding: 16,
      }}
    >
      <div style={{ position: 'relative', display: 'inline-block' }}>
        <canvas ref={canvasRef} style={{ display: 'block', boxShadow: '2px 2px 8px rgba(0,0,0,0.4)' }} />
        {pageSize.width > 0 && (
          <AnnotationLayer
            pageWidth={pageSize.width}
            pageHeight={pageSize.height}
            pdfDoc={pdfDoc}
          />
        )}
      </div>
    </div>
  );
}
