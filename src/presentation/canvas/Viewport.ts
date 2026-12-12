/**
 * Zoom/pan state for the drawing surface. A view-model: pure maths plus a tiny
 * subscription so React components (zoom label, status bar) can follow it.
 */
export class Viewport {
  size = 16;
  vw = 0;
  vh = 0;
  dpr = 1;
  base = 1; // px per cell at 100%
  zoom = 1;
  cell = 1; // px per cell now
  ox = 0;
  oy = 0;
  /** Hover readout for the status bar. */
  pos = '–, –';
  private fitted = 0;
  private readonly listeners = new Set<() => void>();

  subscribe = (l: () => void): (() => void) => { this.listeners.add(l); return () => this.listeners.delete(l); };
  private emit(): void { this.listeners.forEach((l) => l()); }
  /** Stable primitive for useSyncExternalStore. */
  zoomPercent = (): number => Math.round(this.zoom * 100);
  readPos = (): string => this.pos;
  setPos(p: string): void { if (p !== this.pos) { this.pos = p; this.emit(); } }

  get zoomMax(): number { return Math.max(2, Math.ceil(96 / this.base)); }

  private clamp(): void {
    const g = this.cell * this.size;
    const m = 40;
    this.ox = g <= this.vw ? (this.vw - g) / 2 : Math.min(m, Math.max(this.vw - g - m, this.ox));
    this.oy = g <= this.vh ? (this.vh - g) / 2 : Math.min(m, Math.max(this.vh - g - m, this.oy));
  }

  /** Call when the surface or grid size changes. Keeps the centre in place when possible. */
  resize(w: number, h: number, size: number, dpr: number): void {
    this.size = size;
    this.vw = Math.max(64, w);
    this.vh = Math.max(64, h);
    this.dpr = dpr;
    const cx = this.vw / 2, cy = this.vh / 2;
    const gx = (cx - this.ox) / this.cell, gy = (cy - this.oy) / this.cell;
    this.base = Math.max(1, Math.floor(Math.min(this.vw, this.vh) / size));
    if (this.fitted !== size) {
      this.fitted = size;
      this.zoom = 1;
      this.cell = this.base;
      this.ox = (this.vw - this.cell * size) / 2;
      this.oy = (this.vh - this.cell * size) / 2;
    } else {
      this.zoom = Math.min(this.zoom, this.zoomMax);
      this.cell = this.base * this.zoom;
      this.ox = cx - gx * this.cell;
      this.oy = cy - gy * this.cell;
    }
    this.clamp();
    this.emit();
  }

  zoomTo(z: number, mx = this.vw / 2, my = this.vh / 2): boolean {
    z = Math.max(1, Math.min(this.zoomMax, z));
    if (Math.abs(z - this.zoom) < 1e-3) return false;
    const gx = (mx - this.ox) / this.cell, gy = (my - this.oy) / this.cell;
    this.zoom = z;
    this.cell = this.base * z;
    this.ox = mx - gx * this.cell;
    this.oy = my - gy * this.cell;
    this.clamp();
    this.emit();
    return true;
  }

  fit(): void {
    this.zoom = 1;
    this.cell = this.base;
    this.ox = (this.vw - this.cell * this.size) / 2;
    this.oy = (this.vh - this.cell * this.size) / 2;
    this.emit();
  }

  panTo(ox: number, oy: number): void { this.ox = ox; this.oy = oy; this.clamp(); this.emit(); }

  /** Pinch: scale the cell size about an anchor grid point, then place it under the new centre. */
  pinch(cell: number, anchorGx: number, anchorGy: number, cx: number, cy: number): void {
    const c = Math.max(this.base, Math.min(this.base * this.zoomMax, cell));
    this.zoom = c / this.base;
    this.cell = c;
    this.ox = cx - anchorGx * c;
    this.oy = cy - anchorGy * c;
    this.clamp();
    this.emit();
  }

  /** Grid cell under a point given in surface pixels (may be outside the grid). */
  cellAt(px: number, py: number): [number, number] {
    return [Math.floor((px - this.ox) / this.cell), Math.floor((py - this.oy) / this.cell)];
  }
  inside([x, y]: readonly [number, number]): boolean { return x >= 0 && y >= 0 && x < this.size && y < this.size; }
}
