import { describe, it, expect } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { exportPdf } from '../lib/pdf-engine';
import type { Annotation } from '../lib/store';

// 1x1 transparent PNG.
const PNG_1x1 =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

async function blankPdf(pages = 1): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i++) doc.addPage([612, 792]);
  return doc.save();
}

describe('exportPdf', () => {
  it('exports every annotation type without throwing and returns a valid PDF', async () => {
    const bytes = await blankPdf();
    const annotations: Annotation[] = [
      { type: 'text', id: 't1', page: 1, x: 50, y: 50, content: 'Hello\nWorld', fontSize: 14, fontFamily: 'Times-Roman', color: '#000000', bold: true, italic: true },
      { type: 'signature', id: 's1', page: 1, x: 100, y: 100, width: 120, height: 48, dataUrl: PNG_1x1, rotation: 0, opacity: 0.8 },
      { type: 'highlight', id: 'h1', page: 1, x: 60, y: 200, width: 150, height: 20, color: '#ffff00', opacity: 0.35 },
      { type: 'redact', id: 'r1', page: 1, x: 60, y: 240, width: 150, height: 20 },
      { type: 'date', id: 'd1', page: 1, x: 60, y: 300, text: '06/29/2026', color: '#cc0000', rotation: -3, fontSize: 14 },
    ];
    const out = await exportPdf(bytes, annotations, [1], {});
    expect(out).toBeInstanceOf(Uint8Array);
    expect(out.length).toBeGreaterThan(0);
    // Re-parse to confirm a structurally valid document was produced.
    const reloaded = await PDFDocument.load(out);
    expect(reloaded.getPageCount()).toBe(1);
  });

  // Regression: ✓/✗ cannot be encoded by Helvetica (WinAnsi); the old code
  // called drawText and threw, aborting the whole export.
  it('exports checkmarks (✓ and ✗) without throwing', async () => {
    const bytes = await blankPdf();
    const annotations: Annotation[] = [
      { type: 'check', id: 'c1', page: 1, x: 100, y: 100, symbol: '✓', size: 18, color: '#008000' },
      { type: 'check', id: 'c2', page: 1, x: 140, y: 100, symbol: '✗', size: 18, color: '#cc0000' },
    ];
    const out = await exportPdf(bytes, annotations, [1], {});
    expect(out.length).toBeGreaterThan(0);
    await expect(PDFDocument.load(out)).resolves.toBeTruthy();
  });

  it('resolves Helvetica/Times/Courier with bold+italic variants', async () => {
    const bytes = await blankPdf();
    const families = ['Helvetica', 'Times-Roman', 'Courier'];
    const annotations: Annotation[] = families.flatMap((fontFamily, i) =>
      [false, true].flatMap((bold) =>
        [false, true].map((italic): Annotation => ({
          type: 'text', id: `${fontFamily}-${bold}-${italic}`, page: 1,
          x: 50, y: 50 + i * 20, content: 'Az', fontSize: 12, fontFamily,
          color: '#000000', bold, italic,
        }))
      )
    );
    const out = await exportPdf(bytes, annotations, [1], {});
    expect(out.length).toBeGreaterThan(0);
  });

  it('drops pages not present in pageOrder', async () => {
    const bytes = await blankPdf(3);
    const out = await exportPdf(bytes, [], [1, 3], {});
    const reloaded = await PDFDocument.load(out);
    expect(reloaded.getPageCount()).toBe(2);
  });
});
