import { memo, useEffect, useRef } from 'react';
import { FPS_OPTIONS } from '../../application/state';
import { hexToRgb, type Palette } from '../../domain/palette';
import { MAX_FRAMES, type Frame } from '../../domain/sprite';
import { useApp, useEditor } from '../hooks/context';
import { Icon } from './Icon';
import { EXTRA_PATHS } from './iconData';

/** One frame's thumbnail. Repaints only when its frame or the palette changes. */
const Thumb = memo(function Thumb({ frame, size, palette }: { frame: Frame; size: number; palette: Palette }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    c.width = c.height = size;
    const ctx = c.getContext('2d')!;
    const img = ctx.createImageData(size, size);
    const rgb = palette.colors.map((p) => hexToRgb(p.hex));
    for (let i = 0; i < frame.length; i++) {
      const v = frame[i];
      if (v >= 0 && rgb[v]) { img.data[i * 4] = rgb[v][0]; img.data[i * 4 + 1] = rgb[v][1]; img.data[i * 4 + 2] = rgb[v][2]; img.data[i * 4 + 3] = 255; }
    }
    ctx.putImageData(img, 0, 0);
  }, [frame, size, palette]);
  return <canvas ref={ref} />;
});

export function FrameStrip({ playIndex }: { playIndex: number }) {
  const { actions } = useApp();
  const t = useEditor((s) => ({
    frames: s.doc.sprite.frames, size: s.doc.sprite.size, palette: s.doc.palette, cur: s.doc.frameIndex,
    playing: s.playing, fps: s.settings.fps, onion: s.settings.onion,
  }));
  const n = t.frames.length;
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    strip.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [t.cur, n]);
  const { store } = useApp();

  return (
    <div className="tl" role="group" aria-label="Animation frames">
      <div className="seg">
        <button id="play" aria-pressed={t.playing} aria-label={t.playing ? 'Pause animation' : 'Play animation'} title="Play / pause animation (Enter)" onClick={actions.togglePlay}>
          <svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d={t.playing ? EXTRA_PATHS.pauseI : EXTRA_PATHS.playI} /></svg>
        </button>
        <select className="fps" aria-label="Frames per second" title="Playback speed" value={t.fps} onChange={(e) => store.setFps(+e.target.value)}>
          {FPS_OPTIONS.map((f) => <option key={f} value={f}>{f} fps</option>)}
        </select>
        <button id="onion" aria-pressed={t.onion} title="Onion skin: see neighbour frames faintly (K)" onClick={actions.toggleOnion}>Onion</button>
      </div>
      <div className="frames" id="frames" role="listbox" aria-label="Frames" ref={strip}>
        {t.frames.map((f, k) => (
          <button key={k} className={`fr${t.playing && k === playIndex ? ' playing' : ''}`} role="option" data-k={k}
            aria-label={`Frame ${k + 1}`} aria-current={k === t.cur} aria-selected={k === t.cur} onClick={() => actions.selectFrame(k)}>
            <Thumb frame={f} size={t.size} palette={t.palette} /><span>{k + 1}</span>
          </button>
        ))}
        <button className="frAdd" id="frAdd" title="Add empty frame (A)" aria-label="Add frame" disabled={n >= MAX_FRAMES} onClick={() => actions.addFrame(false)}>+</button>
      </div>
      <div className="seg">
        <button id="frLeft" title="Move frame earlier" aria-label="Move frame earlier" disabled={t.cur === 0} onClick={() => actions.moveFrame(-1)}><Icon name="left" /></button>
        <button id="frRight" title="Move frame later" aria-label="Move frame later" disabled={t.cur === n - 1} onClick={() => actions.moveFrame(1)}><Icon name="right" /></button>
        <button id="frDup" title="Duplicate frame (D)" aria-label="Duplicate frame" disabled={n >= MAX_FRAMES} onClick={() => actions.addFrame(true)}><Icon name="dup" /></button>
        <button id="frDel" title="Delete frame" aria-label="Delete frame" disabled={n < 2} onClick={actions.deleteFrame}><Icon name="trash" /></button>
      </div>
    </div>
  );
}
