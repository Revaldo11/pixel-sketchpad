import { useEffect } from 'react';
import { SHORTCUTS, byId, matchKeys } from '../shortcuts';
import { useApp } from './context';

export function useShortcuts({ sheetOpen, tourOpen, toggleSheet }: { sheetOpen: boolean; tourOpen: boolean; toggleSheet: () => void }): void {
  const { store, actions } = useApp();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (tourOpen) return;
      // Focus drops to <body> when the focused button inside an open dialog unmounts.
      if (!sheetOpen && document.querySelector('dialog[open]')) return;
      const target = e.target as HTMLElement;
      // before the dialog guard so `?` also closes the sheet; e.key, not code, so non-US layouts work
      if (e.key === '?' && !target.closest?.('input,textarea,select')) { e.preventDefault(); toggleSheet(); return; }
      if (sheetOpen || target.closest?.('select,dialog,input,textarea')) return;
      const k = e.key.toLowerCase();
      const is = (id: string) => matchKeys(byId(id)).includes(k);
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
      if (is('zoomIn')) return actions.zoomBy(1.5);
      if (is('zoomOut')) return actions.zoomBy(1 / 1.5);
      if (is('zoomFit')) return actions.zoomFit();
      if (is('brushDown')) return actions.stepBrush(-1);
      if (is('brushUp')) return actions.stepBrush(1);
      if (is('play') && !target.closest?.('button')) { e.preventDefault(); return actions.togglePlay(); }
      if (is('prevFrame')) return actions.stepFrame(-1);
      if (is('nextFrame')) return actions.stepFrame(1);
      if (is('dupFrame')) return actions.addFrame(true);
      if (k === 'a') return actions.addFrame(false); // hidden alias: blank frame
      if (is('onion')) return actions.toggleOnion();
      if (is('mirror')) return actions.cycleMirror();
      if (is('editColor')) return actions.toggleColorEdit();
      if (is('grid')) return actions.toggleGrid();
      if (is('sfx')) return actions.toggleSfx();
      if (is('music')) return actions.toggleMusic();
      const tool = SHORTCUTS.find((s) => s.tool && matchKeys(s).includes(k));
      if (tool?.tool) actions.selectTool(tool.tool);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [store, actions, sheetOpen, tourOpen, toggleSheet]);
}
