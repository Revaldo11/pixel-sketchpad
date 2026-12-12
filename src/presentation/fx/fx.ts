/** Small DOM effects for button and canvas feedback. Disabled when the user prefers reduced motion. */
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Re-triggers a CSS animation class on an element. */
export function retrigger(el: Element | null | undefined, cls: string): void {
  if (!el || reduced()) return;
  el.classList.remove(cls);
  void (el as HTMLElement).offsetWidth;
  el.classList.add(cls);
  el.addEventListener('animationend', () => el.classList.remove(cls), { once: true });
}

/** A burst of square particles at viewport coordinates x,y. */
export function burst(x: number, y: number, colors: string[], n = 10, spread = 70): void {
  if (reduced() || !document.body.animate) return;
  for (let i = 0; i < n; i++) {
    const d = document.createElement('i');
    d.className = 'fx';
    d.style.left = `${x - 4}px`;
    d.style.top = `${y - 4}px`;
    d.style.background = colors[i % colors.length];
    document.body.appendChild(d);
    const ang = Math.random() * Math.PI * 2;
    const v = spread * (0.5 + Math.random() * 0.7);
    const dx = Math.cos(ang) * v;
    const dy = Math.sin(ang) * v - 30;
    d.animate(
      [{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${dx}px,${dy + 50}px) scale(.3)`, opacity: 0 }],
      { duration: 450 + Math.random() * 250, easing: 'cubic-bezier(.2,.6,.4,1)' },
    ).onfinish = () => d.remove();
  }
}
export function burstAt(el: Element | null | undefined, colors: string[], n?: number): void {
  if (!el) return;
  const r = el.getBoundingClientRect();
  burst(r.left + r.width / 2, r.top + r.height / 2, colors, n);
}

/** Expanding ring around a cell, inside `container` (positioned relative). */
export function ring(container: HTMLElement, left: number, top: number, size: number, grid: number): void {
  if (reduced() || !document.body.animate) return;
  const el = document.createElement('div');
  el.className = 'ring';
  Object.assign(el.style, { left: `${left}px`, top: `${top}px`, width: `${size}px`, height: `${size}px` });
  container.appendChild(el);
  el.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: `scale(${Math.min(12, grid / 2)})`, opacity: 0 }],
    { duration: 500, easing: 'ease-out' }).onfinish = () => el.remove();
}

/** White flash over the drawing area. */
export function flash(container: HTMLElement, left: number, top: number, size: number): void {
  if (reduced() || !document.body.animate) return;
  const el = document.createElement('div');
  el.className = 'flash';
  Object.assign(el.style, { left: `${left}px`, top: `${top}px`, width: `${size}px`, height: `${size}px`, inset: 'auto' });
  container.appendChild(el);
  el.animate([{ opacity: 0.85 }, { opacity: 0 }], { duration: 420, easing: 'ease-out' }).onfinish = () => el.remove();
}
