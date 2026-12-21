import { useEffect, useState, type CSSProperties } from 'react';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { Icon } from './Icon';

const SWATCHES = [
  ['#111018', 'Ink'], ['#d8463a', 'Cherry'], ['#f28b3c', 'Tangerine'], ['#f8d34c', 'Lemon'],
  ['#8cc84b', 'Leaf'], ['#2f7a4a', 'Pine'], ['#2a5f9e', 'Sea'], ['#5ec2e8', 'Sky'],
];

/** Landing page between the splash and the editor. */
export function Onboarding({ onStart, onLogin, onChangelog, inert }: { onStart: () => void; onLogin?: () => void; onChangelog?: () => void; inert: boolean }) {
  const still = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [color, setColor] = useState(1);
  const [pop, setPop] = useState(false);
  useEffect(() => {
    if (still || inert) return;
    let off = 0;
    const timer = setInterval(() => {
      setColor((c) => (c + 1) % SWATCHES.length);
      setPop(true);
      off = window.setTimeout(() => setPop(false), 160);
    }, 2200);
    return () => { clearInterval(timer); clearTimeout(off); setPop(false); };
  }, [still, inert]);
  const [hex, name] = SWATCHES[color];

  return (
    <div className="onb" inert={inert}>
      <header>
        <p className="onbName"><i aria-hidden="true" />Pixel Sketchpad</p>
        <div className="onbNav">
          {onChangelog && <button className="btn" onClick={onChangelog}><Icon name="doc" />Changelog</button>}
          {onLogin && <button className="btn" aria-haspopup="dialog" onClick={onLogin}><Icon name="user" />Login / Sign up</button>}
        </div>
      </header>
      <main>
        <div className="onbText">
          <span className="onbTag">PIXEL ART CANVAS · 16×16</span>
          <h1>What can you draw with 256 squares?</h1>
          <p>Pick a color, click a square, and watch your first sprite appear. It’s that easy.</p>
          <button className="btn primary onbCta" onClick={onStart}>Try drawing now<Icon name="arrow" /></button>
        </div>
        <div className="onbCard" style={{ '--c': hex } as CSSProperties}>
          <div className="onbScreen">
            <div>
              <div className="onbPop" style={pop ? { transform: 'scale(1.18)' } : undefined}>
                <svg width="160" height="160" viewBox="0 0 16 16" shapeRendering="crispEdges" role="img" aria-label="Pixel heart sprite">
                  <path d="M2 4h4v1H2zM10 4h4v1h-4zM1 5h14v4H1zM2 9h12v1H2zM3 10h10v1H3zM4 11h8v1H4zM5 12h6v1H5zM6 13h4v1H6zM7 14h2v1H7z" />
                  <path fill="#fbf6ea" d="M3 6h2v2H3z" />
                  <path className="shade" d="M6 5h4v1H6zM12 9h2v1h-2z" />
                </svg>
              </div>
            </div>
            <p><span>16×16 · x8</span><span>{name.toUpperCase()}</span></p>
          </div>
          <div className="onbSwatches" aria-hidden="true">
            {SWATCHES.map(([h], i) => <b key={h} className={i === color ? 'on' : undefined} style={{ background: h }} />)}
          </div>
        </div>
      </main>
    </div>
  );
}
