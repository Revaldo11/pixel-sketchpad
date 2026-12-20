import { describe, expect, it } from 'vitest';
import { History } from '../src/application/history';
import { currentFrame } from '../src/application/document';
import { defaultScale, exportFilename } from '../src/application/use-cases/export';
import { makeStore } from './fakes';
import { blankFrame, createSprite } from '../src/domain/sprite';

const lit = (f: Int8Array) => f.reduce((n, v) => n + (v >= 0 ? 1 : 0), 0);

describe('History', () => {
  it('undoes, redoes and drops redo after a new change', () => {
    const h = new History<number>(3);
    h.push(1); h.push(2);
    expect(h.undo(3)).toBe(2);
    expect(h.canRedo).toBe(true);
    expect(h.redo(2)).toBe(3);
    h.undo(3); h.push(9);
    expect(h.canRedo).toBe(false);
  });
  it('respects its limit', () => {
    const h = new History<number>(2);
    h.push(1); h.push(2); h.push(3);
    expect(h.undo(4)).toBe(3);
    expect(h.undo(3)).toBe(2);
    expect(h.undo(2)).toBeUndefined();
  });
});

describe('EditorStore', () => {
  it('starts with a sample sprite and no undo', () => {
    const { store } = makeStore();
    expect(store.getState().isSample).toBe(true);
    expect(store.getState().canUndo).toBe(false);
    expect(lit(currentFrame(store.getState().doc))).toBeGreaterThan(0);
  });

  it('draws a stroke as one undo step', () => {
    const { store } = makeStore();
    store.clearCurrentFrame();
    store.beginStroke([2, 2], { erase: false, shift: false });
    store.updateStroke([6, 2], false);
    store.endStroke();
    expect(lit(currentFrame(store.getState().doc))).toBe(5);
    store.undo();
    expect(lit(currentFrame(store.getState().doc))).toBe(0);
    store.undo();
    expect(lit(currentFrame(store.getState().doc))).toBeGreaterThan(0);
    store.redo();
    expect(lit(currentFrame(store.getState().doc))).toBe(0);
  });

  it('does not record a stroke that changes nothing', () => {
    const { store } = makeStore();
    store.clearCurrentFrame();
    store.setTool('eraser');
    store.beginStroke([1, 1], { erase: false, shift: false });
    store.endStroke();
    store.undo(); // undoes the clear, not a phantom stroke
    expect(lit(currentFrame(store.getState().doc))).toBeGreaterThan(0);
  });

  it('draws shapes live and commits on release; shift snaps', () => {
    const { store } = makeStore();
    store.clearCurrentFrame();
    store.setTool('rect');
    store.beginStroke([2, 2], { erase: false, shift: false });
    store.updateStroke([6, 4], false);
    expect(store.getState().hint).toBe('5 × 3');
    store.updateStroke([6, 4], true); // square
    expect(store.getState().hint).toBe('5 × 5');
    store.endStroke();
    expect(lit(currentFrame(store.getState().doc))).toBe(16);
    expect(store.getState().hint).toBeNull();
  });

  it('secondary button erases shapes too', () => {
    const { store } = makeStore();
    store.fillAt([0, 0]); // flood the frame
    store.setTool('rect');
    store.beginStroke([2, 2], { erase: true, shift: false });
    store.updateStroke([5, 5], false);
    store.endStroke();
    const f = currentFrame(store.getState().doc);
    expect(lit(f)).toBe(256 - 12); // a 4×4 outline = 12 cells erased
  });

  it('cancelling a stroke restores the picture', () => {
    const { store } = makeStore();
    const before = store.getState().doc;
    store.beginStroke([0, 0], { erase: false, shift: false });
    store.cancelStroke();
    expect(store.getState().doc).toBe(before);
  });

  it('fills and reports no-ops', () => {
    const { store, sound } = makeStore();
    store.clearCurrentFrame();
    expect(store.fillAt([0, 0])).not.toBeNull();
    expect(lit(currentFrame(store.getState().doc))).toBe(256);
    expect(store.fillAt([0, 0])).toBeNull();
    expect(sound.played).toContain('nope');
  });

  it('manages frames with undo', () => {
    const { store } = makeStore();
    store.addFrame(true);
    store.addFrame(false);
    expect(store.getState().doc.sprite.frames).toHaveLength(3);
    expect(store.getState().doc.frameIndex).toBe(2);
    store.deleteFrame();
    expect(store.getState().doc.sprite.frames).toHaveLength(2);
    store.undo();
    expect(store.getState().doc.sprite.frames).toHaveLength(3);
    store.setPlaying(true);
    expect(store.getState().playing).toBe(true);
    store.beginStroke([0, 0], { erase: false, shift: false }); // drawing stops playback
    expect(store.getState().playing).toBe(false);
  });

  it('stops a guest at 3 frames until they sign in', () => {
    const { store } = makeStore();
    store.setGuest(true);
    for (let i = 0; i < 3; i++) store.addFrame(false);
    store.addFrame(true);
    expect(store.getState().doc.sprite.frames).toHaveLength(5);
    expect(store.getState().notice?.text).toMatch(/Sign in/);
    store.setGuest(false);
    store.addFrame(false);
    expect(store.getState().doc.sprite.frames).toHaveLength(6);
  });

  it('will not animate a single frame', () => {
    const { store } = makeStore();
    store.setPlaying(true);
    expect(store.getState().playing).toBe(false);
    expect(store.getState().notice?.text).toMatch(/second frame/);
  });

  it('switches presets, remapping pixels, and undoes it', () => {
    const { store } = makeStore();
    const before = store.getState().doc;
    store.applyPreset('handheld');
    const after = store.getState().doc;
    expect(after.palette.colors).toHaveLength(4);
    expect(Math.max(...currentFrame(after))).toBeLessThan(4);
    store.undo();
    expect(store.getState().doc).toBe(before);
  });

  it('edits a colour live, committing one undo step; cancel reverts', () => {
    const { store } = makeStore();
    store.beginColorEdit();
    store.previewColor('#123456');
    store.previewColor('#654321');
    expect(store.getState().doc.palette.colors[9].hex).toBe('#654321');
    store.cancelColorEdit();
    expect(store.getState().doc.palette.colors[9].hex).toBe('#d8463a');
    expect(store.getState().canUndo).toBe(false);
    store.beginColorEdit();
    store.previewColor('#654321');
    store.commitColorEdit();
    expect(store.getState().canUndo).toBe(true);
    expect(store.getState().doc.palette.key).toBe('custom');
    store.undo();
    expect(store.getState().doc.palette.colors[9].hex).toBe('#d8463a');
  });

  it('adds and removes colours within limits', () => {
    const { store } = makeStore();
    store.addColor(); // already 16
    expect(store.getState().doc.palette.colors).toHaveLength(16);
    store.removeColor();
    expect(store.getState().doc.palette.colors).toHaveLength(15);
    const n = store.getState().doc.palette.colors.length;
    for (const v of currentFrame(store.getState().doc)) expect(v).toBeLessThan(n);
  });

  it('resizes the canvas for all frames', () => {
    const { store } = makeStore();
    store.addFrame(true);
    store.resize(32);
    expect(store.getState().doc.sprite.size).toBe(32);
    expect(store.getState().doc.sprite.frames.every((f) => f.length === 1024)).toBe(true);
  });

  it('persists after changes and restores on next start', () => {
    const { store, storage } = makeStore();
    store.setBrush(3);
    store.clearCurrentFrame();
    expect(storage.saves).toBeGreaterThan(0);
    expect(storage.project!.settings.brush).toBe(3);
  });

  it('toggles audio preferences through ports', () => {
    const { store, sound, music, storage } = makeStore();
    store.toggleSfx();
    expect(sound.muted).toBe(true);
    expect(storage.prefs.sfx).toBe(false);
    store.toggleMusic();
    expect(music.playing).toBe(true);
    store.toggleMusic();
    expect(music.playing).toBe(false);
  });

  it('exports to a preview', async () => {
    const { store, exporter } = makeStore();
    store.addFrame(true);
    expect((await store.exportArtwork('gif', 4)).status).toBe('preview');
    expect(exporter.calls).toEqual(['gif']);
  });

  it('refuses to export an empty drawing', async () => {
    const { store } = makeStore();
    store.clearCurrentFrame();
    expect((await store.exportArtwork('png', 4)).status).toBe('empty');
  });

  it('notifies subscribers', () => {
    const { store } = makeStore();
    let n = 0;
    const off = store.subscribe(() => n++);
    store.toggleGrid();
    off();
    store.toggleGrid();
    expect(n).toBe(1);
  });
});

describe('export helpers', () => {
  it('picks a ~512px default scale', () => {
    expect(defaultScale(16)).toBe(32);
    expect(defaultScale(64)).toBe(8);
  });
  it('names files', () => {
    const { store } = makeStore();
    expect(exportFilename('png', store.getState().doc)).toBe('pixel-art-16x16.png');
  });
});

describe('openProject', () => {
  it('replaces the document, persists, clamps the color, and can be undone', () => {
    const { store, storage } = makeStore();
    const before = store.getState().doc;
    const doc = { ...before, sprite: createSprite(16, [blankFrame(16)]) };
    store.openProject({ doc, settings: { color: 99, fps: 12 } });
    expect(store.getState().doc).toBe(doc);
    expect(storage.project?.doc).toBe(doc);
    expect(store.getState().settings.color).toBe(doc.palette.colors.length - 1);
    expect(store.getState().settings.fps).toBe(12);
    store.undo();
    expect(store.getState().doc).toBe(before);
  });
});
