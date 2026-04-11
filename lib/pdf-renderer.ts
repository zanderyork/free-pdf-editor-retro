let pdfjsLib: typeof import('pdfjs-dist') | null = null;

async function getPdfjs() {
  if (pdfjsLib) return pdfjsLib;
  const lib = await import('pdfjs-dist');
  lib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
  pdfjsLib = lib;
  return lib;
}

export type PDFDocProxy = import('pdfjs-dist').PDFDocumentProxy;

const renderCache = new Map<string, ImageBitmap>();

let cachedDoc: { bytes: Uint8Array; doc: PDFDocProxy } | null = null;
let pendingLoad: Promise<PDFDocProxy> | null = null;

export async function loadPdfDocument(data: Uint8Array): Promise<PDFDocProxy> {
  // Return cached doc if the underlying bytes object is the same reference
  if (cachedDoc && cachedDoc.bytes === data) {
    return cachedDoc.doc;
  }
  // If a load for these bytes is already in-flight, wait for it
  if (pendingLoad) {
    return pendingLoad;
  }
  const lib = await getPdfjs();
  // Copy the buffer so the store's Uint8Array isn't detached by the worker
  const copy = new Uint8Array(data);
  pendingLoad = lib.getDocument({ data: copy }).promise.then((doc) => {
    cachedDoc = { bytes: data, doc };
    pendingLoad = null;
    return doc;
  });
  return pendingLoad;
}

function cacheKey(pageNum: number, scale: number, rotation: number): string {
  return `${pageNum}-${scale}-${rotation}`;
}

export async function renderPageToCanvas(
  doc: PDFDocProxy,
  pageNum: number,
  canvas: HTMLCanvasElement,
  scale: number,
  rotation: number = 0,
): Promise<{ width: number; height: number }> {
  const page = await doc.getPage(pageNum);
  const viewport = page.getViewport({ scale, rotation });

  canvas.width = viewport.width;
  canvas.height = viewport.height;
  canvas.style.width = `${viewport.width}px`;
  canvas.style.height = `${viewport.height}px`;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Cannot get canvas context');

  const key = cacheKey(pageNum, scale, rotation);
  const cached = renderCache.get(key);
  if (cached) {
    ctx.drawImage(cached, 0, 0);
    return { width: viewport.width, height: viewport.height };
  }

  await page.render({ canvas, canvasContext: ctx, viewport }).promise;

  try {
    const bitmap = await createImageBitmap(canvas);
    if (renderCache.size > 100) {
      const firstKey = renderCache.keys().next().value;
      if (firstKey) renderCache.delete(firstKey);
    }
    renderCache.set(key, bitmap);
  } catch {
    // createImageBitmap may fail in some environments
  }

  return { width: viewport.width, height: viewport.height };
}

export async function renderPageThumbnail(
  doc: PDFDocProxy,
  pageNum: number,
  canvas: HTMLCanvasElement,
  maxWidth: number = 120,
): Promise<void> {
  const page = await doc.getPage(pageNum);
  const baseViewport = page.getViewport({ scale: 1 });
  const scale = maxWidth / baseViewport.width;
  const viewport = page.getViewport({ scale });

  canvas.width = viewport.width;
  canvas.height = viewport.height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  await page.render({ canvas, canvasContext: ctx, viewport }).promise;
}

export function clearRenderCache(): void {
  renderCache.forEach((bitmap) => bitmap.close());
  renderCache.clear();
  cachedDoc = null;
  pendingLoad = null;
}

export async function getPageDimensions(
  doc: PDFDocProxy,
  pageNum: number,
): Promise<{ width: number; height: number }> {
  const page = await doc.getPage(pageNum);
  const viewport = page.getViewport({ scale: 1 });
  return { width: viewport.width, height: viewport.height };
}
