import { PDFDocument, PDFFont, rgb, StandardFonts, degrees } from 'pdf-lib';
import type { Annotation } from './store';

// Fraction of font size that sits above the baseline. Used to convert a
// top-anchored screen position (y measured from the top of the glyph box) into
// pdf-lib's baseline anchor, so on-screen text and exported text line up.
const ASCENT_RATIO = 0.8;

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const c = hex.replace('#', '');
  return {
    r: parseInt(c.substring(0, 2), 16) / 255,
    g: parseInt(c.substring(2, 4), 16) / 255,
    b: parseInt(c.substring(4, 6), 16) / 255,
  };
}

// Maps the editor's font-family + style choices onto the matching Standard 14
// font, embedding each variant lazily and caching it on the document.
function makeFontResolver(pdfDoc: PDFDocument) {
  const cache = new Map<StandardFonts, Promise<PDFFont>>();
  const get = (name: StandardFonts) => {
    let p = cache.get(name);
    if (!p) {
      p = pdfDoc.embedFont(name);
      cache.set(name, p);
    }
    return p;
  };
  return (family: string, bold: boolean, italic: boolean): Promise<PDFFont> => {
    if (family === 'Times-Roman') {
      if (bold && italic) return get(StandardFonts.TimesRomanBoldItalic);
      if (bold) return get(StandardFonts.TimesRomanBold);
      if (italic) return get(StandardFonts.TimesRomanItalic);
      return get(StandardFonts.TimesRoman);
    }
    if (family === 'Courier') {
      if (bold && italic) return get(StandardFonts.CourierBoldOblique);
      if (bold) return get(StandardFonts.CourierBold);
      if (italic) return get(StandardFonts.CourierOblique);
      return get(StandardFonts.Courier);
    }
    // Helvetica (default)
    if (bold && italic) return get(StandardFonts.HelveticaBoldOblique);
    if (bold) return get(StandardFonts.HelveticaBold);
    if (italic) return get(StandardFonts.HelveticaOblique);
    return get(StandardFonts.Helvetica);
  };
}

async function embedImage(pdfDoc: PDFDocument, dataUrl: string) {
  const base64 = dataUrl.split(',')[1];
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));

  if (dataUrl.includes('image/png')) {
    return pdfDoc.embedPng(bytes);
  }
  return pdfDoc.embedJpg(bytes);
}

export async function exportPdf(
  originalBytes: Uint8Array,
  annotations: Annotation[],
  pageOrder: number[],
  pageRotations: Record<number, number>,
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.load(originalBytes);
  const pages = pdfDoc.getPages();
  const resolveFont = makeFontResolver(pdfDoc);
  const font = await resolveFont('Helvetica', false, false);

  for (const [pageIdxStr, rot] of Object.entries(pageRotations)) {
    const pageIdx = parseInt(pageIdxStr) - 1;
    if (pageIdx >= 0 && pageIdx < pages.length && rot !== 0) {
      pages[pageIdx].setRotation(degrees(rot));
    }
  }

  for (const annotation of annotations) {
    const pageIdx = annotation.page - 1;
    if (pageIdx < 0 || pageIdx >= pages.length) continue;
    const page = pages[pageIdx];
    const { height: pageHeight } = page.getSize();

    switch (annotation.type) {
      case 'text': {
        const f = await resolveFont(annotation.fontFamily, annotation.bold, annotation.italic);
        const { r, g, b } = hexToRgb(annotation.color);
        // Render each line separately so multi-line text annotations export
        // with correct vertical spacing rather than overlapping.
        const lines = annotation.content.split('\n');
        lines.forEach((line, i) => {
          page.drawText(line, {
            x: annotation.x,
            y: pageHeight - annotation.y - annotation.fontSize * (ASCENT_RATIO + i),
            size: annotation.fontSize,
            font: f,
            color: rgb(r, g, b),
          });
        });
        break;
      }

      case 'signature': {
        try {
          const image = await embedImage(pdfDoc, annotation.dataUrl);
          page.drawImage(image, {
            x: annotation.x,
            y: pageHeight - annotation.y - annotation.height,
            width: annotation.width,
            height: annotation.height,
            opacity: annotation.opacity,
            rotate: degrees(annotation.rotation),
          });
        } catch {
          // Skip if image embedding fails
        }
        break;
      }

      case 'highlight': {
        const { r, g, b } = hexToRgb(annotation.color);
        page.drawRectangle({
          x: annotation.x,
          y: pageHeight - annotation.y - annotation.height,
          width: annotation.width,
          height: annotation.height,
          color: rgb(r, g, b),
          opacity: annotation.opacity,
        });
        break;
      }

      case 'redact': {
        page.drawRectangle({
          x: annotation.x,
          y: pageHeight - annotation.y - annotation.height,
          width: annotation.width,
          height: annotation.height,
          color: rgb(0, 0, 0),
          opacity: 1,
        });
        break;
      }

      case 'date': {
        const { r, g, b } = hexToRgb(annotation.color);
        const size = annotation.fontSize || 14;
        page.drawText(annotation.text, {
          x: annotation.x,
          y: pageHeight - annotation.y - size * ASCENT_RATIO,
          size,
          font: font,
          color: rgb(r, g, b),
          rotate: degrees(annotation.rotation),
        });
        break;
      }

      case 'check': {
        // Drawn as a vector path rather than text: Helvetica (WinAnsi) cannot
        // encode the ✓/✗ glyphs, so drawText would throw and abort the export.
        const { r, g, b } = hexToRgb(annotation.color);
        const s = annotation.size;
        const stroke = Math.max(1, s * 0.12);
        // Paths authored in an 18x18 SVG box (y-down), then scaled to `s`.
        const scale = s / 18;
        const path = annotation.symbol === '✓'
          ? 'M 2 10 L 7 16 L 16 3'
          : 'M 3 3 L 15 15 M 15 3 L 3 15';
        page.drawSvgPath(path, {
          x: annotation.x,
          y: pageHeight - annotation.y,
          scale,
          borderColor: rgb(r, g, b),
          borderWidth: stroke,
        });
        break;
      }
    }
  }

  // Handle page deletion by removing pages not in pageOrder
  const originalPageCount = pages.length;
  const pagesToKeep = new Set(pageOrder.map((p) => p - 1));
  const pagesToRemove: number[] = [];
  for (let i = 0; i < originalPageCount; i++) {
    if (!pagesToKeep.has(i)) {
      pagesToRemove.push(i);
    }
  }
  // Remove in reverse order to keep indices valid
  for (const idx of pagesToRemove.reverse()) {
    pdfDoc.removePage(idx);
  }

  const savedBytes = await pdfDoc.save();
  return new Uint8Array(savedBytes);
}

export function downloadPdf(bytes: Uint8Array, filename: string): void {
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
