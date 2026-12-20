import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { EXPORT_SCALES, defaultScale, type ExportKind, type ExportOutcome } from '../../application/use-cases/export';
import { useApp, useEditor } from '../hooks/context';
import { Icon } from './Icon';

/** Opens/closes a native <dialog> from a boolean. */
export function useDialog(open: boolean) {
  const ref = useRef<HTMLDialogElement>(null);
  // layout effect: a dialog that starts open (/changelog) must cover the page before the first paint
  useLayoutEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    else if (!open && d.open) d.close();
  }, [open]);
  return ref;
}

export type Preview = Extract<ExportOutcome, { status: 'preview' }>;

export function ExportDialog({ open, locked, onClose, onPreview }: { open: boolean; locked: boolean; onClose: () => void; onPreview: (p: Preview) => void }) {
  const { store, actions } = useApp();
  const ref = useDialog(open);
  const e = useEditor((s) => ({ size: s.doc.sprite.size, n: s.doc.sprite.frames.length, cur: s.doc.frameIndex, fps: s.settings.fps }));
  const [scale, setScale] = useState(defaultScale(e.size));
  useEffect(() => { if (open) setScale(defaultScale(e.size)); }, [open, e.size]);
  const px = e.size * scale;
  const many = e.n > 1;

  const run = async (kind: ExportKind) => {
    onClose();
    const out = await actions.exportAs(kind, scale);
    if (out.status === 'preview') onPreview(out);
  };
  return (
    <dialog ref={ref} aria-labelledby="xT" onClose={onClose}>
      <h2 id="xT">Export</h2>
      <label className="sel" htmlFor="xscale" style={{ marginTop: 10 }}>Pixel size
        <select id="xscale" value={scale} onChange={(ev) => { setScale(+ev.target.value); store.cue('click'); }}>
          {EXPORT_SCALES.map((s) => <option key={s} value={s}>{s === 1 ? '1× (actual size)' : `${s}×`}</option>)}
        </select>
      </label>
      <div className="xopts">
        <button className="xopt" onClick={() => run('png')}><Icon name="xPng" /><b>PNG — this frame</b><small>Frame {e.cur + 1} · {px} × {px} px</small></button>
        <button className="xopt" disabled={locked || !many} onClick={() => run('sheet')}><Icon name="xSheet" /><b>Sprite sheet PNG</b>
          <small>{locked ? 'Sign in to unlock' : many ? `${e.n} frames in a row · ${px * e.n} × ${px} px` : 'Add frames to make a sheet'}</small></button>
        <button className="xopt" disabled={locked || !many} onClick={() => run('gif')}><Icon name="xGif" /><b>Animated GIF</b>
          <small>{locked ? 'Sign in to unlock' : many ? `${e.n} frames · ${e.fps} fps · loops · ${px} × ${px} px` : 'Add frames to animate'}</small></button>
      </div>
      <div className="bar" style={{ justifyContent: 'flex-end' }}><button className="btn" onClick={() => { store.cue('click'); onClose(); }}>Cancel</button></div>
    </dialog>
  );
}

const TITLES: Record<ExportKind, string> = { png: 'Your PNG', sheet: 'Your sprite sheet', gif: 'Your GIF' };

/** Shows the exported image so it can be downloaded or copied. */
export function PreviewDialog({ preview, onClose }: { preview: Preview | null; onClose: () => void }) {
  const { store } = useApp();
  const ref = useDialog(preview !== null);
  const [url, setUrl] = useState('');
  useEffect(() => {
    if (!preview) return;
    const u = URL.createObjectURL(preview.blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [preview]);
  const isGif = preview?.kind === 'gif';

  const copy = async () => {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': preview!.blob })]);
      store.cue('pick');
    } catch { /* clipboard unavailable: the hint tells people to save by hand */ }
  };
  const download = () => {
    const a = document.createElement('a');
    a.href = url;
    a.download = preview!.filename;
    a.click();
    store.cue('pick');
  };
  return (
    <dialog ref={ref} aria-labelledby="dlgT" onClose={onClose}>
      <h2 id="dlgT">{preview ? TITLES[preview.kind] : ''}</h2>
      <p>{preview ? `${preview.filename}. Download it${isGif ? '' : ', or copy it'}.` : ''}</p>
      {url && <img src={url} alt="Exported pixel art" />}
      <div className="bar" style={{ justifyContent: 'flex-end' }}>
        {!isGif && <button className="btn" onClick={copy}>Copy image</button>}
        <button className="btn" onClick={download}>Download</button>
        <button className="btn primary" onClick={() => { store.cue('click'); onClose(); }}>Done</button>
      </div>
    </dialog>
  );
}
