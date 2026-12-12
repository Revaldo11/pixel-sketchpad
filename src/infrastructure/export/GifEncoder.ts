import type { Rgb } from '../../domain/palette';
import type { Frame } from '../../domain/sprite';

/** LZW as used by GIF. Returns the compressed bytes (without block framing). */
function lzw(minSize: number, data: Uint8Array): number[] {
  const out: number[] = [];
  let cur = 0;
  let bits = 0;
  const put = (code: number, size: number) => {
    cur |= code << bits;
    bits += size;
    while (bits >= 8) { out.push(cur & 255); cur >>= 8; bits -= 8; }
  };
  const clear = 1 << minSize;
  const eoi = clear + 1;
  let size = minSize + 1;
  let next = eoi + 1;
  let dict = new Map<number, number>();
  put(clear, size);
  let prefix = data[0];
  for (let i = 1; i < data.length; i++) {
    const k = data[i];
    const key = prefix * 256 + k;
    const hit = dict.get(key);
    if (hit !== undefined) { prefix = hit; continue; }
    put(prefix, size);
    if (next === 4096) { put(clear, size); dict = new Map(); size = minSize + 1; next = eoi + 1; }
    else { if (next >= 1 << size) size++; dict.set(key, next++); }
    prefix = k;
  }
  put(prefix, size);
  put(eoi, size);
  if (bits > 0) out.push(cur & 255);
  return out;
}

/**
 * Minimal GIF89a writer for palette-indexed frames. Index 0 is transparent;
 * palette colours occupy 1..16. Loops forever.
 */
export function encodeGif(frames: readonly Frame[], palette: readonly Rgb[], size: number, scale: number, fps: number): Uint8Array {
  const W = size * scale;
  const b: number[] = [];
  const w16 = (v: number) => b.push(v & 255, (v >> 8) & 255);
  const str = (t: string) => { for (const ch of t) b.push(ch.charCodeAt(0)); };
  str('GIF89a');
  w16(W); w16(W);
  b.push(0xc4, 0, 0); // global colour table, 32 entries
  for (let i = 0; i < 32; i++) b.push(...(i >= 1 && i <= palette.length ? palette[i - 1] : [0, 0, 0]));
  b.push(0x21, 0xff, 0x0b); str('NETSCAPE2.0'); b.push(3, 1, 0, 0, 0);
  const delay = Math.max(2, Math.round(100 / fps));
  for (const F of frames) {
    b.push(0x21, 0xf9, 4, 0x09); w16(delay); b.push(0, 0); // transparent index 0, restore to background
    b.push(0x2c); w16(0); w16(0); w16(W); w16(W); b.push(0);
    const idx = new Uint8Array(W * W);
    for (let y = 0; y < W; y++) {
      const row = Math.floor(y / scale) * size;
      for (let x = 0; x < W; x++) {
        const v = F[row + Math.floor(x / scale)];
        idx[y * W + x] = v >= 0 ? v + 1 : 0;
      }
    }
    b.push(5);
    const data = lzw(5, idx);
    for (let i = 0; i < data.length; i += 255) {
      const n = Math.min(255, data.length - i);
      b.push(n);
      for (let j = 0; j < n; j++) b.push(data[i + j]);
    }
    b.push(0);
  }
  b.push(0x3b);
  return new Uint8Array(b);
}
