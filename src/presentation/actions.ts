import type { EditorStore } from '../application/EditorStore';
import type { MirrorMode } from '../domain/drawing';
import type { Tool } from '../application/state';
import type { ExportKind } from '../application/use-cases/export';
import type { Viewport } from './canvas/Viewport';
import { burst, burstAt, flash, retrigger } from './fx/fx';

const ACCENT = ['#d8463a', '#f8d34c', '#fbf6ea', '#f28b3c'];
const byId = (id: string) => document.getElementById(id);
const query = (q: string) => document.querySelector(q);
const later = (fn: () => void) => requestAnimationFrame(fn); // after React has re-rendered

/** Surface-pixel centre of a grid cell, in viewport coordinates. */
export function cellCenter(vp: Viewport, x: number, y: number): [number, number] {
  const r = byId('cv')!.getBoundingClientRect();
  return [r.left + vp.ox + (x + 0.5) * vp.cell, r.top + vp.oy + (y + 0.5) * vp.cell];
}
export function flashGrid(vp: Viewport): void {
  const stage = query('.stage') as HTMLElement | null;
  if (stage) flash(stage, vp.ox, vp.oy, vp.cell * vp.size);
}

/**
 * Presentation controller: turns UI events into store commands and adds the visual
 * feedback (animations, particles). Buttons and keyboard shortcuts share these.
 */
export function createActions(store: EditorStore, vp: Viewport) {
  const frameButton = () => query(`.fr[data-k="${store.getState().doc.frameIndex}"]`);
  const popFrame = () => later(() => retrigger(frameButton(), 'pop'));
  const palette = () => store.getState().doc.palette;

  return {
    undo() { store.undo(); retrigger(byId('undo'), 'spinL'); },
    redo() { store.redo(); retrigger(byId('redo'), 'spinR'); },

    selectTool(t: Tool) {
      const changed = store.getState().settings.tool !== t;
      store.setTool(t);
      const b = query(`[data-tool="${t}"]`);
      retrigger(b, 'wig');
      if (changed) burstAt(b, ACCENT, 8);
    },
    setBrush(n: number) { store.setBrush(n); retrigger(query(`[data-br="${n}"]`), 'pop'); },
    stepBrush(d: number) { this.setBrush(store.getState().settings.brush + d); },
    setMirror(m: MirrorMode) { store.setMirror(m); retrigger(query(`[data-mir="${m}"]`), 'pop'); },
    cycleMirror() { store.cycleMirror(); retrigger(query(`[data-mir="${store.getState().settings.mirror}"]`), 'pop'); },
    toggleGrid() { store.toggleGrid(); retrigger(byId('grid'), 'hit'); retrigger(byId('grid'), 'pop'); },

    pickColor(i: number, el?: Element | null) {
      store.setColor(i);
      retrigger(el, 'pop');
      const hex = palette().colors[i].hex;
      burstAt(el, [hex, hex, '#fff'], 8);
    },
    applyPreset(key: string) {
      const before = store.getState().doc;
      store.applyPreset(key);
      if (store.getState().doc === before) return;
      burstAt(byId('palSel'), palette().colors.map((c) => c.hex), 16);
      retrigger(byId('pal'), 'pop');
    },
    toggleColorEdit() {
      if (store.getState().editingColor === null) store.beginColorEdit();
      else store.commitColorEdit();
    },
    addColor() { store.addColor(); later(() => retrigger(query('.sw[aria-pressed="true"]'), 'pop')); },

    toggleOnion() { store.setOnion(!store.getState().settings.onion); },
    togglePlay() { store.setPlaying(!store.getState().playing); },
    selectFrame(i: number) { store.selectFrame(i); popFrame(); },
    stepFrame(d: number) { store.stepFrame(d); popFrame(); },
    addFrame(copy: boolean) { store.addFrame(copy); popFrame(); },
    deleteFrame() { store.deleteFrame(); popFrame(); },
    moveFrame(d: -1 | 1) { store.moveFrame(d); popFrame(); },

    clear() {
      const before = store.getState().doc;
      store.clearCurrentFrame();
      if (store.getState().doc === before) return;
      retrigger(query('.screen'), 'shake');
      const [x, y] = cellCenter(vp, vp.size / 2 - 0.5, vp.size / 2 - 0.5);
      burst(x, y, palette().colors.map((c) => c.hex), 24);
    },
    resize(n: number) { store.resize(n); flashGrid(vp); },

    async exportAs(kind: ExportKind, scale: number) {
      flashGrid(vp);
      burstAt(byId('export'), ACCENT, 14);
      return store.exportArtwork(kind, scale);
    },

    toggleSfx() { store.toggleSfx(); retrigger(byId('mute'), 'pop'); },
    toggleMusic() {
      store.toggleMusic();
      const on = store.getState().prefs.music;
      burstAt(byId('music'), on ? ['#a9e07a', '#f8d34c', '#fff'] : ['#7b7287'], 10);
    },

    zoomBy(f: number) { if (vp.zoomTo(vp.zoom * f)) store.cue('zoom', vp.zoom); else store.cue('nope'); },
    zoomFit() { vp.fit(); store.cue('size'); },
  };
}
export type Actions = ReturnType<typeof createActions>;
