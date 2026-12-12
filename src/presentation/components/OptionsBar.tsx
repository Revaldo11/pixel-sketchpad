import { BRUSH_TOOLS } from '../../application/state';
import type { MirrorMode } from '../../domain/drawing';
import { useApp, useEditor, useViewportValue } from '../hooks/context';
import { Icon, type IconName } from './Icon';

const MIRRORS: Array<{ mode: MirrorMode; icon?: IconName; title: string }> = [
  { mode: 'off', title: 'No mirroring' },
  { mode: 'x', icon: 'mirX', title: 'Mirror left ↔ right' },
  { mode: 'y', icon: 'mirY', title: 'Mirror top ↕ bottom' },
  { mode: 'xy', icon: 'mirXY', title: 'Mirror both ways (4 quadrants)' },
];

/** Mirror, brush size, shape style and zoom controls above the canvas. */
export function OptionsBar() {
  const { store, viewport, actions } = useApp();
  const o = useEditor((s) => ({ mirror: s.settings.mirror, brush: s.settings.brush, tool: s.settings.tool, filled: s.settings.shapeFilled }));
  const zoom = useViewportValue(viewport, viewport.zoomPercent);
  const brushVisible = BRUSH_TOOLS.includes(o.tool);
  const shapeVisible = o.tool === 'rect' || o.tool === 'ellipse';
  return (
    <div className="opts">
      <div className="seg" role="group" aria-label="Mirror"><span>Mirror</span>
        {MIRRORS.map((m) => (
          <button key={m.mode} data-mir={m.mode} aria-pressed={o.mirror === m.mode} title={m.title} aria-label={m.title}
            onClick={() => actions.setMirror(m.mode)}>{m.icon ? <Icon name={m.icon} /> : 'Off'}</button>
        ))}
      </div>
      {/* Always rendered (just dimmed when n/a) so the canvas never jumps when the tool changes. */}
      <div className={`seg${brushVisible ? '' : ' off'}`} role="group" aria-label="Brush size"><span>Brush</span>
        {[1, 2, 3].map((n) => (
          <button key={n} data-br={n} aria-pressed={o.brush === n} disabled={!brushVisible} title={`${n} × ${n} brush ([ and ] change size)`} aria-label={`Brush size ${n}`}
            onClick={() => actions.setBrush(n)}>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d={n === 1 ? 'M6 6h4v4H6z' : n === 2 ? 'M4 4h8v8H4z' : 'M2 2h12v12H2z'} /></svg>
          </button>
        ))}
      </div>
      <div className={`seg${shapeVisible ? '' : ' off'}`} role="group" aria-label="Shape style"><span>Shape</span>
        <button aria-pressed={!o.filled} disabled={!shapeVisible} onClick={() => store.setShapeFilled(false)}>Outline</button>
        <button aria-pressed={o.filled} disabled={!shapeVisible} onClick={() => store.setShapeFilled(true)}>Filled</button>
      </div>
      <div className="seg zoom" role="group" aria-label="Zoom">
        <button id="zout" title="Zoom out (−)" aria-label="Zoom out" onClick={() => actions.zoomBy(1 / 1.5)}>
          <svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M3 7h10v2H3z" /></svg></button>
        <button id="zlab" title="Fit to screen (0)" onClick={actions.zoomFit}>{zoom}%</button>
        <button id="zin" title="Zoom in (+)" aria-label="Zoom in" onClick={() => actions.zoomBy(1.5)}>
          <svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M3 7h10v2H3zM7 3h2v10H7z" /></svg></button>
      </div>
    </div>
  );
}
