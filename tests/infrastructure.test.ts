import { describe, expect, it } from 'vitest';
import { createSampleDocument, defaultSettings } from '../src/application/state';
import { encodeGif } from '../src/infrastructure/export/GifEncoder';
import { LocalStorageStorage } from '../src/infrastructure/storage/LocalStorageStorage';
import { hexToRgb, presetPalette } from '../src/domain/palette';
import { blankFrame } from '../src/domain/sprite';
import { SupabaseGallery } from '../src/infrastructure/supabase/SupabaseGallery';
import type { SupabaseClient } from '@supabase/supabase-js';
import { parseProject, serializeProject } from '../src/infrastructure/storage/projectJson';

class MemStorage implements Storage {
  private m = new Map<string, string>();
  get length() { return this.m.size; }
  clear() { this.m.clear(); }
  getItem(k: string) { return this.m.get(k) ?? null; }
  key(i: number) { return [...this.m.keys()][i] ?? null; }
  removeItem(k: string) { this.m.delete(k); }
  setItem(k: string, v: string) { this.m.set(k, v); }
}

describe('LocalStorageStorage', () => {
  it('round-trips a project', () => {
    const s = new LocalStorageStorage(new MemStorage());
    const doc = createSampleDocument();
    s.saveProject(doc, { ...defaultSettings, brush: 3, mirror: 'xy', fps: 12, onion: true });
    const back = s.loadProject()!;
    expect(back.doc.sprite.size).toBe(16);
    expect([...back.doc.sprite.frames[0]]).toEqual([...doc.sprite.frames[0]]);
    expect(back.doc.palette.key).toBe('sketch');
    expect(back.settings).toMatchObject({ brush: 3, mirror: 'xy', fps: 12, onion: true });
  });

  it('opens data saved by the earlier vanilla-JS version', () => {
    const mem = new MemStorage();
    const legacy = {
      pal: [['#000000', 'Black'], ['#ffffff', 'White']], palKey: 'custom', N: 8,
      frames: [Array(64).fill(1), Array(64).fill(-1)], cur: 1, fps: 6, onion: true, color: 1,
      showGrid: false, mirror: 'x', shapeFill: true, brush: 2,
    };
    mem.setItem('pixel-sketchpad-v1', JSON.stringify(legacy));
    const p = new LocalStorageStorage(mem).loadProject()!;
    expect(p.doc.sprite.frames).toHaveLength(2);
    expect(p.doc.frameIndex).toBe(1);
    expect(p.doc.palette).toMatchObject({ key: 'custom' });
    expect(p.doc.palette.colors[1].name).toBe('White');
    expect(p.settings).toMatchObject({ fps: 6, showGrid: false, mirror: 'x', shapeFilled: true, brush: 2 });
  });

  it('opens the very first format (single px array, no palette)', () => {
    const mem = new MemStorage();
    mem.setItem('pixel-sketchpad-v1', JSON.stringify({ N: 4, px: Array(16).fill(3) }));
    const p = new LocalStorageStorage(mem).loadProject()!;
    expect(p.doc.palette.key).toBe('sketch');
    expect(p.doc.sprite.frames).toHaveLength(1);
  });

  it('ignores corrupt data', () => {
    const mem = new MemStorage();
    mem.setItem('pixel-sketchpad-v1', '{nope');
    expect(new LocalStorageStorage(mem).loadProject()).toBeNull();
    mem.setItem('pixel-sketchpad-v1', JSON.stringify({ N: 4, frames: [[1, 2]] }));
    expect(new LocalStorageStorage(mem).loadProject()).toBeNull();
  });

  it('keeps audio preferences, using the earlier keys', () => {
    const mem = new MemStorage();
    const s = new LocalStorageStorage(mem);
    expect(s.loadPrefs()).toEqual({ sfx: true, music: false });
    s.savePrefs({ sfx: false, music: true });
    expect(mem.getItem('pixel-sketchpad-mute')).toBe('1');
    expect(mem.getItem('pixel-sketchpad-music')).toBe('1');
    expect(s.loadPrefs()).toEqual({ sfx: false, music: true });
  });
});

describe('GIF encoder', () => {
  it('writes a well-formed GIF89a', () => {
    const f = blankFrame(4);
    f[0] = 2;
    const rgb = presetPalette('sketch')!.colors.map((c) => hexToRgb(c.hex));
    const bytes = encodeGif([f, f], rgb, 4, 8, 8);
    expect(String.fromCharCode(...bytes.slice(0, 6))).toBe('GIF89a');
    expect(bytes[6] | (bytes[7] << 8)).toBe(32); // width = 4 × 8
    expect(bytes[bytes.length - 1]).toBe(0x3b);
    expect(bytes.length).toBeGreaterThan(100);
  });
});

describe('project format', () => {
  it('round trips frames and palette', () => {
    const doc = createSampleDocument();
    const out = parseProject(JSON.parse(JSON.stringify(serializeProject(doc, defaultSettings))))!;
    expect(Array.from(out.doc.sprite.frames[0])).toEqual(Array.from(doc.sprite.frames[0]));
    expect(out.doc.palette.colors).toEqual(doc.palette.colors);
  });
  it('rejects malformed values', () => {
    for (const bad of [null, {}, 'x', { N: 16, frames: [[0]] }]) expect(parseProject(bad)).toBeNull();
  });
});

/** Every query-builder method returns the builder; awaiting it yields `result`. */
function gallery(result: { data?: unknown; error?: { message: string } | null }) {
  const q: any = new Proxy({}, { get: (_, k) => k === 'then' ? (ok: (v: unknown) => void) => ok({ error: null, ...result }) : () => q });
  return new SupabaseGallery({ from: () => q } as unknown as SupabaseClient, 'http://localhost');
}

describe('SupabaseGallery', () => {
  const doc = createSampleDocument();
  it('rejects when Supabase returns an error', async () => {
    await expect(gallery({ error: { message: 'boom' } }).list()).rejects.toThrow('boom');
  });
  it('rejects update and remove that match no row', async () => {
    await expect(gallery({ data: [] }).update('x', doc, defaultSettings)).rejects.toThrow();
    await expect(gallery({ data: [] }).remove('x')).rejects.toThrow();
  });
  it('rejects malformed artwork data', async () => {
    await expect(gallery({ data: { data: { N: 16 } } }).load('x')).rejects.toThrow();
  });
  it('reports whether a sign-up still needs the confirmation email', async () => {
    const signUp = (session: unknown, error: unknown = null) => new SupabaseGallery(
      { auth: { signUp: async () => ({ data: { user: {}, session }, error }) } } as unknown as SupabaseClient, 'http://localhost').signUp('a@b.co', '12345678');
    expect(await signUp({})).toBe(true);
    expect(await signUp(null)).toBe(false);
    await expect(signUp(null, { message: 'weak' })).rejects.toThrow('weak');
  });
});
