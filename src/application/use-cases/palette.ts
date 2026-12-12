import {
  MAX_COLORS, MIN_COLORS, appendColor, dropColor, hexToRgb, isHex, nearestIndex, paletteRgb, presetPalette, recolor,
} from '../../domain/palette';
import { colorUsage, remapColors } from '../../domain/sprite';
import type { Document } from '../document';

/** Switch to a preset; every pixel moves to the nearest colour of the new set. */
export function switchPreset(d: Document, key: string, color: number): { doc: Document; color: number } | null {
  const next = presetPalette(key);
  if (!next) return null;
  const from = paletteRgb(d.palette);
  const to = paletteRgb(next);
  const map = from.map((c) => nearestIndex(c, to));
  return { doc: { ...d, palette: next, sprite: remapColors(d.sprite, (v) => map[v] ?? 0) }, color: map[color] ?? 0 };
}

export function setColorHex(d: Document, index: number, hex: string): Document {
  return isHex(hex) ? { ...d, palette: recolor(d.palette, index, hex.toLowerCase()) } : d;
}

export function addColor(d: Document, base: number): { doc: Document; color: number } | null {
  if (d.palette.colors.length >= MAX_COLORS) return null;
  const palette = appendColor(d.palette, base);
  return { doc: { ...d, palette }, color: palette.colors.length - 1 };
}

/** Removes a colour; its pixels take the nearest remaining colour. */
export function removeColor(d: Document, index: number) {
  if (d.palette.colors.length <= MIN_COLORS) return null;
  const rgb = d.palette.colors.map((c) => hexToRgb(c.hex));
  const to = nearestIndex(rgb[index], rgb, index);
  const toAfter = to > index ? to - 1 : to;
  const moved = colorUsage(d.sprite, index);
  const sprite = remapColors(d.sprite, (v) => (v === index ? toAfter : v > index ? v - 1 : v));
  const palette = dropColor(d.palette, index);
  return {
    doc: { ...d, palette, sprite } as Document,
    color: Math.min(toAfter, palette.colors.length - 1),
    moved,
    name: d.palette.colors[index].name,
    toName: palette.colors[toAfter].name,
  };
}
