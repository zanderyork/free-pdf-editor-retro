'use client';

import React, { useRef, useCallback, useState, useEffect } from 'react';
import { useStore, type Annotation } from '@/lib/store';
import type { PDFDocProxy } from '@/lib/pdf-renderer';
import { getPageDimensions } from '@/lib/pdf-renderer';

interface AnnotationLayerProps {
  pageWidth: number;
  pageHeight: number;
  pdfDoc: PDFDocProxy | null;
}

interface DragState {
  type: 'move' | 'resize' | 'draw';
  id?: string;
  startX: number;
  startY: number;
  origX: number;
  origY: number;
  origW?: number;
  origH?: number;
  // Unique per gesture so all updates within one drag coalesce into a single
  // undo step, while separate drags remain individually undoable.
  key?: string;
}

export default function AnnotationLayer({ pageWidth, pageHeight, pdfDoc }: AnnotationLayerProps) {
  const annotations = useStore((s) => s.annotations);
  const currentPage = useStore((s) => s.currentPage);
  const activeTool = useStore((s) => s.activeTool);
  const selectedId = useStore((s) => s.selectedId);
  const setSelectedId = useStore((s) => s.setSelectedId);
  const addAnnotation = useStore((s) => s.addAnnotation);
  const updateAnnotation = useStore((s) => s.updateAnnotation);
  const setActiveTool = useStore((s) => s.setActiveTool);

  const layerRef = useRef<HTMLDivElement>(null);
  const gestureCounter = useRef(0);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [drawRect, setDrawRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [pdfPageDims, setPdfPageDims] = useState<{ width: number; height: number } | null>(null);

  useEffect(() => {
    if (!pdfDoc) return;
    getPageDimensions(pdfDoc, currentPage).then(setPdfPageDims);
  }, [pdfDoc, currentPage]);

  const pageAnnotations = annotations.filter((a) => a.page === currentPage);

  const getRelPos = useCallback((e: React.MouseEvent): { x: number; y: number } => {
    const rect = layerRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: (e.clientX - rect.left),
      y: (e.clientY - rect.top),
    };
  }, []);

  const toPdfCoords = useCallback((screenX: number, screenY: number) => {
    if (!pdfPageDims) return { x: screenX, y: screenY };
    return {
      x: (screenX / pageWidth) * pdfPageDims.width,
      y: (screenY / pageHeight) * pdfPageDims.height,
    };
  }, [pageWidth, pageHeight, pdfPageDims]);

  const toScreenCoords = useCallback((pdfX: number, pdfY: number) => {
    if (!pdfPageDims) return { x: pdfX, y: pdfY };
    return {
      x: (pdfX / pdfPageDims.width) * pageWidth,
      y: (pdfY / pdfPageDims.height) * pageHeight,
    };
  }, [pageWidth, pageHeight, pdfPageDims]);

  const toScreenSize = useCallback((pdfW: number, pdfH: number) => {
    if (!pdfPageDims) return { w: pdfW, h: pdfH };
    return {
      w: (pdfW / pdfPageDims.width) * pageWidth,
      h: (pdfH / pdfPageDims.height) * pageHeight,
    };
  }, [pageWidth, pageHeight, pdfPageDims]);

  const toPdfSize = useCallback((screenW: number, screenH: number) => {
    if (!pdfPageDims) return { w: screenW, h: screenH };
    return {
      w: (screenW / pageWidth) * pdfPageDims.width,
      h: (screenH / pageHeight) * pdfPageDims.height,
    };
  }, [pageWidth, pageHeight, pdfPageDims]);

  const handleLayerMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button !== 0) return;
    const pos = getRelPos(e);
    const pdfPos = toPdfCoords(pos.x, pos.y);

    if (activeTool === 'select') {
      setSelectedId(null);
      return;
    }

    if (activeTool === 'highlight' || activeTool === 'redact') {
      setDragState({ type: 'draw', startX: pos.x, startY: pos.y, origX: pdfPos.x, origY: pdfPos.y });
      setDrawRect({ x: pos.x, y: pos.y, w: 0, h: 0 });
      return;
    }

    if (activeTool === 'text') {
      addAnnotation({
        type: 'text',
        page: currentPage,
        x: pdfPos.x,
        y: pdfPos.y,
        content: 'Text',
        fontSize: 14,
        fontFamily: 'Helvetica',
        color: '#000000',
        bold: false,
        italic: false,
      });
      setActiveTool('select');
      return;
    }

    if (activeTool === 'date') {
      const now = new Date();
      const text = `${String(now.getMonth() + 1).padStart(2, '0')}/${String(now.getDate()).padStart(2, '0')}/${now.getFullYear()}`;
      addAnnotation({
        type: 'date',
        page: currentPage,
        x: pdfPos.x,
        y: pdfPos.y,
        text,
        color: '#cc0000',
        rotation: -3,
        fontSize: 14,
      });
      setActiveTool('select');
      return;
    }

    if (activeTool === 'check') {
      addAnnotation({
        type: 'check',
        page: currentPage,
        x: pdfPos.x,
        y: pdfPos.y,
        symbol: '✓',
        size: 18,
        color: '#000000',
      });
      setActiveTool('select');
      return;
    }
  }, [activeTool, currentPage, getRelPos, toPdfCoords, addAnnotation, setSelectedId, setActiveTool]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!dragState) return;
    const pos = getRelPos(e);

    if (dragState.type === 'draw') {
      const x = Math.min(pos.x, dragState.startX);
      const y = Math.min(pos.y, dragState.startY);
      const w = Math.abs(pos.x - dragState.startX);
      const h = Math.abs(pos.y - dragState.startY);
      setDrawRect({ x, y, w, h });
      return;
    }

    if (dragState.type === 'move' && dragState.id) {
      const dx = pos.x - dragState.startX;
      const dy = pos.y - dragState.startY;
      const pdfDelta = toPdfSize(dx, dy);
      updateAnnotation(dragState.id, {
        x: dragState.origX + pdfDelta.w,
        y: dragState.origY + pdfDelta.h,
      } as Partial<Annotation>, dragState.key);
    }

    if (dragState.type === 'resize' && dragState.id) {
      const dx = pos.x - dragState.startX;
      const dy = pos.y - dragState.startY;
      const pdfDelta = toPdfSize(dx, dy);
      updateAnnotation(dragState.id, {
        width: Math.max(20, (dragState.origW || 0) + pdfDelta.w),
        height: Math.max(20, (dragState.origH || 0) + pdfDelta.h),
      } as Partial<Annotation>, dragState.key);
    }
  }, [dragState, getRelPos, toPdfSize, updateAnnotation]);

  const handleMouseUp = useCallback(() => {
    if (dragState?.type === 'draw' && drawRect) {
      const pdfPos = toPdfCoords(drawRect.x, drawRect.y);
      const pdfSize = toPdfSize(drawRect.w, drawRect.h);
      if (pdfSize.w > 5 && pdfSize.h > 5) {
        if (activeTool === 'highlight') {
          addAnnotation({
            type: 'highlight',
            page: currentPage,
            x: pdfPos.x,
            y: pdfPos.y,
            width: pdfSize.w,
            height: pdfSize.h,
            color: '#ffff00',
            opacity: 0.35,
          });
        } else if (activeTool === 'redact') {
          addAnnotation({
            type: 'redact',
            page: currentPage,
            x: pdfPos.x,
            y: pdfPos.y,
            width: pdfSize.w,
            height: pdfSize.h,
          });
        }
      }
      setDrawRect(null);
    }
    setDragState(null);
  }, [dragState, drawRect, activeTool, currentPage, toPdfCoords, toPdfSize, addAnnotation]);

  const handleAnnotationMouseDown = useCallback((e: React.MouseEvent, ann: Annotation) => {
    e.stopPropagation();
    if (activeTool !== 'select') return;
    setSelectedId(ann.id);
    const pos = getRelPos(e);
    setDragState({
      type: 'move',
      id: ann.id,
      startX: pos.x,
      startY: pos.y,
      origX: ann.x,
      origY: ann.y,
      key: `move:${++gestureCounter.current}`,
    });
  }, [activeTool, getRelPos, setSelectedId]);

  const handleResizeMouseDown = useCallback((e: React.MouseEvent, ann: Annotation) => {
    e.stopPropagation();
    const pos = getRelPos(e);
    const w = 'width' in ann ? (ann as { width: number }).width : 100;
    const h = 'height' in ann ? (ann as { height: number }).height : 50;
    setDragState({
      type: 'resize',
      id: ann.id,
      startX: pos.x,
      startY: pos.y,
      origX: ann.x,
      origY: ann.y,
      origW: w,
      origH: h,
      key: `resize:${++gestureCounter.current}`,
    });
  }, [getRelPos]);

  const renderAnnotation = useCallback((ann: Annotation) => {
    const screenPos = toScreenCoords(ann.x, ann.y);
    const isSelected = selectedId === ann.id;
    const baseStyle: React.CSSProperties = {
      position: 'absolute',
      left: screenPos.x,
      top: screenPos.y,
      cursor: activeTool === 'select' ? 'move' : 'default',
      outline: isSelected ? '2px solid #0066ff' : 'none',
      outlineOffset: 2,
    };

    switch (ann.type) {
      case 'text': {
        const fontSize = ann.fontSize * (pageWidth / (pdfPageDims?.width || pageWidth));
        return (
          <div
            key={ann.id}
            style={{
              ...baseStyle,
              fontSize,
              fontFamily: ann.fontFamily,
              color: ann.color,
              fontWeight: ann.bold ? 'bold' : 'normal',
              fontStyle: ann.italic ? 'italic' : 'normal',
              whiteSpace: 'pre',
              userSelect: 'none',
              lineHeight: 1.2,
              padding: 0,
              minWidth: 20,
            }}
            onMouseDown={(e) => handleAnnotationMouseDown(e, ann)}
          >
            {ann.content}
            {isSelected && <ResizeHandle onMouseDown={(e) => handleResizeMouseDown(e, ann)} />}
          </div>
        );
      }

      case 'signature': {
        const screenSize = toScreenSize(ann.width, ann.height);
        return (
          <div
            key={ann.id}
            style={{
              ...baseStyle,
              width: screenSize.w,
              height: screenSize.h,
              opacity: ann.opacity,
              transform: `rotate(${ann.rotation}deg)`,
            }}
            onMouseDown={(e) => handleAnnotationMouseDown(e, ann)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={ann.dataUrl}
              alt="Signature"
              style={{ width: '100%', height: '100%', pointerEvents: 'none' }}
              draggable={false}
            />
            {isSelected && <ResizeHandle onMouseDown={(e) => handleResizeMouseDown(e, ann)} />}
          </div>
        );
      }

      case 'highlight': {
        const screenSize = toScreenSize(ann.width, ann.height);
        return (
          <div
            key={ann.id}
            style={{
              ...baseStyle,
              width: screenSize.w,
              height: screenSize.h,
              background: ann.color,
              opacity: ann.opacity,
            }}
            onMouseDown={(e) => handleAnnotationMouseDown(e, ann)}
          >
            {isSelected && <ResizeHandle onMouseDown={(e) => handleResizeMouseDown(e, ann)} />}
          </div>
        );
      }

      case 'redact': {
        const screenSize = toScreenSize(ann.width, ann.height);
        return (
          <div
            key={ann.id}
            style={{
              ...baseStyle,
              width: screenSize.w,
              height: screenSize.h,
              background: '#000000',
            }}
            onMouseDown={(e) => handleAnnotationMouseDown(e, ann)}
          >
            {isSelected && <ResizeHandle onMouseDown={(e) => handleResizeMouseDown(e, ann)} />}
          </div>
        );
      }

      case 'date': {
        const fontSize = (ann.fontSize || 14) * (pageWidth / (pdfPageDims?.width || pageWidth));
        return (
          <div
            key={ann.id}
            style={{
              ...baseStyle,
              fontSize,
              fontFamily: 'serif',
              color: ann.color,
              fontWeight: 'bold',
              transform: `rotate(${ann.rotation}deg)`,
              whiteSpace: 'pre',
              userSelect: 'none',
              letterSpacing: '0.5px',
              padding: '2px 6px',
              border: `2px solid ${ann.color}`,
              borderRadius: 2,
            }}
            onMouseDown={(e) => handleAnnotationMouseDown(e, ann)}
          >
            {ann.text}
          </div>
        );
      }

      case 'check': {
        const fontSize = ann.size * (pageWidth / (pdfPageDims?.width || pageWidth));
        return (
          <div
            key={ann.id}
            style={{
              ...baseStyle,
              fontSize,
              color: ann.color,
              userSelect: 'none',
              lineHeight: 1,
            }}
            onMouseDown={(e) => handleAnnotationMouseDown(e, ann)}
          >
            {ann.symbol}
          </div>
        );
      }
    }
  }, [selectedId, activeTool, pageWidth, pdfPageDims, toScreenCoords, toScreenSize, handleAnnotationMouseDown, handleResizeMouseDown]);

  const toolCursor = activeTool === 'select' ? 'default' :
    activeTool === 'text' ? 'text' :
    activeTool === 'highlight' || activeTool === 'redact' ? 'crosshair' :
    'crosshair';

  return (
    <div
      ref={layerRef}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: pageWidth,
        height: pageHeight,
        cursor: toolCursor,
      }}
      onMouseDown={handleLayerMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      {pdfPageDims && pageAnnotations.map(renderAnnotation)}
      {drawRect && (
        <div
          style={{
            position: 'absolute',
            left: drawRect.x,
            top: drawRect.y,
            width: drawRect.w,
            height: drawRect.h,
            background: activeTool === 'redact' ? 'rgba(0,0,0,0.7)' : 'rgba(255,255,0,0.35)',
            border: activeTool === 'redact' ? '1px solid #000' : '1px dashed #cc0',
            pointerEvents: 'none',
          }}
        />
      )}
    </div>
  );
}

function ResizeHandle({ onMouseDown }: { onMouseDown: (e: React.MouseEvent) => void }) {
  return (
    <div
      onMouseDown={onMouseDown}
      style={{
        position: 'absolute',
        right: -4,
        bottom: -4,
        width: 8,
        height: 8,
        background: '#0066ff',
        cursor: 'nwse-resize',
        border: '1px solid white',
      }}
    />
  );
}
