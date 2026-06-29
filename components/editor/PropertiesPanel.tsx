'use client';

import React from 'react';
import { useStore, type Annotation } from '@/lib/store';

const presetColors = ['#000000', '#cc0000', '#0000cc', '#008000', '#ff8800', '#800080', '#008080', '#808080'];

export default function PropertiesPanel() {
  const selectedId = useStore((s) => s.selectedId);
  const annotations = useStore((s) => s.annotations);
  const updateAnnotation = useStore((s) => s.updateAnnotation);
  const deleteAnnotation = useStore((s) => s.deleteAnnotation);

  const selected = annotations.find((a) => a.id === selectedId);

  if (!selected) {
    return (
      <div style={{
        width: 200,
        background: 'var(--w95-gray)',
        borderLeft: '2px solid var(--w95-white)',
        padding: 12,
      }}>
        <div style={{ color: 'var(--w95-dark)', fontSize: 11, textAlign: 'center', marginTop: 20 }}>
          Select an annotation to see its properties
        </div>
      </div>
    );
  }

  // `field` coalesces a run of edits to the same property (typing, dragging a
  // slider) into one undo step. Editing a different property starts a new step.
  const update = (updates: Partial<Annotation>, field?: string) => {
    updateAnnotation(selected.id, updates, field ? `${selected.id}:${field}` : undefined);
  };

  return (
    <div style={{
      width: 200,
      background: 'var(--w95-gray)',
      borderLeft: '2px solid var(--w95-white)',
      padding: 8,
      overflowY: 'auto',
      fontSize: 11,
    }}>
      <div style={{
        fontWeight: 'bold',
        marginBottom: 8,
        padding: '2px 4px',
        background: 'var(--w95-blue)',
        color: 'white',
      }}>
        {selected.type.charAt(0).toUpperCase() + selected.type.slice(1)} Properties
      </div>

      {selected.type === 'text' && (
        <>
          <PropGroup label="Content">
            <textarea
              className="w95-input"
              value={selected.content}
              onChange={(e) => update({ content: e.target.value }, 'content')}
              rows={3}
              style={{ width: '100%', resize: 'vertical' }}
            />
          </PropGroup>
          <PropGroup label="Font">
            <select
              className="w95-select"
              value={selected.fontFamily}
              onChange={(e) => update({ fontFamily: e.target.value }, 'fontFamily')}
              style={{ width: '100%' }}
            >
              <option value="Helvetica">Helvetica</option>
              <option value="Times-Roman">Times Roman</option>
              <option value="Courier">Courier</option>
            </select>
          </PropGroup>
          <PropGroup label="Size">
            <input
              type="number"
              className="w95-input"
              value={selected.fontSize}
              onChange={(e) => update({ fontSize: Number(e.target.value) }, 'fontSize')}
              min={6}
              max={72}
              style={{ width: 60 }}
            />
          </PropGroup>
          <PropGroup label="Color">
            <ColorPicker
              value={selected.color}
              onChange={(color) => update({ color }, 'color')}
            />
          </PropGroup>
          <PropGroup label="Style">
            <div style={{ display: 'flex', gap: 4 }}>
              <button
                className={selected.bold ? 'w95-button-active' : 'w95-button'}
                onClick={() => update({ bold: !selected.bold })}
                style={{ fontWeight: 'bold', width: 26, height: 24, ...(selected.bold ? {
                  borderTop: '2px solid var(--w95-darker)',
                  borderLeft: '2px solid var(--w95-darker)',
                  borderRight: '2px solid var(--w95-white)',
                  borderBottom: '2px solid var(--w95-white)',
                  background: '#b0b0b0',
                } : {}) }}
              >
                B
              </button>
              <button
                className={selected.italic ? 'w95-button-active' : 'w95-button'}
                onClick={() => update({ italic: !selected.italic })}
                style={{ fontStyle: 'italic', width: 26, height: 24, ...(selected.italic ? {
                  borderTop: '2px solid var(--w95-darker)',
                  borderLeft: '2px solid var(--w95-darker)',
                  borderRight: '2px solid var(--w95-white)',
                  borderBottom: '2px solid var(--w95-white)',
                  background: '#b0b0b0',
                } : {}) }}
              >
                I
              </button>
            </div>
          </PropGroup>
        </>
      )}

      {selected.type === 'signature' && (
        <>
          <PropGroup label="Width">
            <input
              type="number"
              className="w95-input"
              value={Math.round(selected.width)}
              onChange={(e) => {
                const w = Number(e.target.value);
                const ratio = selected.height / selected.width;
                update({ width: w, height: w * ratio }, 'width');
              }}
              style={{ width: 60 }}
            />
          </PropGroup>
          <PropGroup label="Height">
            <input
              type="number"
              className="w95-input"
              value={Math.round(selected.height)}
              onChange={(e) => update({ height: Number(e.target.value) }, 'height')}
              style={{ width: 60 }}
            />
          </PropGroup>
          <PropGroup label="Opacity">
            <input
              type="range"
              className="w95-slider"
              min={0}
              max={1}
              step={0.05}
              value={selected.opacity}
              onChange={(e) => update({ opacity: Number(e.target.value) }, 'opacity')}
              style={{ width: '100%' }}
            />
          </PropGroup>
          <PropGroup label="Rotation">
            <input
              type="number"
              className="w95-input"
              value={selected.rotation}
              onChange={(e) => update({ rotation: Number(e.target.value) }, 'rotation')}
              min={-180}
              max={180}
              style={{ width: 60 }}
            />
          </PropGroup>
        </>
      )}

      {selected.type === 'highlight' && (
        <>
          <PropGroup label="Color">
            <ColorPicker
              value={selected.color}
              onChange={(color) => update({ color }, 'color')}
            />
          </PropGroup>
          <PropGroup label="Opacity">
            <input
              type="range"
              className="w95-slider"
              min={0.1}
              max={0.8}
              step={0.05}
              value={selected.opacity}
              onChange={(e) => update({ opacity: Number(e.target.value) }, 'opacity')}
              style={{ width: '100%' }}
            />
          </PropGroup>
        </>
      )}

      {selected.type === 'date' && (
        <>
          <PropGroup label="Date Text">
            <input
              className="w95-input"
              value={selected.text}
              onChange={(e) => update({ text: e.target.value }, 'text')}
              style={{ width: '100%' }}
            />
          </PropGroup>
          <PropGroup label="Color">
            <ColorPicker
              value={selected.color}
              onChange={(color) => update({ color }, 'color')}
            />
          </PropGroup>
          <PropGroup label="Size">
            <input
              type="number"
              className="w95-input"
              value={selected.fontSize}
              onChange={(e) => update({ fontSize: Number(e.target.value) }, 'fontSize')}
              min={8}
              max={48}
              style={{ width: 60 }}
            />
          </PropGroup>
          <PropGroup label="Rotation">
            <input
              type="number"
              className="w95-input"
              value={selected.rotation}
              onChange={(e) => update({ rotation: Number(e.target.value) }, 'rotation')}
              min={-15}
              max={15}
              style={{ width: 60 }}
            />
          </PropGroup>
        </>
      )}

      {selected.type === 'check' && (
        <>
          <PropGroup label="Symbol">
            <div style={{ display: 'flex', gap: 4 }}>
              <button
                className={selected.symbol === '✓' ? 'w95-button-active' : 'w95-button'}
                onClick={() => update({ symbol: '✓' })}
                style={{
                  fontSize: 16, width: 30, height: 26,
                  ...(selected.symbol === '✓' ? {
                    borderTop: '2px solid var(--w95-darker)',
                    borderLeft: '2px solid var(--w95-darker)',
                    borderRight: '2px solid var(--w95-white)',
                    borderBottom: '2px solid var(--w95-white)',
                    background: '#b0b0b0',
                  } : {}),
                }}
              >
                ✓
              </button>
              <button
                className={selected.symbol === '✗' ? 'w95-button-active' : 'w95-button'}
                onClick={() => update({ symbol: '✗' })}
                style={{
                  fontSize: 16, width: 30, height: 26,
                  ...(selected.symbol === '✗' ? {
                    borderTop: '2px solid var(--w95-darker)',
                    borderLeft: '2px solid var(--w95-darker)',
                    borderRight: '2px solid var(--w95-white)',
                    borderBottom: '2px solid var(--w95-white)',
                    background: '#b0b0b0',
                  } : {}),
                }}
              >
                ✗
              </button>
            </div>
          </PropGroup>
          <PropGroup label="Size">
            <input
              type="number"
              className="w95-input"
              value={selected.size}
              onChange={(e) => update({ size: Number(e.target.value) }, 'size')}
              min={10}
              max={48}
              style={{ width: 60 }}
            />
          </PropGroup>
          <PropGroup label="Color">
            <ColorPicker
              value={selected.color}
              onChange={(color) => update({ color }, 'color')}
            />
          </PropGroup>
        </>
      )}

      <div style={{ marginTop: 12 }}>
        <button
          className="w95-button"
          onClick={() => deleteAnnotation(selected.id)}
          style={{ width: '100%', color: '#cc0000' }}
        >
          Delete
        </button>
      </div>
    </div>
  );
}

function PropGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 8 }}>
      <label style={{ display: 'block', marginBottom: 2, fontWeight: 'bold' }}>{label}</label>
      {children}
    </div>
  );
}

function ColorPicker({ value, onChange }: { value: string; onChange: (color: string) => void }) {
  return (
    <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap', alignItems: 'center' }}>
      {presetColors.map((c) => (
        <div
          key={c}
          className={`w95-swatch ${value === c ? 'w95-swatch-selected' : ''}`}
          style={{ background: c }}
          onClick={() => onChange(c)}
        />
      ))}
      <input
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{ width: 22, height: 22, padding: 0, border: 'none', cursor: 'pointer' }}
      />
    </div>
  );
}
