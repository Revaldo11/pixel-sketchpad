import { cloneElement, useEffect, useId, useRef, useState, type ReactElement } from 'react';
import { ariaKeys, type Shortcut } from '../shortcuts';
import { Kbd } from './Kbd';

/** Tooltip naming a button's shortcut: after 400 ms of hover, or at once on keyboard focus. */
export function Tip({ s, side, children }: { s: Shortcut; side: 'right' | 'top'; children: ReactElement<Record<string, unknown>> }) {
  const id = useId();
  const [show, setShow] = useState(false);
  const timer = useRef(0);
  useEffect(() => {
    if (!show) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setShow(false); };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [show]);
  useEffect(() => () => clearTimeout(timer.current), []);
  const hide = () => { clearTimeout(timer.current); setShow(false); };
  return (
    <span className={`tipwrap ${side}`}
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') timer.current = window.setTimeout(() => setShow(true), 400); }}
      onPointerLeave={hide}
      onFocus={(e) => { if (e.target.matches(':focus-visible')) setShow(true); }}
      onBlur={hide}>
      {cloneElement(children, { 'aria-describedby': id, 'aria-keyshortcuts': ariaKeys(s) })}
      <span role="tooltip" id={id} hidden={!show}>
        <span className="tiprow">{s.label} <Kbd keys={s.keys} /></span>
        {s.hint && <small>{s.hint}</small>}
      </span>
    </span>
  );
}
