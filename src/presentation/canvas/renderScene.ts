import { mirrorCells, brushCells, type Cell, type MirrorMode } from '../../domain/drawing';
import type { Rect } from '../../domain/selection';
import type { Frame } from '../../domain/sprite';
import type { Palette } from '../../domain/palette';
import type { Tool } from '../../application/state';
import type { CanvasTheme } from './theme';
import type { Viewport } from './Viewport';

export interface Scene {
  palette: Palette;
  size: number;
  frame: Frame;        // what to show (current frame, or the playing frame)
  neighbours: Array<{ frame: Frame; alpha: number }>; // onion skin layers
  showGridAlpha: number;
  mirror: MirrorMode;
  tool: Tool;
  usesBrush: boolean;
  brush: number;
  color: number;
  hover: Cell | null;
  theme: CanvasTheme;
  selection: Rect | null;
}

/** Paints the whole drawing surface. No state of its own. */
export function renderScene(ctx: CanvasRenderingContext2D, vp: Viewport, sc: Scene): void {
  const { dpr, size } = vp;
  const s = vp.cell * dpr;
  const W = ctx.canvas.width, H = ctx.canvas.height;
  const OX = vp.ox * dpr, OY = vp.oy * dpr;
  const X = (i: number) => Math.round(OX + i * s);
  const Y = (j: number) => Math.round(OY + j * s);
  ctx.clearRect(0, 0, W, H);

  const x0 = Math.max(0, Math.floor(-OX / s)), x1 = Math.min(size, Math.ceil((W - OX) / s));
  const y0 = Math.max(0, Math.floor(-OY / s)), y1 = Math.min(size, Math.ceil((H - OY) / s));

  // transparency checkerboard
  ctx.fillStyle = sc.theme.checkerA;
  ctx.fillRect(X(0), Y(0), X(size) - X(0), Y(size) - Y(0));
  ctx.fillStyle = sc.theme.checkerB;
  const h = s / 2;
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) {
      const L = OX + x * s, T = OY + y * s;
      ctx.fillRect(Math.round(L), Math.round(T), Math.round(L + h) - Math.round(L), Math.round(T + h) - Math.round(T));
      ctx.fillRect(Math.round(L + h), Math.round(T + h), X(x + 1) - Math.round(L + h), Y(y + 1) - Math.round(T + h));
    }

  const cells = (F: Frame, alpha: number, skip?: Frame) => {
    ctx.globalAlpha = alpha;
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) {
        const v = F[y * size + x];
        if (v >= 0 && (!skip || skip[y * size + x] < 0)) {
          ctx.fillStyle = sc.palette.colors[v]?.hex ?? '#000';
          ctx.fillRect(X(x), Y(y), X(x + 1) - X(x), Y(y + 1) - Y(y));
        }
      }
    ctx.globalAlpha = 1;
  };
  for (const n of sc.neighbours) cells(n.frame, n.alpha, sc.frame);
  cells(sc.frame, 1);

  // grid lines
  if (sc.showGridAlpha > 0.01 && vp.cell >= 3) {
    ctx.globalAlpha = sc.showGridAlpha;
    for (let i = 1; i < size; i++) {
      const major = i % 8 === 0 && size > 8;
      ctx.strokeStyle = major ? sc.theme.gridMajor : sc.theme.grid;
      ctx.lineWidth = major ? Math.max(1, Math.round(dpr * 1.5)) : Math.max(1, Math.round(dpr));
      const px = X(i) + 0.5, py = Y(i) + 0.5;
      ctx.beginPath();
      ctx.moveTo(px, Y(0)); ctx.lineTo(px, Y(size));
      ctx.moveTo(X(0), py); ctx.lineTo(X(size), py);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // mirror axes
  if (sc.mirror !== 'off') {
    ctx.save();
    ctx.strokeStyle = '#d8463a';
    ctx.lineWidth = Math.max(2, 2 * dpr);
    ctx.setLineDash([6 * dpr, 4 * dpr]);
    ctx.beginPath();
    if (sc.mirror !== 'y') { const m = Math.round(OX + (size / 2) * s); ctx.moveTo(m, Y(0)); ctx.lineTo(m, Y(size)); }
    if (sc.mirror !== 'x') { const m = Math.round(OY + (size / 2) * s); ctx.moveTo(X(0), m); ctx.lineTo(X(size), m); }
    ctx.stroke();
    ctx.restore();
  }

  ctx.strokeStyle = 'rgba(0,0,0,.5)';
  ctx.lineWidth = dpr;
  ctx.strokeRect(X(0) - 0.5, Y(0) - 0.5, X(size) - X(0) + 1, Y(size) - Y(0) + 1);

  // selection marquee: dashed white over black, readable on any color
  if (sc.selection) {
    const r = sc.selection;
    const L = X(r.x) + 0.5, T = Y(r.y) + 0.5, w = X(r.x + r.w) - X(r.x) - 1, hh = Y(r.y + r.h) - Y(r.y) - 1;
    ctx.save();
    ctx.lineWidth = Math.max(2, dpr * 2);
    ctx.strokeStyle = '#000';
    ctx.strokeRect(L, T, w, hh);
    ctx.strokeStyle = '#fff';
    ctx.setLineDash([4 * dpr, 4 * dpr]);
    ctx.strokeRect(L, T, w, hh);
    ctx.restore();
  }

  // hover preview: whole brush footprint at every mirrored position
  if (sc.hover) {
    const fp = sc.usesBrush ? brushCells(sc.hover[0], sc.hover[1], sc.brush) : [sc.hover];
    const variants = sc.usesBrush ? mirrorCells(sc.hover[0], sc.hover[1], size, sc.mirror).length : 1;
    for (let k = 0; k < variants; k++) {
      let l = 1e9, t = 1e9, r = -1e9, b = -1e9;
      for (const c of fp) {
        const [x, y] = sc.usesBrush ? mirrorCells(c[0], c[1], size, sc.mirror)[k] : c;
        if (sc.tool === 'pencil' && x >= 0 && y >= 0 && x < size && y < size) {
          ctx.fillStyle = (sc.palette.colors[sc.color]?.hex ?? '#000') + (k ? '55' : '99');
          ctx.fillRect(X(x), Y(y), X(x + 1) - X(x), Y(y + 1) - Y(y));
        }
        l = Math.min(l, x); t = Math.min(t, y); r = Math.max(r, x); b = Math.max(b, y);
      }
      l = Math.max(0, l); t = Math.max(0, t); r = Math.min(size - 1, r); b = Math.min(size - 1, b);
      const L = X(l), T = Y(t), w = X(r + 1) - L, hh = Y(b + 1) - T;
      ctx.lineWidth = Math.max(2, dpr * 2);
      ctx.strokeStyle = k ? 'rgba(255,255,255,.5)' : '#fff';
      ctx.strokeRect(L + 1, T + 1, w - 2, hh - 2);
      ctx.strokeStyle = 'rgba(0,0,0,.7)';
      ctx.lineWidth = 1;
      ctx.strokeRect(L + 0.5, T + 0.5, w - 1, hh - 1);
    }
  }
}
