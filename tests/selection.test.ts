import { describe, expect, it } from 'vitest';
import { currentFrame } from '../src/application/document';
import { makeStore } from './fakes';

describe('selection', () => {
  const setup = () => {
    const { store } = makeStore();
    store.clearCurrentFrame();
    const at = (x: number, y: number) => currentFrame(store.getState().doc)[y * 16 + x];
    const drag = (a: [number, number], b: [number, number]) => {
      store.beginStroke(a, { erase: false, shift: false });
      store.updateStroke(b, false);
      store.endStroke();
    };
    drag([0, 0], [0, 0]);
    drag([2, 0], [2, 0]);
    store.setTool('select');
    drag([0, 0], [1, 1]);
    return { store, at, drag };
  };

  it('moves without taking along what it passes over, and undoes one move per step', () => {
    const { store, at } = setup();
    store.moveSelection(2, 0);
    store.moveSelection(2, 0);
    expect([at(0, 0), at(2, 0), at(4, 0)]).toEqual([-1, 9, 9]);
    store.undo();
    expect([at(2, 0), at(4, 0)]).toEqual([9, -1]);
  });

  it('cuts, pastes onto another frame and stays on the grid', () => {
    const { store, at } = setup();
    store.cutSelection();
    expect(at(0, 0)).toBe(-1);
    store.addFrame(false);
    store.paste();
    expect(at(0, 0)).toBe(9);
    store.moveSelection(-5, 99);
    expect(at(0, 14)).toBe(9);
  });

  it('drops the selection when clicking outside or changing tool', () => {
    const { store, drag } = setup();
    drag([9, 9], [9, 9]);
    expect(store.getState().selection).toBeNull();
    drag([0, 0], [1, 1]);
    store.setTool('pencil');
    expect(store.getState().selection).toBeNull();
  });
});
