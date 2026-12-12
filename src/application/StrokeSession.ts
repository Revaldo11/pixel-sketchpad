import { constrainShape, paint, linePoints, shapePoints, type Cell, type MirrorMode, type ShapeKind } from '../domain/drawing';
import { replaceFrame, type Frame } from '../domain/sprite';
import { currentFrame, type Document } from './document';

export interface StrokeConfig {
  readonly value: number; // palette index, or -1 to erase
  readonly brush: number;
  readonly mirror: MirrorMode;
  readonly shape?: ShapeKind; // omit for freehand
  readonly filled: boolean;
}

/** One pointer-down → pointer-up gesture. Produces the document as it looks mid-stroke. */
export class StrokeSession {
  readonly before: Document;
  private work: Frame;
  private readonly size: number;
  private last: Cell;
  private end: Cell;
  private shift = false;
  private visited = new Set<string>();

  constructor(before: Document, private readonly cfg: StrokeConfig, private readonly start: Cell) {
    this.before = before;
    this.size = before.sprite.size;
    this.work = currentFrame(before).slice();
    this.last = start;
    this.end = start;
    if (cfg.shape) this.drawShape();
    else paint(this.work, [start], cfg.value, this.opts());
    this.visited.add(start.join(','));
  }

  private opts() { return { size: this.size, mirror: this.cfg.mirror, brush: this.cfg.brush }; }

  private drawShape(): void {
    const kind = this.cfg.shape!;
    const end = this.shift ? constrainShape(kind, this.start, this.end, this.size) : this.end;
    this.work = currentFrame(this.before).slice();
    paint(this.work, shapePoints(kind, this.start, end, this.cfg.filled), this.cfg.value, this.opts(),
      !(this.cfg.filled && kind !== 'line'));
    this.resolvedEnd = end;
  }
  private resolvedEnd: Cell = [0, 0];

  get isShape(): boolean { return !!this.cfg.shape; }
  get erasing(): boolean { return this.cfg.value < 0; }

  /** Moves the pointer. Returns true if the picture changed. */
  extend(cell: Cell, shift: boolean): { changed: boolean; entered: boolean } {
    if (this.cfg.shape) {
      const clamp = (v: number) => Math.max(0, Math.min(this.size - 1, v));
      const end: Cell = [clamp(cell[0]), clamp(cell[1])];
      if (end[0] === this.end[0] && end[1] === this.end[1] && shift === this.shift) return { changed: false, entered: false };
      this.end = end;
      this.shift = shift;
      this.drawShape();
      return { changed: true, entered: true };
    }
    paint(this.work, linePoints(this.last[0], this.last[1], cell[0], cell[1]), this.cfg.value, this.opts());
    this.last = cell;
    const key = cell.join(',');
    const entered = !this.visited.has(key);
    this.visited.add(key);
    return { changed: true, entered };
  }

  /** Short readout for shapes: dimensions, or from → to for lines. */
  get hint(): string | null {
    if (!this.cfg.shape) return null;
    const [a, b] = [this.start, this.resolvedEnd];
    if (this.cfg.shape === 'line') return `${a[0] + 1}, ${a[1] + 1} → ${b[0] + 1}, ${b[1] + 1}`;
    return `${Math.abs(b[0] - a[0]) + 1} × ${Math.abs(b[1] - a[1]) + 1}`;
  }

  /** The document with the stroke applied so far. */
  get document(): Document {
    return { ...this.before, sprite: replaceFrame(this.before.sprite, this.before.frameIndex, this.work.slice()) };
  }
}
