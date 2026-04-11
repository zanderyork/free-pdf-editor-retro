import { PDFDocument, rgb, StandardFonts, degrees } from 'pdf-lib';
import type { Annotation } from './store';

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const c = hex.replace('#', '');
  return {
    r: parseInt(c.substring(0, 2), 16) / 255,
    g: parseInt(c.substring(2, 4), 16) / 255,
    b: parseInt(c.substring(4, 6), 16) / 255,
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
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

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
        const f = annotation.bold ? fontBold : font;
        const { r, g, b } = hexToRgb(annotation.color);
        page.drawText(annotation.content, {
          x: annotation.x,
          y: pageHeight - annotation.y - annotation.fontSize,
          size: annotation.fontSize,
          font: f,
          color: rgb(r, g, b),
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
        page.drawText(annotation.text, {
          x: annotation.x,
          y: pageHeight - annotation.y - (annotation.fontSize || 14),
          size: annotation.fontSize || 14,
          font: font,
          color: rgb(r, g, b),
          rotate: degrees(annotation.rotation),
        });
        break;
      }

      case 'check': {
        const { r, g, b } = hexToRgb(annotation.color);
        page.drawText(annotation.symbol, {
          x: annotation.x,
          y: pageHeight - annotation.y - annotation.size,
          size: annotation.size,
          font: font,
          color: rgb(r, g, b),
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
