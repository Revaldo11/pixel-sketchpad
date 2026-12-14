import { BRUSH_TOOLS, type Tool } from '../../application/state';
import { useApp, useEditor, useViewportValue } from '../hooks/context';

const NAMES: Record<Tool, string> = {
  pencil: 'Pencil', eraser: 'Eraser', fill: 'Fill bucket', picker: 'Eyedropper', line: 'Line', rect: 'Rectangle', ellipse: 'Ellipse', select: 'Select',
};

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
    s.playing ? 'Playing' : NAMES[s.tool],
    s.brush > 1 && BRUSH_TOOLS.includes(s.tool) && !s.playing ? `${s.brush}×${s.brush} brush` : null,
    s.mirror !== 'off' ? 'mirror' : null,
  ].filter(Boolean).join(' · ');
  return (
    <div className="status">
      <span id="pos">{s.hint ?? pos}</span>
      <span className={`nowp${s.music ? ' on' : ''}`}>♫ Pocket tune</span>
      <span id="info">{info}</span>
    </div>
  );
}
