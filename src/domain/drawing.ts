/** Pixel-drawing algorithms. Pure functions over cells and frames. */
import type { Frame } from './sprite';

export type Cell = readonly [number, number];
export type MirrorMode = 'off' | 'x' | 'y' | 'xy';
export type ShapeKind = 'line' | 'rect' | 'ellipse';
export interface PaintOptions {
  readonly size: number;
  readonly mirror: MirrorMode;
  readonly brush: number;
}

export const MIRROR_MODES: readonly MirrorMode[] = ['off', 'x', 'y', 'xy'];

export function mirrorCells(x: number, y: number, size: number, mode: MirrorMode): Cell[] {
  const out: Cell[] = [[x, y]];
  if (mode === 'x' || mode === 'xy') out.push([size - 1 - x, y]);
  if (mode === 'y' || mode === 'xy') out.push([x, size - 1 - y]);
  if (mode === 'xy') out.push([size - 1 - x, size - 1 - y]);
  return out;
}

/** Cells covered by a square brush centred (as far as its size allows) on x,y. */
export function brushCells(x: number, y: number, brush: number): Cell[] {
  const o = -Math.floor((brush - 1) / 2);
  const out: Cell[] = [];
  for (let j = 0; j < brush; j++) for (let i = 0; i < brush; i++) out.push([x + o + i, y + o + j]);
  return out;
}

/** Bresenham line, endpoints included. May include cells outside the grid. */
export function linePoints(x0: number, y0: number, x1: number, y1: number): Cell[] {
  const out: Cell[] = [];
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let e = dx + dy;
  for (;;) {
    out.push([x0, y0]);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * e;
    if (e2 >= dy) { e += dy; x0 += sx; }
    if (e2 <= dx) { e += dx; y0 += sy; }
  }
  return out;
}

export function rectPoints(a: Cell, b: Cell, filled: boolean): Cell[] {
  const l = Math.min(a[0], b[0]), r = Math.max(a[0], b[0]);
  const t = Math.min(a[1], b[1]), bt = Math.max(a[1], b[1]);
  const out: Cell[] = [];
  for (let y = t; y <= bt; y++)
    for (let x = l; x <= r; x++) if (filled || x === l || x === r || y === t || y === bt) out.push([x, y]);
  return out;
}

export function ellipsePoints(a: Cell, b: Cell, filled: boolean): Cell[] {
  const l = Math.min(a[0], b[0]), r = Math.max(a[0], b[0]);
  const t = Math.min(a[1], b[1]), bt = Math.max(a[1], b[1]);
  const mx = (l + r + 1) / 2, my = (t + bt + 1) / 2, rx = (r - l + 1) / 2, ry = (bt - t + 1) / 2;
  const inside = (x: number, y: number) =>
    x >= l && x <= r && y >= t && y <= bt && ((x + 0.5 - mx) / rx) ** 2 + ((y + 0.5 - my) / ry) ** 2 <= 1.0001;
  const out: Cell[] = [];
  for (let y = t; y <= bt; y++)
    for (let x = l; x <= r; x++)
      if (inside(x, y) && (filled || !inside(x + 1, y) || !inside(x - 1, y) || !inside(x, y + 1) || !inside(x, y - 1)))
        out.push([x, y]);
  return out;
}

export function shapePoints(kind: ShapeKind, a: Cell, b: Cell, filled: boolean): Cell[] {
  if (kind === 'line') return linePoints(a[0], a[1], b[0], b[1]);
  return kind === 'rect' ? rectPoints(a, b, filled) : ellipsePoints(a, b, filled);
}

/** Shift-constraint: lines snap to horizontal/vertical/45°, boxes and ellipses to squares/circles. */
export function constrainShape(kind: ShapeKind, start: Cell, end: Cell, size: number): Cell {
  let dx = end[0] - start[0];
  let dy = end[1] - start[1];
  if (kind === 'line') {
    const ax = Math.abs(dx), ay = Math.abs(dy);
    if (ax > 2 * ay) dy = 0;
    else if (ay > 2 * ax) dx = 0;
    else {
      const d = Math.max(ax, ay);
      dx = Math.sign(dx) * d;
      dy = Math.sign(dy) * d;
    }
  } else {
    const d = Math.max(Math.abs(dx), Math.abs(dy));
    dx = (Math.sign(dx) || 1) * d;
    dy = (Math.sign(dy) || 1) * d;
  }
  const clamp = (v: number) => Math.max(0, Math.min(size - 1, v));
  return [clamp(start[0] + dx), clamp(start[1] + dy)];
}

/**
 * Writes `value` into `frame` (mutating it) at every cell, applying brush size and mirroring.
 * `thick: false` skips the brush (used for filled shapes so they keep the dragged size).
 */
export function paint(frame: Frame, cells: readonly Cell[], value: number, o: PaintOptions, thick = true): void {
  const set = (x: number, y: number) => {
    for (const [mx, my] of mirrorCells(x, y, o.size, o.mirror))
      if (mx >= 0 && my >= 0 && mx < o.size && my < o.size) frame[my * o.size + mx] = value;
  };
  for (const [x, y] of cells) {
    if (thick && o.brush > 1) for (const [bx, by] of brushCells(x, y, o.brush)) set(bx, by);
    else set(x, y);
  }
}

/** 4-way flood fill (mutates). Returns false if nothing changed. */
export function floodFill(frame: Frame, size: number, x: number, y: number, value: number): boolean {
  if (x < 0 || y < 0 || x >= size || y >= size) return false;
  const target = frame[y * size + x];
  if (target === value) return false;
  const stack: Cell[] = [[x, y]];
  while (stack.length) {
    const [cx, cy] = stack.pop()!;
    if (cx < 0 || cy < 0 || cx >= size || cy >= size || frame[cy * size + cx] !== target) continue;
    frame[cy * size + cx] = value;
    stack.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
  }
  return true;
}
