import { useEffect, useState } from 'react';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { filterShortcuts } from '../shortcuts';
import { useDialog } from './Dialogs';
import { Kbd } from './Kbd';

const MOUSE = 'Mouse: scroll to zoom · Space-drag or middle-drag to pan · right-click erases · Alt-click picks a color.';
// Only what CanvasView actually handles on touch.
const GESTURES: Array<[string, string]> = [
  ['One finger', 'Draw with the current tool'],
  ['Two fingers', 'Pinch to zoom, drag to pan'],
];

/** The full shortcut list (or touch gestures on hover-less screens) in a modal dialog. */
export function ShortcutSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useDialog(open);
  const touch = useMediaQuery('(hover: none)');
  const [q, setQ] = useState('');
  useEffect(() => { if (open) setQ(''); }, [open]);
  const groups = filterShortcuts(q);
  return (
    <dialog ref={ref} className="sheet" aria-labelledby="scT" onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      <div className="sheetin">
        <div className="sheethead">
          <h2 id="scT">{touch ? 'Gestures' : 'Keyboard shortcuts'}</h2>
          {!touch && <input type="text" aria-label="Search shortcuts" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} />}
          <button className="btn close" aria-label="Close" onClick={onClose}>✕</button>
        </div>
        {touch ? (
          <ul className="slist">{GESTURES.map(([g, what]) => <li key={g}><span>{what}</span><b>{g}</b></li>)}</ul>
        ) : groups.length ? (
          <div className="sgrid">
            {groups.map(([g, list], i) => (
              <section key={g} style={{ animationDelay: q ? '0ms' : `${80 + i * 40}ms` }}>
                <h3>{g}</h3>
                <ul className="slist">{list.map((s) => <li key={s.id}><span>{s.label}</span><Kbd keys={s.keys} /></li>)}</ul>
              </section>
            ))}
          </div>
        ) : <p className="note">No shortcut matches “{q}”.</p>}
        {!touch && <p className="note sfoot">{MOUSE}</p>}
      </div>
    </dialog>
  );
}
