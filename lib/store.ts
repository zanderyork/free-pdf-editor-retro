import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';

export type ToolType = 'select' | 'signature' | 'text' | 'highlight' | 'redact' | 'date' | 'check';

export type Annotation =
  | { type: 'signature'; id: string; page: number; x: number; y: number; width: number; height: number; dataUrl: string; rotation: number; opacity: number }
  | { type: 'text'; id: string; page: number; x: number; y: number; content: string; fontSize: number; fontFamily: string; color: string; bold: boolean; italic: boolean }
  | { type: 'highlight'; id: string; page: number; x: number; y: number; width: number; height: number; color: string; opacity: number }
  | { type: 'redact'; id: string; page: number; x: number; y: number; width: number; height: number }
  | { type: 'date'; id: string; page: number; x: number; y: number; text: string; color: string; rotation: number; fontSize: number }
  | { type: 'check'; id: string; page: number; x: number; y: number; symbol: '✓' | '✗'; size: number; color: string };

export interface StatusMessage {
  text: string;
  type: 'info' | 'success' | 'warning' | 'error';
  timestamp: number;
}

interface HistoryEntry {
  annotations: Annotation[];
}

interface PDFStore {
  pdfFile: File | null;
  pdfBytes: Uint8Array | null;
  annotations: Annotation[];
  selectedId: string | null;
  activeTool: ToolType;
  currentPage: number;
  totalPages: number;
  zoom: number;
  pageOrder: number[];
  pageRotations: Record<number, number>;
  statusMessage: StatusMessage | null;

  undoStack: HistoryEntry[];
  redoStack: HistoryEntry[];

  setPdfFile: (file: File, bytes: Uint8Array) => void;
  clearPdf: () => void;
  setActiveTool: (tool: ToolType) => void;
  setCurrentPage: (page: number) => void;
  setTotalPages: (total: number) => void;
  setZoom: (zoom: number) => void;
  setSelectedId: (id: string | null) => void;
  setStatusMessage: (msg: StatusMessage | null) => void;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  addAnnotation: (annotation: any) => string;
  updateAnnotation: (id: string, updates: Partial<Annotation>) => void;
  deleteAnnotation: (id: string) => void;
  deleteSelected: () => void;

  undo: () => void;
  redo: () => void;

  rotatePage: (page: number, degrees: number) => void;
  deletePage: (page: number) => void;
  reorderPages: (newOrder: number[]) => void;
}

const MAX_HISTORY = 50;

function pushHistory(state: { undoStack: HistoryEntry[]; annotations: Annotation[] }): {
  undoStack: HistoryEntry[];
  redoStack: HistoryEntry[];
} {
  const newStack = [...state.undoStack, { annotations: [...state.annotations] }];
  if (newStack.length > MAX_HISTORY) newStack.shift();
  return { undoStack: newStack, redoStack: [] };
}

export const useStore = create<PDFStore>((set, get) => ({
  pdfFile: null,
  pdfBytes: null,
  annotations: [],
  selectedId: null,
  activeTool: 'select',
  currentPage: 1,
  totalPages: 0,
  zoom: 1,
  pageOrder: [],
  pageRotations: {},
  statusMessage: null,
  undoStack: [],
  redoStack: [],

  setPdfFile: (file, bytes) => set({
    pdfFile: file,
    pdfBytes: bytes,
    annotations: [],
    selectedId: null,
    currentPage: 1,
    undoStack: [],
    redoStack: [],
    pageRotations: {},
  }),

  clearPdf: () => set({
    pdfFile: null,
    pdfBytes: null,
    annotations: [],
    selectedId: null,
    currentPage: 1,
    totalPages: 0,
    pageOrder: [],
    pageRotations: {},
    undoStack: [],
    redoStack: [],
  }),

  setActiveTool: (tool) => set({ activeTool: tool, selectedId: null }),
  setCurrentPage: (page) => set({ currentPage: page }),
  setTotalPages: (total) => set((state) => ({
    totalPages: total,
    pageOrder: state.pageOrder.length === 0 ? Array.from({ length: total }, (_, i) => i + 1) : state.pageOrder,
  })),
  setZoom: (zoom) => set({ zoom: Math.max(0.25, Math.min(3, zoom)) }),
  setSelectedId: (id) => set({ selectedId: id }),
  setStatusMessage: (msg) => set({ statusMessage: msg }),

  addAnnotation: (annotation) => {
    const id = uuidv4();
    const state = get();
    const full = { ...annotation, id } as Annotation;
    set({
      ...pushHistory(state),
      annotations: [...state.annotations, full],
      selectedId: id,
    });
    return id;
  },

  updateAnnotation: (id, updates) => {
    const state = get();
    set({
      ...pushHistory(state),
      annotations: state.annotations.map((a) =>
        a.id === id ? { ...a, ...updates } as Annotation : a
      ),
    });
  },

  deleteAnnotation: (id) => {
    const state = get();
    set({
      ...pushHistory(state),
      annotations: state.annotations.filter((a) => a.id !== id),
      selectedId: state.selectedId === id ? null : state.selectedId,
    });
  },

  deleteSelected: () => {
    const state = get();
    if (!state.selectedId) return;
    set({
      ...pushHistory(state),
      annotations: state.annotations.filter((a) => a.id !== state.selectedId),
      selectedId: null,
    });
  },

  undo: () => {
    const state = get();
    if (state.undoStack.length === 0) return;
    const prev = state.undoStack[state.undoStack.length - 1];
    set({
      undoStack: state.undoStack.slice(0, -1),
      redoStack: [...state.redoStack, { annotations: [...state.annotations] }],
      annotations: prev.annotations,
      selectedId: null,
    });
  },

  redo: () => {
    const state = get();
    if (state.redoStack.length === 0) return;
    const next = state.redoStack[state.redoStack.length - 1];
    set({
      redoStack: state.redoStack.slice(0, -1),
      undoStack: [...state.undoStack, { annotations: [...state.annotations] }],
      annotations: next.annotations,
      selectedId: null,
    });
  },

  rotatePage: (page, degrees) => {
    set((state) => ({
      pageRotations: {
        ...state.pageRotations,
        [page]: ((state.pageRotations[page] || 0) + degrees) % 360,
      },
    }));
  },

  deletePage: (page) => {
    set((state) => {
      const newOrder = state.pageOrder.filter((p) => p !== page);
      const newAnnotations = state.annotations.filter((a) => a.page !== page);
      return {
        pageOrder: newOrder,
        totalPages: newOrder.length,
        annotations: newAnnotations,
        currentPage: Math.min(state.currentPage, newOrder.length),
      };
    });
  },

  reorderPages: (newOrder) => set({ pageOrder: newOrder }),
}));
