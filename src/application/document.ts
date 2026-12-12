import { palettesEqual, type Palette } from '../domain/palette';
import { framesEqual, type Frame, type Sprite } from '../domain/sprite';

/** The undoable part of the editor: what the artwork is made of. */
export interface Document {
  readonly palette: Palette;
  readonly sprite: Sprite;
  readonly frameIndex: number;
}

export const currentFrame = (d: Document): Frame => d.sprite.frames[d.frameIndex];

export function sameDocument(a: Document, b: Document): boolean {
  if (a === b) return true;
  if (a.frameIndex !== b.frameIndex || a.sprite.size !== b.sprite.size) return false;
  if (a.sprite.frames.length !== b.sprite.frames.length || !palettesEqual(a.palette, b.palette)) return false;
  return a.sprite.frames.every((f, i) => framesEqual(f, b.sprite.frames[i]));
}
