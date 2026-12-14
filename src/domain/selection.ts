import type { Cell } from './drawing';
import { EMPTY, type Frame } from './sprite';

export interface Rect { readonly x: number; readonly y: number; readonly w: number; readonly h: number }
export interface Clip extends Rect { readonly data: Frame }

export const rectFrom = (a: Cell, b: Cell): Rect => ({
  x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), w: Math.abs(a[0] - b[0]) + 1, h: Math.abs(a[1] - b[1]) + 1,
});
export const inRect = (r: Rect, [x, y]: Cell): boolean => x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h;

/** Keeps a rect wholly on the grid (cropping if bigger), so moving never drops pixels. */
export function fitRect(r: Rect, size: number): Rect {
  const w = Math.min(r.w, size), h = Math.min(r.h, size);
  return { x: Math.max(0, Math.min(r.x, size - w)), y: Math.max(0, Math.min(r.y, size - h)), w, h };
}

export function copyRect(f: Frame, size: number, r: Rect): Clip {
  const data = new Int8Array(r.w * r.h);
  for (let y = 0; y < r.h; y++)
    for (let x = 0; x < r.w; x++) data[y * r.w + x] = f[(r.y + y) * size + r.x + x];
  return { ...r, data };
}

export function clearRect(f: Frame, size: number, r: Rect): Frame {
  const out = f.slice();
  for (let y = r.y; y < r.y + r.h; y++) out.fill(EMPTY, y * size + r.x, y * size + r.x + r.w);
  return out;
}

/** Lays a clip onto a frame at `at`. Empty clip cells leave what is underneath. */
export function stamp(f: Frame, size: number, clip: Clip, at: Rect): Frame {
  const out = f.slice();
  for (let y = 0; y < at.h; y++)
    for (let x = 0; x < at.w; x++) {
      const v = clip.data[y * clip.w + x];
      if (v >= 0) out[(at.y + y) * size + at.x + x] = v;
    }
  return out;
}
