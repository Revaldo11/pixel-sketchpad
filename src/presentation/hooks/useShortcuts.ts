import { useEffect } from 'react';
import type { Tool } from '../../application/state';
import { useApp } from './context';

const TOOL_KEYS: Record<string, Tool> = {
  b: 'pencil', p: 'pencil', e: 'eraser', g: 'fill', f: 'fill', i: 'picker', l: 'line', r: 'rect', u: 'rect', o: 'ellipse', s: 'select',
};

export function useShortcuts(): void {
  const { store, actions } = useApp();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest?.('select,dialog,input')) return;
      // Focus drops to <body> when the focused button inside an open dialog unmounts.
      if (document.querySelector('dialog[open]')) return;
      const k = e.key.toLowerCase();
      const mod = e.ctrlKey || e.metaKey;
      if (mod && k === 'z') { e.preventDefault(); if (e.shiftKey) actions.redo(); else actions.undo(); return; }
      if (mod && k === 'y') { e.preventDefault(); actions.redo(); return; }
      const { selection } = store.getState();
      if (mod && !e.altKey) {
        if (k === 'c' && selection) { e.preventDefault(); store.copySelection(); }
        else if (k === 'x' && selection) { e.preventDefault(); store.cutSelection(); }
        else if (k === 'v' && store.hasClipboard) { e.preventDefault(); store.paste(); }
      }
      if (mod || e.altKey) return;
      if (selection) {
        const arrow = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key];
        if (arrow) { e.preventDefault(); return store.moveSelection(...arrow); }
        if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); return store.deleteSelection(); }
        if (e.key === 'Escape') { e.preventDefault(); return store.clearSelection(); }
      }
      if (e.key === ' ') return; // pan, handled by the canvas
      if (k === '+' || k === '=') return actions.zoomBy(1.5);
      if (k === '-' || k === '_') return actions.zoomBy(1 / 1.5);
      if (k === '0') return actions.zoomFit();
      if (e.key === '[') return actions.stepBrush(-1);
      if (e.key === ']') return actions.stepBrush(1);
      if (e.key === 'Enter' && !(e.target as HTMLElement).closest?.('button')) { e.preventDefault(); return actions.togglePlay(); }
      if (k === ',') return actions.stepFrame(-1);
      if (k === '.') return actions.stepFrame(1);
      if (k === 'd') return actions.addFrame(true);
      if (k === 'a') return actions.addFrame(false);
      if (k === 'k') return actions.toggleOnion();
      if (k === 'x') return actions.cycleMirror();
      if (k === 'c') return actions.toggleColorEdit();
      if (k === 'h') return actions.toggleGrid();
      if (k === 'm') return actions.toggleSfx();
      if (k === 'n') return actions.toggleMusic();
      if (TOOL_KEYS[k]) actions.selectTool(TOOL_KEYS[k]);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [store, actions]);
}
