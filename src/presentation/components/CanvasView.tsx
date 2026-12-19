import { useEffect, useRef, useState } from 'react';
import { BRUSH_TOOLS } from '../../application/state';
import type { Cell } from '../../domain/drawing';
import { cellCenter } from '../actions';
import { renderScene } from '../canvas/renderScene';
import { readTheme } from '../canvas/theme';
import { burst, ring } from '../fx/fx';
import { useApp, useEditor } from '../hooks/context';

interface Pinch { dist: number; cx: number; cy: number; cell: number; ox: number; oy: number }
interface Pan { id: number; x: number; y: number; ox: number; oy: number }

/** The drawing surface: renders the scene and turns pointer input into store commands. */
export function CanvasView({ playIndex }: { playIndex: number }) {
  const { store, viewport: vp } = useApp();
  const stageRef = useRef<HTMLDivElement>(null);
  const cvRef = useRef<HTMLCanvasElement>(null);
  const playRef = useRef(playIndex);
  playRef.current = playIndex;
  const drawRef = useRef<() => void>(() => undefined);

  // mutable interaction state: deliberately not React state (changes on every pointer move)
  const v = useRef({
    raf: 0, gridAlpha: 1, hover: null as Cell | null, strokeId: null as number | null,
    ptrs: new Map<number, [number, number]>(), pinch: null as Pinch | null, pan: null as Pan | null, space: false,
  }).current;

  useEffect(() => {
    const cv = cvRef.current!;
    const stage = stageRef.current!;
    const ctx = cv.getContext('2d')!;

    const render = () => {
      v.raf = 0;
      const { doc, settings, playing, selection } = store.getState();
      const frames = doc.sprite.frames;
      const shown = playing ? Math.min(playRef.current, frames.length - 1) : doc.frameIndex;
      const neighbours = settings.onion && !playing && frames.length > 1
        ? [{ frame: frames[(doc.frameIndex - 1 + frames.length) % frames.length], alpha: 0.32 },
           ...(frames.length > 2 ? [{ frame: frames[(doc.frameIndex + 1) % frames.length], alpha: 0.14 }] : [])]
        : [];
      const target = settings.showGrid ? 1 : 0;
      if (Math.abs(v.gridAlpha - target) > 0.01) {
        v.gridAlpha += (target - v.gridAlpha) * (matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0.25);
        draw();
      } else v.gridAlpha = target;
      renderScene(ctx, vp, {
        palette: doc.palette, size: doc.sprite.size, frame: frames[shown], neighbours, showGridAlpha: v.gridAlpha,
        mirror: settings.mirror, tool: settings.tool, usesBrush: BRUSH_TOOLS.includes(settings.tool), brush: settings.brush,
        color: settings.color, hover: playing || v.strokeId !== null ? null : v.hover, theme: readTheme(), selection: playing ? null : selection,
      });
    };
    const draw = () => { if (!v.raf) v.raf = requestAnimationFrame(render); };
    drawRef.current = draw;

    const sync = () => {
      const r = stage.getBoundingClientRect();
      const size = store.getState().doc.sprite.size;
      vp.resize(r.width, r.height, size, window.devicePixelRatio || 1);
      cv.width = Math.round(vp.vw * vp.dpr);
      cv.height = Math.round(vp.vh * vp.dpr);
      draw();
    };
    sync();

    // keep the surface in step with state, viewport and theme
    let lastSize = store.getState().doc.sprite.size;
    const offStore = store.subscribe(() => {
      const size = store.getState().doc.sprite.size;
      if (size !== lastSize) { lastSize = size; sync(); } else draw();
    });
    const offVp = vp.subscribe(draw);
    const ro = new ResizeObserver(sync);
    ro.observe(stage);
    const mo = new MutationObserver(draw);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    const mq = matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', draw);

    // ---- pointer input ----
    const local = (e: { clientX: number; clientY: number }): [number, number] => {
      const r = cv.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    const cellAt = (e: { clientX: number; clientY: number }): Cell => vp.cellAt(...local(e));
    const startPinch = () => {
      const [a, b] = [...v.ptrs.values()];
      v.pinch = { dist: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, cx: (a[0] + b[0]) / 2, cy: (a[1] + b[1]) / 2, cell: vp.cell, ox: vp.ox, oy: vp.oy };
    };

    const onDown = (e: PointerEvent) => {
      try { cv.setPointerCapture(e.pointerId); } catch { /* not capturable */ }
      v.ptrs.set(e.pointerId, local(e));
      if (e.pointerType === 'touch' && v.ptrs.size === 2) { store.cancelStroke(); v.strokeId = null; startPinch(); return; }
      if (v.ptrs.size > 1) return;
      if (e.button === 1 || v.space) {
        e.preventDefault();
        v.pan = { id: e.pointerId, x: e.clientX, y: e.clientY, ox: vp.ox, oy: vp.oy };
        cv.classList.add('grabbing');
        return;
      }
      if (e.button !== 0 && e.button !== 2) return;
      const c = cellAt(e);
      if (!vp.inside(c)) return;
      e.preventDefault();
      const { tool, color } = store.getState().settings;
      if (e.button === 0 && (e.altKey || tool === 'picker')) {
        const picked = store.pickAt(c);
        if (picked !== null) burst(...cellCenter(vp, c[0], c[1]), [store.getState().doc.palette.colors[picked].hex, '#fff'], 8, 40);
        return;
      }
      if (e.button === 0 && tool === 'fill') {
        const seeds = store.fillAt(c);
        if (seeds) {
          seeds.forEach(([x, y]) => ring(stage, vp.ox + x * vp.cell, vp.oy + y * vp.cell, vp.cell, vp.size));
          burst(...cellCenter(vp, c[0], c[1]), [store.getState().doc.palette.colors[color].hex, '#fff'], 12, 60);
        }
        return;
      }
      store.beginStroke(c, { erase: e.button === 2, shift: e.shiftKey });
      v.strokeId = e.pointerId;
    };

    const onMove = (e: PointerEvent) => {
      if (v.ptrs.has(e.pointerId)) v.ptrs.set(e.pointerId, local(e));
      if (v.pinch && v.ptrs.size >= 2) {
        const [a, b] = [...v.ptrs.values()];
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        const p = v.pinch;
        vp.pinch(p.cell * (d / p.dist), (p.cx - p.ox) / p.cell, (p.cy - p.oy) / p.cell, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
        return;
      }
      if (v.pan && e.pointerId === v.pan.id) { vp.panTo(v.pan.ox + e.clientX - v.pan.x, v.pan.oy + e.clientY - v.pan.y); return; }
      const c = cellAt(e);
      if (v.strokeId === e.pointerId) {
        const evs = e.getCoalescedEvents?.() ?? [];
        for (const ev of evs.length ? evs : [e]) store.updateStroke(cellAt(ev), e.shiftKey);
      }
      const nh = vp.inside(c) ? c : null;
      if (String(nh) !== String(v.hover)) { v.hover = nh; draw(); }
      vp.setPos(nh ? `${c[0] + 1}, ${c[1] + 1}` : '–, –');
    };

    const onUp = (e: PointerEvent) => {
      v.ptrs.delete(e.pointerId);
      if (v.pinch && v.ptrs.size < 2) { v.pinch = null; return; }
      if (v.pan && e.pointerId === v.pan.id) { v.pan = null; cv.classList.remove('grabbing'); return; }
      if (v.strokeId === e.pointerId) { v.strokeId = null; store.endStroke(); }
    };
    const onLeave = () => {
      if (v.strokeId === null) { v.hover = null; vp.setPos('–, –'); draw(); }
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const [mx, my] = local(e);
      const f = e.ctrlKey ? Math.exp(-e.deltaY * 0.01) : e.deltaY < 0 ? 1.2 : 1 / 1.2;
      if (vp.zoomTo(vp.zoom * f, mx, my) && !e.ctrlKey) store.cue('zoom', vp.zoom);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== ' ' || (e.target as HTMLElement).closest?.('select,dialog,input')) return;
      e.preventDefault();
      if (!v.space) { v.space = true; cv.classList.add('grab'); }
    };
    const onKeyUp = (e: KeyboardEvent) => { if (e.key === ' ') { v.space = false; cv.classList.remove('grab'); } };

    cv.addEventListener('pointerdown', onDown);
    cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerup', onUp);
    cv.addEventListener('pointercancel', onUp);
    cv.addEventListener('pointerleave', onLeave);
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    cv.addEventListener('wheel', onWheel, { passive: false });
    addEventListener('keydown', onKeyDown);
    addEventListener('keyup', onKeyUp);

    return () => {
      cancelAnimationFrame(v.raf);
      v.raf = 0;
      drawRef.current = () => undefined;
      offStore(); offVp(); ro.disconnect(); mo.disconnect();
      mq.removeEventListener('change', draw);
      cv.removeEventListener('pointerdown', onDown);
      cv.removeEventListener('pointermove', onMove);
      cv.removeEventListener('pointerup', onUp);
      cv.removeEventListener('pointercancel', onUp);
      cv.removeEventListener('pointerleave', onLeave);
      cv.removeEventListener('wheel', onWheel);
      removeEventListener('keydown', onKeyDown);
      removeEventListener('keyup', onKeyUp);
    };
  }, [store, vp, v]);

  // advancing the playing frame only needs a repaint
  useEffect(() => { drawRef.current(); }, [playIndex]);

  return (
    <div className="stage" id="stage" ref={stageRef} data-tour="canvas">
      <canvas id="cv" ref={cvRef} aria-label="Drawing grid" />
      <GridTag />
    </div>
  );
}

/** Brief "Grid lines on/off" label when the grid is toggled. */
function GridTag() {
  const show = useEditor((s) => s.settings.showGrid);
  const [tag, setTag] = useState<{ text: string; on: boolean }>({ text: '', on: false });
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    setTag({ text: show ? 'Grid lines on' : 'Grid lines off', on: true });
    const t = setTimeout(() => setTag((x) => ({ ...x, on: false })), 900);
    return () => clearTimeout(t);
  }, [show]);
  return <div className={`gridTag${tag.on ? ' on' : ''}`}>{tag.text}</div>;
}
