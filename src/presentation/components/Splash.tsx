import { useEffect, type CSSProperties } from 'react';
import { Icon } from './Icon';

const PX = 16; // on-screen size of one logo pixel
const STEP = 18; // ms between two pixels

/** The logo's pixels on an 8×8 grid in drawing order: one zigzag pencil stroke. Same shape as the favicon. */
export const CELLS = Array.from({ length: 8 }, (_, y) => {
  const row = Array.from({ length: 8 }, (_, x) => ({ x, y, face: x < 6 && y < 6 })).filter((c) => c.face || (c.x > 1 && y > 1));
  return y % 2 ? row.reverse() : row;
}).flat();
const PATH = `M${CELLS.map((c) => `${(c.x + 0.5) * PX} ${(c.y + 0.5) * PX}`).join('L')}`;

/** Intro on opening the page: a pencil draws the logo, the name appears, then it fades. Click, Esc, Enter or Space skips. */
export function Splash({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!['Escape', 'Enter', ' '].includes(e.key)) return;
      e.preventDefault(); // or Enter would also press the tour's freshly focused Next button
      onDone();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [onDone]);
  return (
    <div className="splash" aria-hidden="true" style={{ '--draw': `${CELLS.length * STEP}ms` } as CSSProperties}
      onClick={onDone} onAnimationEnd={(e) => { if (e.animationName === 'splashOut') onDone(); }}>
      <div className="splashLogo">
        <svg viewBox="0 0 8 8" shapeRendering="crispEdges">
          {CELLS.map((c, i) => (
            <rect key={i} x={c.x} y={c.y} width="1" height="1" fill={c.face ? 'var(--red)' : 'var(--redD)'} style={{ animationDelay: `${i * STEP}ms` }} />
          ))}
        </svg>
        <span className="splashPen" style={{ offsetPath: `path("${PATH}")` }}><Icon name="pencil" /></span>
      </div>
      <p>Pixel sketchpad</p>
    </div>
  );
}
