import type { Tool } from '../application/state';

export type Group = 'Tools' | 'Drawing' | 'Frames' | 'View' | 'Sound' | 'Help';
export const GROUPS: Group[] = ['Tools', 'Drawing', 'Frames', 'View', 'Sound', 'Help'];

export interface Shortcut {
  id: string;
  label: string;
  /** One chip per element, no '+'. 'Ctrl' renders as ⌘ on Mac. */
  keys: string[];
  group: Group;
  tool?: Tool;
  /** Static status-bar / tooltip hint for a tool. */
  hint?: string;
  /** e.key values (lower case) the handler accepts; aliases are not shown in the sheet. Defaults to the last key. */
  match?: string[];
}

export const SHORTCUTS: Shortcut[] = [
  { id: 'pencil', label: 'Pencil', keys: ['B'], group: 'Tools', tool: 'pencil', match: ['b', 'p'], hint: 'Right-click erases' },
  { id: 'eraser', label: 'Eraser', keys: ['E'], group: 'Tools', tool: 'eraser', hint: 'Drag to erase' },
  { id: 'fill', label: 'Fill', keys: ['G'], group: 'Tools', tool: 'fill', match: ['g', 'f'], hint: 'Fills the touching area' },
  { id: 'picker', label: 'Pick color', keys: ['I'], group: 'Tools', tool: 'picker', hint: 'Alt-click picks with any tool' },
  { id: 'line', label: 'Line', keys: ['L'], group: 'Tools', tool: 'line', hint: 'Hold Shift for straight or 45°' },
  { id: 'rect', label: 'Rectangle', keys: ['R'], group: 'Tools', tool: 'rect', match: ['r', 'u'], hint: 'Hold Shift for a square' },
  { id: 'ellipse', label: 'Ellipse', keys: ['O'], group: 'Tools', tool: 'ellipse', hint: 'Hold Shift for a circle' },
  { id: 'select', label: 'Select', keys: ['S'], group: 'Tools', tool: 'select', hint: 'Drag to mark, drag inside to move' },

  { id: 'undo', label: 'Undo', keys: ['Ctrl', 'Z'], group: 'Drawing' },
  { id: 'redo', label: 'Redo', keys: ['Ctrl', '⇧', 'Z'], group: 'Drawing' },
  { id: 'mirror', label: 'Mirror mode', keys: ['X'], group: 'Drawing' },
  { id: 'brushDown', label: 'Smaller brush', keys: ['['], group: 'Drawing' },
  { id: 'brushUp', label: 'Bigger brush', keys: [']'], group: 'Drawing' },
  { id: 'editColor', label: 'Edit color', keys: ['C'], group: 'Drawing' },

  { id: 'prevFrame', label: 'Previous frame', keys: [','], group: 'Frames' },
  { id: 'nextFrame', label: 'Next frame', keys: ['.'], group: 'Frames' },
  { id: 'dupFrame', label: 'Duplicate frame', keys: ['D'], group: 'Frames' },
  { id: 'play', label: 'Play / pause', keys: ['Enter'], group: 'Frames' },
  { id: 'onion', label: 'Onion skin', keys: ['K'], group: 'Frames' },

  { id: 'zoomIn', label: 'Zoom in', keys: ['+'], group: 'View', match: ['+', '='] },
  { id: 'zoomOut', label: 'Zoom out', keys: ['−'], group: 'View', match: ['-', '_'] },
  { id: 'zoomFit', label: 'Fit to screen', keys: ['0'], group: 'View' },
  { id: 'grid', label: 'Grid lines', keys: ['H'], group: 'View' },

  { id: 'sfx', label: 'Sound effects', keys: ['M'], group: 'Sound' },
  { id: 'music', label: 'Music', keys: ['N'], group: 'Sound' },

  { id: 'help', label: 'Show shortcuts', keys: ['?'], group: 'Help' },
];

export const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);
export const showKey = (k: string, mac = isMac) => (k === 'Ctrl' && mac ? '⌘' : k);
export const byId = (id: string) => SHORTCUTS.find((s) => s.id === id)!;
export const matchKeys = (s: Shortcut) => s.match ?? [s.keys[s.keys.length - 1].toLowerCase()];

const ARIA: Record<string, string> = { '⇧': 'Shift', '−': '-' };
/** W3C names for aria-keyshortcuts, e.g. "Control+Shift+Z". */
export const ariaKeys = (s: Shortcut, mac = isMac) =>
  s.keys.map((k) => (k === 'Ctrl' ? (mac ? 'Meta' : 'Control') : ARIA[k] ?? k)).join('+');

/** Groups with their matching shortcuts; empty groups are dropped. */
export function filterShortcuts(q: string): Array<[Group, Shortcut[]]> {
  const t = q.trim().toLowerCase();
  const hit = (s: Shortcut) => !t || s.label.toLowerCase().includes(t) || s.keys.join(' ').toLowerCase().includes(t);
  return GROUPS.map((g) => [g, SHORTCUTS.filter((s) => s.group === g && hit(s))] as [Group, Shortcut[]]).filter(([, l]) => l.length > 0);
}

type Flags = Pick<Storage, 'getItem' | 'setItem'>;
export const storage = (kind: 'localStorage' | 'sessionStorage' = 'localStorage'): Flags | undefined => { try { return globalThis[kind]; } catch { return undefined; } };
export const SHEET_FLAG = 'shortcutsSeen';
export const TOUR_FLAG = 'tourSeen';
/** Kept in sessionStorage: a reload stays in the editor, a new tab starts at the onboarding page again. */
export const ONBOARDING_FLAG = 'onboardingSeen';
/** One-time UI flags. Unreadable storage counts as seen so nothing nags on every visit. */
export function seen(key: string, s: Flags | undefined = storage()): boolean {
  try { return !s || s.getItem(key) === '1'; } catch { return true; }
}
export function markSeen(key: string, s: Flags | undefined = storage()): void {
  try { s?.setItem(key, '1'); } catch { /* storage full or blocked */ }
}
