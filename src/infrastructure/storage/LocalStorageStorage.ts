import type { Document } from '../../application/document';
import type { StoragePort, StoredProject } from '../../application/ports';
import { FPS_OPTIONS, type BrushSize, type Prefs, type Settings } from '../../application/state';
import { MIRROR_MODES, type MirrorMode } from '../../domain/drawing';
import { MAX_COLORS, MIN_COLORS, PRESETS, CUSTOM_KEY, DEFAULT_PRESET, isHex, presetPalette, type Palette } from '../../domain/palette';
import { createSprite } from '../../domain/sprite';

/**
 * Persists the project in localStorage using the same JSON shape as the earlier
 * (vanilla JS) version, so drawings made before the rewrite still open.
 */
const PROJECT_KEY = 'pixel-sketchpad-v1';
const MUTE_KEY = 'pixel-sketchpad-mute';
const MUSIC_KEY = 'pixel-sketchpad-music';

interface StoredShape {
  pal?: [string, string][];
  palKey?: string;
  N: number;
  frames?: number[][];
  px?: number[]; // very first version: one frame
  cur?: number;
  fps?: number;
  onion?: boolean;
  color?: number;
  showGrid?: boolean;
  mirror?: string;
  shapeFill?: boolean;
  brush?: number;
}

export class LocalStorageStorage implements StoragePort {
  constructor(private readonly store: Storage = localStorage) {}

  loadProject(): StoredProject | null {
    try {
      const raw = this.store.getItem(PROJECT_KEY);
      if (!raw) return null;
      const s = JSON.parse(raw) as StoredShape;
      const size = s?.N;
      const frames = Array.isArray(s?.frames) ? s.frames : s?.px ? [s.px] : null;
      if (!size || !frames?.length || frames.some((f) => f.length !== size * size)) return null;

      let palette: Palette = presetPalette(DEFAULT_PRESET)!;
      if (Array.isArray(s.pal) && s.pal.length >= MIN_COLORS && s.pal.length <= MAX_COLORS &&
          s.pal.every((c) => Array.isArray(c) && isHex(String(c[0])))) {
        const key = PRESETS.some((p) => p.key === s.palKey) ? s.palKey! : CUSTOM_KEY;
        palette = { key, colors: s.pal.map(([hex, name]) => ({ hex: hex.toLowerCase(), name: String(name || hex) })) };
      }
      const doc: Document = {
        palette,
        sprite: createSprite(size, frames.map((f) => Int8Array.from(f))),
        frameIndex: Math.min(frames.length - 1, Math.max(0, (s.cur ?? 0) | 0)),
      };
      const settings: Partial<Settings> = {
        fps: FPS_OPTIONS.find((f) => f === s.fps) ?? 8,
        onion: !!s.onion,
        color: typeof s.color === 'number' ? s.color : 9,
        showGrid: s.showGrid !== false,
        mirror: MIRROR_MODES.includes(s.mirror as MirrorMode) ? (s.mirror as MirrorMode) : 'off',
        shapeFilled: !!s.shapeFill,
        brush: ([1, 2, 3].includes(s.brush ?? 1) ? s.brush : 1) as BrushSize,
      };
      return { doc, settings };
    } catch {
      return null;
    }
  }

  saveProject(doc: Document, st: Settings): void {
    const data: StoredShape = {
      pal: doc.palette.colors.map((c) => [c.hex, c.name]),
      palKey: doc.palette.key,
      N: doc.sprite.size,
      frames: doc.sprite.frames.map((f) => Array.from(f)),
      cur: doc.frameIndex,
      fps: st.fps, onion: st.onion, color: st.color, showGrid: st.showGrid,
      mirror: st.mirror, shapeFill: st.shapeFilled, brush: st.brush,
    };
    try { this.store.setItem(PROJECT_KEY, JSON.stringify(data)); } catch { /* storage may be unavailable */ }
  }

  loadPrefs(): Prefs {
    try {
      return { sfx: this.store.getItem(MUTE_KEY) !== '1', music: this.store.getItem(MUSIC_KEY) === '1' };
    } catch {
      return { sfx: true, music: false };
    }
  }

  savePrefs(p: Prefs): void {
    try {
      this.store.setItem(MUTE_KEY, p.sfx ? '0' : '1');
      this.store.setItem(MUSIC_KEY, p.music ? '1' : '0');
    } catch { /* ignore */ }
  }
}
