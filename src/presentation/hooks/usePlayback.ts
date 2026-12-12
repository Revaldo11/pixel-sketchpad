import { useEffect, useRef, useState } from 'react';

/** Frame index to show while playing. Advances at `fps`; resets to `start` each time playback begins. */
export function usePlayback(playing: boolean, fps: number, frameCount: number, start: number): number {
  const [idx, setIdx] = useState(start);
  const startRef = useRef(start);
  startRef.current = start;
  useEffect(() => {
    if (!playing) return;
    let i = startRef.current;
    setIdx(i);
    let last = performance.now();
    let raf = 0;
    const loop = (t: number) => {
      if (t - last >= 1000 / fps) {
        last = t;
        i = (i + 1) % frameCount;
        setIdx(i);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [playing, fps, frameCount]);
  return idx;
}
