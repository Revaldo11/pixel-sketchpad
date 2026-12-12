/** Sprite entity: a square grid with one or more frames. Operations return new values. */

/** One value per cell: a palette index, or EMPTY (-1) for transparent. Treat as immutable once stored. */
export type Frame = Int8Array;
export const EMPTY = -1;
export const MAX_FRAMES = 24;
export const GRID_SIZES = [8, 16, 24, 32, 48, 64] as const;

export interface Sprite {
  readonly size: number;
  readonly frames: readonly Frame[];
}

export const blankFrame = (size: number): Frame => new Int8Array(size * size).fill(EMPTY);
export const createSprite = (size: number, frames: readonly Frame[] = [blankFrame(size)]): Sprite => ({ size, frames });

export const replaceFrame = (s: Sprite, i: number, f: Frame): Sprite => ({
  size: s.size,
  frames: s.frames.map((x, k) => (k === i ? f : x)),
});
export const insertFrame = (s: Sprite, at: number, f: Frame): Sprite => ({
  size: s.size,
  frames: [...s.frames.slice(0, at), f, ...s.frames.slice(at)],
});
export const removeFrame = (s: Sprite, i: number): Sprite => ({
  size: s.size,
  frames: s.frames.filter((_, k) => k !== i),
});
export function swapFrames(s: Sprite, i: number, j: number): Sprite {
  const frames = s.frames.slice();
  [frames[i], frames[j]] = [frames[j], frames[i]];
  return { size: s.size, frames };
}

/** Changes the grid size, keeping the artwork centred (cropping if it no longer fits). */
export function resizeSprite(s: Sprite, size: number): Sprite {
  const off = Math.floor((size - s.size) / 2);
  const frames = s.frames.map((F) => {
    const out = blankFrame(size);
    for (let y = 0; y < s.size; y++)
      for (let x = 0; x < s.size; x++) {
        const nx = x + off;
        const ny = y + off;
        if (nx >= 0 && ny >= 0 && nx < size && ny < size) out[ny * size + nx] = F[y * s.size + x];
      }
    return out;
  });
  return { size, frames };
}

export const isFrameEmpty = (f: Frame): boolean => f.every((v) => v < 0);
export const isSpriteEmpty = (s: Sprite): boolean => s.frames.every(isFrameEmpty);

export function colorUsage(s: Sprite, index: number): number {
  let n = 0;
  for (const F of s.frames) for (const v of F) if (v === index) n++;
  return n;
}

export function remapColors(s: Sprite, map: (v: number) => number): Sprite {
  return {
    size: s.size,
    frames: s.frames.map((F) => Int8Array.from(F, (v) => (v < 0 ? v : map(v)))),
  };
}

export function framesEqual(a: Frame, b: Frame): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}
