import { describe, it, expect, beforeEach } from 'vitest';
import { useStore } from '../lib/store';

const textAnn = () => ({
  type: 'text' as const,
  page: 1,
  x: 100,
  y: 100,
  content: 'Text',
  fontSize: 14,
  fontFamily: 'Helvetica',
  color: '#000000',
  bold: false,
  italic: false,
});

beforeEach(() => {
  useStore.setState({
    annotations: [],
    selectedId: null,
    clipboard: null,
    currentPage: 1,
    undoStack: [],
    redoStack: [],
  });
});

describe('clipboard', () => {
  it('copy + paste creates an offset duplicate on the current page', () => {
    const s = useStore.getState();
    const id = s.addAnnotation(textAnn());
    useStore.getState().setSelectedId(id);
    useStore.getState().copySelected();
    useStore.setState({ currentPage: 2 });
    useStore.getState().pasteClipboard();

    const anns = useStore.getState().annotations;
    expect(anns).toHaveLength(2);
    const pasted = anns[1];
    expect(pasted.id).not.toBe(id);
    expect(pasted.page).toBe(2);
    expect(pasted.x).toBe(115);
    expect(pasted.y).toBe(115);
    expect(useStore.getState().selectedId).toBe(pasted.id);
  });

  it('cut removes the annotation but keeps it on the clipboard', () => {
    const s = useStore.getState();
    const id = s.addAnnotation(textAnn());
    useStore.getState().setSelectedId(id);
    useStore.getState().cutSelected();
    expect(useStore.getState().annotations).toHaveLength(0);
    expect(useStore.getState().clipboard).toBeTruthy();
    useStore.getState().pasteClipboard();
    expect(useStore.getState().annotations).toHaveLength(1);
  });

  it('duplicate adds an offset copy and selects it', () => {
    const id = useStore.getState().addAnnotation(textAnn());
    useStore.getState().setSelectedId(id);
    useStore.getState().duplicateSelected();
    const anns = useStore.getState().annotations;
    expect(anns).toHaveLength(2);
    expect(anns[1].x).toBe(115);
    expect(useStore.getState().selectedId).toBe(anns[1].id);
  });

  it('clipboard is an independent copy (later edits do not leak in)', () => {
    const id = useStore.getState().addAnnotation(textAnn());
    useStore.getState().setSelectedId(id);
    useStore.getState().copySelected();
    useStore.getState().updateAnnotation(id, { content: 'changed' });
    useStore.getState().pasteClipboard();
    const pasted = useStore.getState().annotations[1];
    expect((pasted as { content: string }).content).toBe('Text');
  });
});

describe('undo coalescing', () => {
  it('coalesces successive same-key updates into one undo step', () => {
    const id = useStore.getState().addAnnotation(textAnn());
    const baseUndo = useStore.getState().undoStack.length;
    useStore.getState().updateAnnotation(id, { x: 200 }, 'move:1');
    useStore.getState().updateAnnotation(id, { x: 300 }, 'move:1');
    useStore.getState().updateAnnotation(id, { x: 400 }, 'move:1');
    // Only the first update of the group pushed a history entry.
    expect(useStore.getState().undoStack.length).toBe(baseUndo + 1);
    // A single undo reverts the entire coalesced gesture back to the add state.
    useStore.getState().undo();
    expect((useStore.getState().annotations[0] as { x: number }).x).toBe(100);
  });

  it('treats different keys as separate undo steps', () => {
    const id = useStore.getState().addAnnotation(textAnn());
    const baseUndo = useStore.getState().undoStack.length;
    useStore.getState().updateAnnotation(id, { x: 200 }, 'move:1');
    useStore.getState().updateAnnotation(id, { x: 300 }, 'move:2');
    expect(useStore.getState().undoStack.length).toBe(baseUndo + 2);
  });

  it('resets the coalescing group when selection changes', () => {
    const id = useStore.getState().addAnnotation(textAnn());
    const baseUndo = useStore.getState().undoStack.length;
    useStore.getState().updateAnnotation(id, { x: 200 }, 'k');
    useStore.getState().setSelectedId(id); // resets the group
    useStore.getState().updateAnnotation(id, { x: 300 }, 'k');
    expect(useStore.getState().undoStack.length).toBe(baseUndo + 2);
  });
});
