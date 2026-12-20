import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { Kbd } from './Kbd';

interface Step { target: string; title: string; text: (touch: boolean) => React.ReactNode }
const STEPS: Step[] = [
  { target: 'rail', title: 'Tools', text: (t) => (t ? 'Pick a tool here.' : 'Pick a tool here. The small letter on each button is its shortcut.') },
  { target: 'canvas', title: 'Canvas', text: () => <>Draw on the canvas. Right-click erases, <Kbd keys={['Alt']} />-click picks a color.</> },
  { target: 'palette', title: 'Palette', text: () => 'Choose a color. Edit one and every pixel using it changes too.' },
  { target: 'shortcuts', title: 'Shortcuts', text: (t) => (t ? 'The Gestures button shows the touch gestures.' : <>Press <Kbd keys={['?']} /> any time to see every shortcut.</>) },
];

/** Index of the next step, or null after the last. */
export const nextStep = (i: number, n: number): number | null => (i + 1 < n ? i + 1 : null);

/** First-visit walkthrough: a non-modal card next to each highlighted area. */
export function Tour({ onDone }: { onDone: () => void }) {
  const id = useId();
  const touch = useMediaQuery('(hover: none)');
  const [i, setI] = useState(0);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const step = STEPS[i];

  useLayoutEffect(() => {
    const el = document.querySelector(`[data-tour="${step.target}"]`);
    el?.classList.add('tour-hl');
    const place = () => {
      if (!el) return setPos(null);
      const r = el.getBoundingClientRect(), W = 300, H = 170;
      if (r.right + W + 24 < innerWidth) setPos({ left: r.right + 12, top: Math.max(12, Math.min(r.top, innerHeight - H)) });
      else if (r.bottom + H + 12 < innerHeight) setPos({ left: Math.max(12, Math.min(r.left, innerWidth - W - 12)), top: r.bottom + 12 });
      else setPos({ left: Math.max(12, r.left + 12), top: Math.max(12, r.top + 12) });
    };
    place();
    nextRef.current?.focus();
    addEventListener('resize', place);
    addEventListener('scroll', place, true);
    return () => { el?.classList.remove('tour-hl'); removeEventListener('resize', place); removeEventListener('scroll', place, true); };
  }, [step.target]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); onDone(); } };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [onDone]);

  const next = nextStep(i, STEPS.length);
  return (
    <div className="tour" role="dialog" aria-labelledby={id} aria-live="polite" style={pos ?? undefined}>
      <h2 id={id}>{step.title} <small>{i + 1} / {STEPS.length}</small></h2>
      <p>{step.text(touch)}</p>
      <div className="bar">
        <button className="btn" onClick={onDone}>Skip</button>
        <button className="btn primary" ref={nextRef} onClick={() => (next === null ? onDone() : setI(next))}>{next === null ? 'Done' : 'Next'}</button>
      </div>
    </div>
  );
}
