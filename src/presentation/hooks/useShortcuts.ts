import { useEffect } from 'react';
import type { Tool } from '../../application/state';
import { useApp } from './context';

const TOOL_KEYS: Record<string, Tool> = {
  b: 'pencil', p: 'pencil', e: 'eraser', g: 'fill', f: 'fill', i: 'picker', l: 'line', r: 'rect', u: 'rect', o: 'ellipse',
};

export function useShortcuts(): void {
  const { store, actions } = useApp();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest?.('select,dialog,input')) return;
      const k = e.key.toLowerCase();
      const mod = e.ctrlKey || e.metaKey;
      if (mod && k === 'z') { e.preventDefault(); if (e.shiftKey) actions.redo(); else actions.undo(); return; }
      if (mod && k === 'y') { e.preventDefault(); actions.redo(); return; }
      if (mod || e.altKey) return;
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
