import type { MirrorMode } from '../domain/drawing';
import type { Rect } from '../domain/selection';
import { presetPalette, DEFAULT_PRESET } from '../domain/palette';
import { createSprite, blankFrame, type Sprite } from '../domain/sprite';
import type { Document } from './document';

export type Tool = 'pencil' | 'eraser' | 'fill' | 'picker' | 'line' | 'rect' | 'ellipse' | 'select';
export const BRUSH_TOOLS: readonly Tool[] = ['pencil', 'eraser', 'line', 'rect', 'ellipse'];
export const FPS_OPTIONS = [2, 4, 6, 8, 12, 16, 24] as const;
export type BrushSize = 1 | 2 | 3;

/** Preferences about how drawing behaves. Not part of undo history. */
export interface Settings {
  readonly tool: Tool;
  readonly color: number;
  readonly brush: BrushSize;
  readonly mirror: MirrorMode;
  readonly shapeFilled: boolean;
  readonly showGrid: boolean;
  readonly onion: boolean;
  readonly fps: number;
}
export interface Prefs {
  readonly sfx: boolean;
  readonly music: boolean;
}
export interface Notice {
  readonly id: number;
  readonly text: string;
}

export interface EditorState {
  readonly doc: Document;
  readonly settings: Settings;
  readonly prefs: Prefs;
  readonly playing: boolean;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  /** Palette index being edited live, or null. */
  readonly editingColor: number | null;
  readonly selection: Rect | null;
  /** True until the user changes the starter sprite. */
  readonly isSample: boolean;
  /** Short live readout while dragging a shape (e.g. "8 × 5"). */
  readonly hint: string | null;
  readonly notice: Notice | null;
}

export const defaultSettings: Settings = {
  tool: 'pencil', color: 9, brush: 1, mirror: 'off', shapeFilled: false, showGrid: true, onion: false, fps: 8,
};

const SAMPLE_ROWS = [
  '................', '......0000......', '......0550......', '.......00.......', '......0330......', '......0440......',
  '.....004400.....', '....04444440....', '...0444444430...', '...0999999930...', '...0999b99930...', '...0999999930...',
  '....09999930....', '.....000000.....', '................', '................',
];
const SAMPLE_MAP: Record<string, number> = { '0': 0, '3': 3, '4': 4, '5': 5, '9': 9, b: 11 };

/** A small potion-bottle sprite shown on first run. */
export function createSampleDocument(): Document {
  const frame = blankFrame(16);
  SAMPLE_ROWS.forEach((row, y) => [...row].forEach((ch, x) => { if (ch in SAMPLE_MAP) frame[y * 16 + x] = SAMPLE_MAP[ch]; }));
  const sprite: Sprite = createSprite(16, [frame]);
  return { palette: presetPalette(DEFAULT_PRESET)!, sprite, frameIndex: 0 };
}
