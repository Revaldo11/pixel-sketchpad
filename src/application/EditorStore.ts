import { MIRROR_MODES, floodFill, mirrorCells, type Cell, type MirrorMode, type ShapeKind } from '../domain/drawing';
import { PRESETS } from '../domain/palette';
import { MAX_FRAMES, replaceFrame } from '../domain/sprite';
import { currentFrame, sameDocument, type Document } from './document';
import { History } from './history';
import type { ArtworkExporter, MusicPort, SfxName, SoundPort, StoragePort } from './ports';
import { StrokeSession } from './StrokeSession';
import {
  FPS_OPTIONS, defaultSettings, createSampleDocument,
  type BrushSize, type EditorState, type Settings, type Tool,
} from './state';
import { addFrame, clearFrame, deleteFrame, moveFrame, resizeCanvas, selectFrame } from './use-cases/frames';
import { addColor, removeColor, setColorHex, switchPreset } from './use-cases/palette';
import { exportArtwork, type ExportKind, type ExportOutcome } from './use-cases/export';

export interface EditorDeps {
  storage: StoragePort;
  sound: SoundPort;
  music: MusicPort;
  exporter: ArtworkExporter;
}

const SHAPE_TOOLS: readonly Tool[] = ['line', 'rect', 'ellipse'];

/**
 * Application service: holds editor state, runs use cases, records history, and talks to
 * the outside world only through ports. The UI subscribes; it never mutates state directly.
 */
export class EditorStore {
  private state: EditorState;
  private readonly listeners = new Set<() => void>();
  private readonly history = new History<Document>(200);
  private stroke: StrokeSession | null = null;
  private colorEdit: { index: number; base: Document } | null = null;
  private noticeSeq = 0;

  constructor(private readonly deps: EditorDeps) {
    const stored = deps.storage.loadProject();
    const prefs = deps.storage.loadPrefs();
    const doc = stored?.doc ?? createSampleDocument();
    const settings: Settings = { ...defaultSettings, ...stored?.settings };
    deps.sound.setMuted(!prefs.sfx);
    this.state = {
      doc, settings: { ...settings, tool: 'pencil', color: Math.min(settings.color, doc.palette.colors.length - 1) },
      prefs, playing: false, canUndo: false, canRedo: false, editingColor: null,
      isSample: !stored, hint: null, notice: null,
    };
  }

  // ---- subscription (useSyncExternalStore-friendly) ----
  subscribe = (l: () => void): (() => void) => {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  };
  getState = (): EditorState => this.state;

  private set(patch: Partial<EditorState>): void {
    this.state = { ...this.state, ...patch, canUndo: this.history.canUndo, canRedo: this.history.canRedo };
    this.listeners.forEach((l) => l());
  }
  private persist(): void { this.deps.storage.saveProject(this.state.doc, this.state.settings); }
  private notify(text: string): void { this.set({ notice: { id: ++this.noticeSeq, text } }); }
  private sfx(name: SfxName, arg?: number): void { this.deps.sound.play(name, arg); }

  /** Applies a recorded change to the document. */
  private commit(next: Document, before: Document = this.state.doc, extra: Partial<EditorState> = {}): void {
    if (!sameDocument(before, next)) this.history.push(before);
    this.set({ doc: next, isSample: false, ...extra });
    this.persist();
  }
  private updateSettings(patch: Partial<Settings>): void {
    this.set({ settings: { ...this.state.settings, ...patch } });
    this.persist();
  }
  private stopPlayback(): void { if (this.state.playing) this.setPlaying(false); }

  // ---- tools & settings ----
  setTool(tool: Tool, quiet = false): void {
    this.closeColorEdit(true);
    if (!quiet && tool !== this.state.settings.tool) this.sfx('tool');
    this.updateSettings({ tool });
  }
  setColor(color: number, quiet = false): void {
    if (this.colorEdit && this.colorEdit.index !== color) this.commitColorEdit();
    if (!quiet && color !== this.state.settings.color) this.sfx('color', color);
    const { tool } = this.state.settings;
    this.updateSettings({ color, tool: !quiet && (tool === 'eraser' || tool === 'picker') ? 'pencil' : tool });
  }
  setBrush(n: number): void {
    const brush = Math.max(1, Math.min(3, n)) as BrushSize;
    if (brush === this.state.settings.brush) { this.sfx('nope'); return; }
    this.sfx('brush', brush);
    this.updateSettings({ brush });
    this.notify(`Brush ${brush} × ${brush}`);
  }
  setMirror(mirror: MirrorMode): void {
    this.sfx('grid', mirror !== 'off' ? 1 : 0);
    this.updateSettings({ mirror });
    this.notify({ off: 'Mirror off', x: 'Mirror left ↔ right', y: 'Mirror top ↕ bottom', xy: 'Mirror both ways' }[mirror]);
  }
  cycleMirror(): void {
    this.setMirror(MIRROR_MODES[(MIRROR_MODES.indexOf(this.state.settings.mirror) + 1) % MIRROR_MODES.length]);
  }
  setShapeFilled(shapeFilled: boolean): void { this.sfx('tool'); this.updateSettings({ shapeFilled }); }
  toggleGrid(): void {
    const showGrid = !this.state.settings.showGrid;
    this.sfx('grid', showGrid ? 1 : 0);
    this.updateSettings({ showGrid });
  }
  setOnion(onion: boolean): void {
    this.sfx('grid', onion ? 1 : 0);
    this.updateSettings({ onion });
    this.notify(onion ? 'Onion skin on — previous frame shows faintly' : 'Onion skin off');
  }
  setFps(fps: number): void {
    if (!FPS_OPTIONS.includes(fps as (typeof FPS_OPTIONS)[number])) return;
    this.sfx('zoom', fps / 4);
    this.updateSettings({ fps });
  }

  // ---- history ----
  undo(): void {
    this.cancelStroke();
    this.closeColorEdit(false);
    const prev = this.history.undo(this.state.doc);
    if (!prev) { this.sfx('nope'); return; }
    this.sfx('undo');
    this.restore(prev);
  }
  redo(): void {
    this.cancelStroke();
    this.closeColorEdit(false);
    const next = this.history.redo(this.state.doc);
    if (!next) { this.sfx('nope'); return; }
    this.sfx('redo');
    this.restore(next);
  }
  private restore(doc: Document): void {
    const color = Math.min(this.state.settings.color, doc.palette.colors.length - 1);
    this.set({ doc, settings: { ...this.state.settings, color } });
    this.persist();
  }

  // ---- drawing ----
  /** Starts a freehand or shape stroke. `erase` = secondary button. */
  beginStroke(cell: Cell, opts: { erase: boolean; shift: boolean }): void {
    const { settings, doc } = this.state;
    this.stopPlayback();
    this.closeColorEdit(true);
    const shape = SHAPE_TOOLS.includes(settings.tool) ? (settings.tool as ShapeKind) : undefined;
    const erasing = opts.erase || settings.tool === 'eraser';
    this.stroke = new StrokeSession(doc, {
      value: erasing ? -1 : settings.color, brush: settings.brush, mirror: settings.mirror, shape,
      filled: settings.shapeFilled,
    }, cell);
    if (shape) this.sfx('click');
    else this.sfx(erasing ? 'erase' : 'draw', settings.color);
    this.set({ doc: this.stroke.document, hint: this.stroke.hint, isSample: false });
  }
  updateStroke(cell: Cell, shift: boolean): void {
    const s = this.stroke;
    if (!s) return;
    const { changed, entered } = s.extend(cell, shift);
    if (!changed) return;
    if (s.isShape) this.sfx('draw', Math.max(0, this.state.settings.color));
    else if (entered) this.sfx(s.erasing ? 'erase' : 'draw', this.state.settings.color);
    this.set({ doc: s.document, hint: s.hint });
  }
  endStroke(): void {
    const s = this.stroke;
    if (!s) return;
    this.stroke = null;
    const changed = !sameDocument(s.before, this.state.doc);
    if (changed && s.isShape) this.sfx('shape');
    this.commit(this.state.doc, s.before, { hint: null });
  }
  cancelStroke(): void {
    const s = this.stroke;
    if (!s) return;
    this.stroke = null;
    this.set({ doc: s.before, hint: null });
  }
  get isStroking(): boolean { return this.stroke !== null; }

  /** Flood-fills (mirrored). Returns the cells that were seeded, or null if nothing changed. */
  fillAt(cell: Cell): Cell[] | null {
    const { doc, settings } = this.state;
    this.stopPlayback();
    const frame = currentFrame(doc).slice();
    const seeds = mirrorCells(cell[0], cell[1], doc.sprite.size, settings.mirror);
    let changed = false;
    for (const [x, y] of seeds) changed = floodFill(frame, doc.sprite.size, x, y, settings.color) || changed;
    if (!changed) { this.sfx('nope'); return null; }
    this.sfx('fill');
    this.commit({ ...doc, sprite: replaceFrame(doc.sprite, doc.frameIndex, frame) });
    return seeds.slice() as Cell[];
  }

  /** Eyedropper. Returns the picked palette index, or null for an empty pixel. */
  pickAt(cell: Cell): number | null {
    const { doc } = this.state;
    const v = currentFrame(doc)[cell[1] * doc.sprite.size + cell[0]];
    if (v === undefined || v < 0) { this.sfx('nope'); this.notify('Empty pixel — nothing to pick'); return null; }
    this.sfx('pick');
    this.updateSettings({ color: v });
    return v;
  }

  // ---- canvas ----
  clearCurrentFrame(): void {
    this.stopPlayback();
    const next = clearFrame(this.state.doc);
    if (!next) { this.sfx('nope'); return; }
    this.sfx('clear');
    this.commit(next);
    this.notify(next.sprite.frames.length > 1 ? `Frame ${next.frameIndex + 1} cleared — Undo brings it back` : 'Canvas cleared — Undo brings it back');
  }
  resize(size: number): void {
    this.stopPlayback();
    const next = resizeCanvas(this.state.doc, size);
    if (!next) return;
    this.sfx('size');
    this.commit(next);
  }

  // ---- frames ----
  selectFrame(i: number, quiet = false): void {
    this.stopPlayback();
    const doc = selectFrame(this.state.doc, i);
    if (doc.frameIndex === this.state.doc.frameIndex) return;
    if (!quiet) this.sfx('frame', doc.frameIndex);
    this.set({ doc });
    this.persist();
  }
  stepFrame(delta: number): void { this.selectFrame(this.state.doc.frameIndex + delta); }
  addFrame(copy: boolean): void {
    this.stopPlayback();
    const next = addFrame(this.state.doc, copy);
    if (!next) { this.sfx('nope'); this.notify(`Up to ${MAX_FRAMES} frames`); return; }
    this.sfx('shape');
    this.commit(next);
    this.notify(copy ? `Frame ${next.frameIndex} duplicated` : `Frame ${next.frameIndex + 1} added`);
  }
  deleteFrame(): void {
    this.stopPlayback();
    const n = this.state.doc.frameIndex + 1;
    const next = deleteFrame(this.state.doc);
    if (!next) { this.sfx('nope'); return; }
    this.sfx('undo');
    this.commit(next);
    this.notify(`Frame ${n} deleted — Undo brings it back`);
  }
  moveFrame(dir: -1 | 1): void {
    this.stopPlayback();
    const next = moveFrame(this.state.doc, dir);
    if (!next) { this.sfx('nope'); return; }
    this.sfx('tool');
    this.commit(next);
  }
  setPlaying(on: boolean): void {
    if (on && this.state.doc.sprite.frames.length < 2) { this.sfx('nope'); this.notify('Add a second frame to animate'); return; }
    this.sfx(on ? 'export' : 'undo');
    this.set({ playing: on });
  }

  // ---- palette ----
  applyPreset(key: string): void {
    this.closeColorEdit(true);
    const res = switchPreset(this.state.doc, key, this.state.settings.color);
    if (!res) return;
    this.commit(res.doc);
    this.updateSettings({ color: res.color });
    this.sfx('palette');
    this.notify(`${PRESETS.find((p) => p.key === key)?.name ?? key} — drawing recolored to the nearest colors. Undo to go back.`);
  }
  beginColorEdit(): void {
    if (this.colorEdit) return;
    this.colorEdit = { index: this.state.settings.color, base: this.state.doc };
    this.sfx('tool');
    this.set({ editingColor: this.colorEdit.index });
  }
  /** Live preview while the colour picker moves; nothing is recorded until commit. */
  previewColor(hex: string): void {
    if (!this.colorEdit) return;
    this.set({ doc: setColorHex(this.state.doc, this.colorEdit.index, hex) });
  }
  commitColorEdit(): void { this.closeColorEdit(true); }
  cancelColorEdit(): void { if (this.colorEdit) this.sfx('undo'); this.closeColorEdit(false); }
  private closeColorEdit(commit: boolean): void {
    const e = this.colorEdit;
    if (!e) return;
    this.colorEdit = null;
    if (commit) {
      if (!sameDocument(e.base, this.state.doc)) this.sfx('shape');
      this.commit(this.state.doc, e.base, { editingColor: null });
    } else {
      this.set({ doc: e.base, editingColor: null });
      this.persist();
    }
  }
  addColor(): void {
    this.closeColorEdit(true);
    const res = addColor(this.state.doc, this.state.settings.color);
    if (!res) { this.sfx('nope'); this.notify('Palettes hold up to 16 colors — that keeps the retro look'); return; }
    this.commit(res.doc);
    this.updateSettings({ color: res.color });
    this.sfx('shape');
    this.beginColorEdit();
  }
  removeColor(): void {
    this.closeColorEdit(true);
    const res = removeColor(this.state.doc, this.state.settings.color);
    if (!res) { this.sfx('nope'); return; }
    this.commit(res.doc);
    this.updateSettings({ color: res.color });
    this.sfx('erase');
    this.notify(res.moved ? `${res.name} removed — ${res.moved} pixel${res.moved > 1 ? 's' : ''} now use ${res.toName}` : `${res.name} removed`);
  }

  // ---- export ----
  async exportArtwork(kind: ExportKind, scale: number): Promise<ExportOutcome> {
    this.stopPlayback();
    const out = await exportArtwork(this.deps, this.state.doc, this.state.settings.fps, kind, scale);
    if (out.status === 'empty') { this.sfx('nope'); this.notify(kind === 'png' ? 'This frame is empty' : 'Nothing to export yet — draw something first'); }
    else this.sfx('export');
    return out;
  }

  /** Lets the UI play a feedback sound for view-only actions (zoom, dialogs). */
  cue(name: SfxName, arg?: number): void { this.sfx(name, arg); }

  // ---- audio preferences ----
  toggleSfx(): void {
    const sfx = !this.state.prefs.sfx;
    this.deps.sound.setMuted(!sfx);
    this.set({ prefs: { ...this.state.prefs, sfx } });
    this.deps.storage.savePrefs(this.state.prefs);
    if (sfx) this.sfx('tool');
    this.notify(sfx ? 'Sound on' : 'Sound off');
  }
  toggleMusic(): void { this.setMusic(!this.state.prefs.music, true); }
  /** Browsers only allow audio after a gesture: call on the first interaction to resume remembered music. */
  resumeRememberedMusic(): void {
    if (this.state.prefs.music && !this.deps.music.playing) this.setMusic(true, false);
  }
  private setMusic(on: boolean, announce: boolean): void {
    const ok = on ? this.deps.music.start() : (this.deps.music.stop(), true);
    const music = on && ok;
    this.set({ prefs: { ...this.state.prefs, music } });
    this.deps.storage.savePrefs(this.state.prefs);
    if (!on) this.sfx('undo');
    if (announce) this.notify(music ? 'Music on — “Pocket tune”' : 'Music off');
  }
}

