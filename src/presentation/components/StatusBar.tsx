import { BRUSH_TOOLS } from '../../application/state';
import { useApp, useEditor, useViewportValue } from '../hooks/context';
import { byId } from '../shortcuts';

export function StatusBar() {
  const { viewport } = useApp();
  const pos = useViewportValue(viewport, viewport.readPos);
  const s = useEditor((st) => ({
    size: st.doc.sprite.size, n: st.doc.sprite.frames.length, cur: st.doc.frameIndex, playing: st.playing, tool: st.settings.tool,
    brush: st.settings.brush, mirror: st.settings.mirror, music: st.prefs.music, hint: st.hint,
  }));
  const info = [
    `${s.size} × ${s.size}`,
    s.n > 1 ? `frame ${s.cur + 1}/${s.n}` : null,
    s.playing ? 'Playing' : byId(s.tool).label,
    s.brush > 1 && BRUSH_TOOLS.includes(s.tool) && !s.playing ? `${s.brush}×${s.brush} brush` : null,
    s.mirror !== 'off' ? 'mirror' : null,
  ].filter(Boolean).join(' · ');
  return (
    <div className="status">
      <span id="pos">{s.hint ?? pos}</span>
      <span className={`nowp${s.music ? ' on' : ''}`}>♫ Pocket tune</span>
      {!s.playing && <span className="thint">{byId(s.tool).hint}</span>}
      <span id="info">{info}</span>
    </div>
  );
}
