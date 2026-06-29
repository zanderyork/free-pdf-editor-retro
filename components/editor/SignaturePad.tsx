'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import SignaturePadLib from 'signature_pad';
import Dialog from '@/components/win95/Dialog';
import { useStore } from '@/lib/store';
import { useDropzone } from 'react-dropzone';

interface SignaturePadModalProps {
  open: boolean;
  onClose: () => void;
}

type TabType = 'draw' | 'type' | 'upload';

const cursiveFonts = [
  { name: 'Brush Script MT', css: "'Brush Script MT', cursive" },
  { name: 'Dancing Script', css: "'Dancing Script', cursive" },
  { name: 'Pacifico', css: "'Pacifico', cursive" },
  { name: 'Cursive', css: 'cursive' },
];

export default function SignaturePadModal({ open, onClose }: SignaturePadModalProps) {
  const [tab, setTab] = useState<TabType>('draw');
  const [typedText, setTypedText] = useState('');
  const [selectedFont, setSelectedFont] = useState(0);
  const [fontSize, setFontSize] = useState(48);
  const [uploadDataUrl, setUploadDataUrl] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const padRef = useRef<SignaturePadLib | null>(null);

  const currentPage = useStore((s) => s.currentPage);
  const addAnnotation = useStore((s) => s.addAnnotation);
  const setActiveTool = useStore((s) => s.setActiveTool);

  useEffect(() => {
    if (!open || tab !== 'draw' || !canvasRef.current) return;
    const canvas = canvasRef.current;
    canvas.width = 460;
    canvas.height = 180;
    const pad = new SignaturePadLib(canvas, {
      // Transparent background so the placed signature overlays the PDF
      // cleanly instead of covering it with an opaque white rectangle.
      backgroundColor: 'rgba(0, 0, 0, 0)',
      penColor: 'rgb(0, 0, 0)',
    });
    padRef.current = pad;
    return () => { pad.off(); };
  }, [open, tab]);

  const handleClear = useCallback(() => {
    padRef.current?.clear();
  }, []);

  const getDrawDataUrl = useCallback((): string | null => {
    if (!padRef.current || padRef.current.isEmpty()) return null;
    return padRef.current.toDataURL('image/png');
  }, []);

  const getTypeDataUrl = useCallback((): string | null => {
    if (!typedText.trim()) return null;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const font = `${fontSize}px ${cursiveFonts[selectedFont].css}`;
    ctx.font = font;
    const metrics = ctx.measureText(typedText);
    canvas.width = Math.ceil(metrics.width) + 20;
    // Extra vertical room so cursive ascenders/descenders aren't clipped.
    canvas.height = Math.ceil(fontSize * 1.5);
    // No background fill — keep the canvas transparent so the signature
    // overlays the PDF without an opaque white box behind it.
    ctx.fillStyle = 'black';
    ctx.font = font;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(typedText, 10, fontSize);
    return canvas.toDataURL('image/png');
  }, [typedText, selectedFont, fontSize]);

  const { getRootProps, getInputProps } = useDropzone({
    accept: { 'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.webp'] },
    multiple: false,
    onDrop: (files) => {
      if (files.length === 0) return;
      const reader = new FileReader();
      reader.onload = () => setUploadDataUrl(reader.result as string);
      reader.readAsDataURL(files[0]);
    },
  });

  const handlePlace = useCallback(() => {
    let dataUrl: string | null = null;
    if (tab === 'draw') dataUrl = getDrawDataUrl();
    else if (tab === 'type') dataUrl = getTypeDataUrl();
    else if (tab === 'upload') dataUrl = uploadDataUrl;

    if (!dataUrl) return;

    // Preserve the signature's true aspect ratio so it isn't squashed into a
    // fixed box. Width is fixed; height follows the image's natural ratio.
    const targetWidth = 200;
    const img = new Image();
    img.onload = () => {
      const ratio = img.naturalHeight && img.naturalWidth
        ? img.naturalHeight / img.naturalWidth
        : 0.4;
      addAnnotation({
        type: 'signature',
        page: currentPage,
        x: 100,
        y: 200,
        width: targetWidth,
        height: Math.round(targetWidth * ratio),
        dataUrl,
        rotation: 0,
        opacity: 1,
      });
      setActiveTool('select');
      onClose();
    };
    img.onerror = () => {
      addAnnotation({
        type: 'signature',
        page: currentPage,
        x: 100,
        y: 200,
        width: targetWidth,
        height: 80,
        dataUrl: dataUrl!,
        rotation: 0,
        opacity: 1,
      });
      setActiveTool('select');
      onClose();
    };
    img.src = dataUrl;
  }, [tab, getDrawDataUrl, getTypeDataUrl, uploadDataUrl, currentPage, addAnnotation, setActiveTool, onClose]);

  return (
    <Dialog
      title="Add Signature"
      open={open}
      onClose={onClose}
      width={500}
      footer={
        <>
          <button className="w95-button" style={{ width: 80 }} onClick={onClose}>Cancel</button>
          <button className="w95-button" style={{ width: 80 }} onClick={handlePlace}>Place</button>
        </>
      }
    >
      <div style={{ display: 'flex', marginBottom: 8, borderBottom: '2px solid var(--w95-gray)' }}>
        {(['draw', 'type', 'upload'] as TabType[]).map((t) => (
          <div
            key={t}
            className={tab === t ? 'w95-tab-active' : 'w95-tab'}
            onClick={() => setTab(t)}
          >
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </div>
        ))}
      </div>

      {tab === 'draw' && (
        <div>
          <div className="w95-inset" style={{ padding: 0, display: 'inline-block' }}>
            <canvas ref={canvasRef} style={{ display: 'block', cursor: 'crosshair', background: '#fff' }} />
          </div>
          <div style={{ marginTop: 8 }}>
            <button className="w95-button" onClick={handleClear}>Clear</button>
          </div>
        </div>
      )}

      {tab === 'type' && (
        <div>
          <div style={{ marginBottom: 8 }}>
            <label style={{ display: 'block', marginBottom: 4 }}>Name:</label>
            <input
              className="w95-input"
              value={typedText}
              onChange={(e) => setTypedText(e.target.value)}
              placeholder="Type your signature..."
              style={{ width: '100%' }}
            />
          </div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
            <div>
              <label style={{ display: 'block', marginBottom: 4 }}>Font:</label>
              <select
                className="w95-select"
                value={selectedFont}
                onChange={(e) => setSelectedFont(Number(e.target.value))}
              >
                {cursiveFonts.map((f, i) => (
                  <option key={f.name} value={i}>{f.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: 4 }}>Size:</label>
              <input
                type="range"
                className="w95-slider"
                min={24}
                max={72}
                value={fontSize}
                onChange={(e) => setFontSize(Number(e.target.value))}
                style={{ width: 120 }}
              />
            </div>
          </div>
          <div
            className="w95-inset"
            style={{
              padding: 16,
              minHeight: 80,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize,
              fontFamily: cursiveFonts[selectedFont].css,
            }}
          >
            {typedText || 'Preview'}
          </div>
        </div>
      )}

      {tab === 'upload' && (
        <div>
          <div
            {...getRootProps()}
            className="w95-inset"
            style={{
              padding: 24,
              textAlign: 'center',
              cursor: 'pointer',
              minHeight: 120,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <input {...getInputProps()} />
            {uploadDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={uploadDataUrl} alt="Uploaded signature" style={{ maxHeight: 100, maxWidth: '100%' }} />
            ) : (
              <div>Drop an image here, or click to browse</div>
            )}
          </div>
        </div>
      )}
    </Dialog>
  );
}
