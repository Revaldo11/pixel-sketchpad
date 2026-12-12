import { insertFrame, removeFrame, swapFrames, replaceFrame, resizeSprite, blankFrame, isFrameEmpty, MAX_FRAMES } from '../../domain/sprite';
import { currentFrame, type Document } from '../document';

/** Each use case returns the new document, or null when the action isn't possible. */

export const selectFrame = (d: Document, i: number): Document => {
  const n = d.sprite.frames.length;
  return { ...d, frameIndex: ((i % n) + n) % n };
};

export function addFrame(d: Document, copy: boolean): Document | null {
  if (d.sprite.frames.length >= MAX_FRAMES) return null;
  const f = copy ? currentFrame(d).slice() : blankFrame(d.sprite.size);
  return { ...d, sprite: insertFrame(d.sprite, d.frameIndex + 1, f), frameIndex: d.frameIndex + 1 };
}

export function deleteFrame(d: Document): Document | null {
  if (d.sprite.frames.length < 2) return null;
  return { ...d, sprite: removeFrame(d.sprite, d.frameIndex), frameIndex: Math.min(d.frameIndex, d.sprite.frames.length - 2) };
}

export function moveFrame(d: Document, dir: -1 | 1): Document | null {
  const to = d.frameIndex + dir;
  if (to < 0 || to >= d.sprite.frames.length) return null;
  return { ...d, sprite: swapFrames(d.sprite, d.frameIndex, to), frameIndex: to };
}

export function clearFrame(d: Document): Document | null {
  if (isFrameEmpty(currentFrame(d))) return null;
  return { ...d, sprite: replaceFrame(d.sprite, d.frameIndex, blankFrame(d.sprite.size)) };
}

export function resizeCanvas(d: Document, size: number): Document | null {
  return size === d.sprite.size ? null : { ...d, sprite: resizeSprite(d.sprite, size) };
}
