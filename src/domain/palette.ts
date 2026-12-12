/** Palette entities and colour maths. Pure: no framework, no browser APIs. */

export interface PaletteColor {
  readonly hex: string;
  readonly name: string;
}
export interface Palette {
  readonly key: string; // preset key, or 'custom' once edited
  readonly colors: readonly PaletteColor[];
}
export type Rgb = readonly [number, number, number];

export const MIN_COLORS = 2;
export const MAX_COLORS = 16;
export const CUSTOM_KEY = 'custom';
export const DEFAULT_PRESET = 'sketch';

const HEX = /^#[0-9a-f]{6}$/i;
export const isHex = (v: string): boolean => HEX.test(v);

export const hexToRgb = (hex: string): Rgb => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];
const toHex = (n: number) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0');
export const rgbToHex = ([r, g, b]: Rgb): string => `#${toHex(r)}${toHex(g)}${toHex(b)}`;
export const paletteRgb = (p: Palette): Rgb[] => p.colors.map((c) => hexToRgb(c.hex));

/** Index of the candidate closest to `target` (perceptually weighted), optionally skipping one. */
export function nearestIndex(target: Rgb, candidates: readonly Rgb[], skip = -1): number {
  let best = 0;
  let bestD = Infinity;
  candidates.forEach((c, i) => {
    if (i === skip) return;
    const dr = target[0] - c[0];
    const dg = target[1] - c[1];
    const db = target[2] - c[2];
    const d = 2 * dr * dr + 4 * dg * dg + 3 * db * db;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  });
  return best;
}

const c = (hex: string, name: string): PaletteColor => ({ hex, name });
export interface PalettePreset {
  readonly key: string;
  readonly name: string;
  readonly colors: readonly PaletteColor[];
}

export const PRESETS: readonly PalettePreset[] = [
  { key: 'sketch', name: 'Sketchpad 16', colors: [
    c('#111018', 'Ink'), c('#3b3545', 'Slate'), c('#7b7287', 'Dusk'), c('#c2bcc7', 'Fog'),
    c('#fbf6ea', 'Paper'), c('#8a5232', 'Bark'), c('#d9a066', 'Sand'), c('#f6d6a8', 'Peach'),
    c('#7d1f2b', 'Wine'), c('#d8463a', 'Cherry'), c('#f28b3c', 'Tangerine'), c('#f8d34c', 'Lemon'),
    c('#2f7a4a', 'Pine'), c('#8cc84b', 'Leaf'), c('#2a5f9e', 'Sea'), c('#5ec2e8', 'Sky')] },
  { key: 'handheld', name: 'Handheld green · 4', colors: [
    c('#0f2a1d', 'Deep'), c('#2f5a3a', 'Moss'), c('#7da35a', 'Fern'), c('#d3e6a1', 'Glow')] },
  { key: 'paper', name: 'Ink & paper · 4', colors: [
    c('#141414', 'Ink'), c('#5c5c5c', 'Graphite'), c('#a8a8a8', 'Pencil'), c('#f2f0ea', 'Paper')] },
  { key: 'sunset', name: 'Sunset · 8', colors: [
    c('#1b1029', 'Night'), c('#4a1f4f', 'Plum'), c('#8f2d56', 'Berry'), c('#d9534f', 'Coral'),
    c('#f28f3b', 'Amber'), c('#f6c453', 'Gold'), c('#fbe8a6', 'Haze'), c('#fffaf0', 'Cloud')] },
  { key: 'lagoon', name: 'Lagoon · 8', colors: [
    c('#0b1d2a', 'Abyss'), c('#12406a', 'Deep sea'), c('#1f78a8', 'Lagoon'), c('#36b5c9', 'Reef'),
    c('#7ee0d2', 'Foam'), c('#e8f6e9', 'Spray'), c('#f3c47a', 'Sandbar'), c('#c9684c', 'Coral')] },
  { key: 'forest', name: 'Forest · 8', colors: [
    c('#1a1f16', 'Shade'), c('#2f4a2a', 'Pine'), c('#4f7a3a', 'Canopy'), c('#8fb25a', 'Fern'),
    c('#d9d39a', 'Sunlit'), c('#8a5a3a', 'Bark'), c('#c48a52', 'Acorn'), c('#efe6cf', 'Mist')] },
  { key: 'candy', name: 'Candy · 8', colors: [
    c('#2b1b2e', 'Licorice'), c('#e8577e', 'Cherry'), c('#ff9eb5', 'Bubblegum'), c('#ffd3e0', 'Floss'),
    c('#7fd1c7', 'Mint'), c('#b6f0e8', 'Ice'), c('#fff1a8', 'Lemon'), c('#ffffff', 'Sugar')] },
];

export function presetPalette(key: string): Palette | undefined {
  const p = PRESETS.find((x) => x.key === key);
  return p && { key: p.key, colors: p.colors };
}

export const recolor = (p: Palette, index: number, hex: string): Palette => ({
  key: CUSTOM_KEY,
  colors: p.colors.map((col, i) => (i === index ? { ...col, hex } : col)),
});

/** Adds a lighter copy of the colour at `baseIndex`. */
export function appendColor(p: Palette, baseIndex: number): Palette {
  const [r, g, b] = hexToRgb(p.colors[baseIndex].hex);
  return {
    key: CUSTOM_KEY,
    colors: [...p.colors, c(rgbToHex([r + 40, g + 40, b + 40]), `Color ${p.colors.length + 1}`)],
  };
}

export const dropColor = (p: Palette, index: number): Palette => ({
  key: CUSTOM_KEY,
  colors: p.colors.filter((_, i) => i !== index),
});

export const palettesEqual = (a: Palette, b: Palette): boolean =>
  a.key === b.key && a.colors.length === b.colors.length &&
  a.colors.every((col, i) => col.hex === b.colors[i].hex && col.name === b.colors[i].name);
