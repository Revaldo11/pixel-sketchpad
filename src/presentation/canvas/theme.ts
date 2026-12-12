/**
 * Canvas can't read `light-dark()` custom properties directly, so we resolve them through
 * tiny probe elements and read the computed colour.
 */
const NAMES = ['--chkA', '--chkB', '--gridc', '--gridM'] as const;
type ThemeName = (typeof NAMES)[number];
let probes: Record<ThemeName, HTMLElement> | null = null;

function ensure(): Record<ThemeName, HTMLElement> {
  if (probes) return probes;
  const make = (n: ThemeName) => {
    const el = document.createElement('i');
    el.setAttribute('aria-hidden', 'true');
    el.style.cssText = `position:absolute;width:0;height:0;pointer-events:none;background:var(${n})`;
    document.body.appendChild(el);
    return el;
  };
  probes = Object.fromEntries(NAMES.map((n) => [n, make(n)])) as Record<ThemeName, HTMLElement>;
  return probes;
}

export interface CanvasTheme { checkerA: string; checkerB: string; grid: string; gridMajor: string }
export function readTheme(): CanvasTheme {
  const p = ensure();
  const c = (n: ThemeName) => getComputedStyle(p[n]).backgroundColor;
  return { checkerA: c('--chkA'), checkerB: c('--chkB'), grid: c('--gridc'), gridMajor: c('--gridM') };
}
