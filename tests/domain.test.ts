import { describe, expect, it } from 'vitest';
import { brushCells, constrainShape, ellipsePoints, floodFill, linePoints, mirrorCells, paint, rectPoints } from '../src/domain/drawing';
import { PRESETS, appendColor, dropColor, hexToRgb, nearestIndex, paletteRgb, presetPalette, recolor } from '../src/domain/palette';
import { EMPTY, blankFrame, colorUsage, createSprite, remapColors, resizeSprite, swapFrames } from '../src/domain/sprite';

const lit = (f: Int8Array) => f.reduce((n, v) => n + (v >= 0 ? 1 : 0), 0);

describe('drawing', () => {
  it('mirrors across axes', () => {
    expect(mirrorCells(1, 2, 8, 'off')).toEqual([[1, 2]]);
    expect(mirrorCells(1, 2, 8, 'x')).toEqual([[1, 2], [6, 2]]);
    expect(mirrorCells(1, 2, 8, 'xy')).toHaveLength(4);
  });
  it('stamps brushes', () => {
    expect(brushCells(5, 5, 1)).toEqual([[5, 5]]);
    expect(brushCells(5, 5, 2)).toHaveLength(4);
    expect(brushCells(5, 5, 3).some(([x, y]) => x === 4 && y === 4)).toBe(true);
  });
  it('draws a line including both ends', () => {
    const pts = linePoints(0, 0, 5, 0);
    expect(pts).toHaveLength(6);
    expect(linePoints(0, 0, 3, 3)).toEqual([[0, 0], [1, 1], [2, 2], [3, 3]]);
  });
  it('draws outline and filled rectangles', () => {
    expect(rectPoints([0, 0], [3, 2], true)).toHaveLength(12);
    expect(rectPoints([0, 0], [3, 2], false)).toHaveLength(10);
  });
  it('draws a circle with a hollow centre', () => {
    const filled = ellipsePoints([0, 0], [8, 8], true).length;
    const outline = ellipsePoints([0, 0], [8, 8], false).length;
    expect(outline).toBeLessThan(filled);
    expect(outline).toBeGreaterThan(8);
  });
  it('constrains with shift', () => {
    expect(constrainShape('line', [2, 2], [9, 3], 16)).toEqual([9, 2]);
    expect(constrainShape('line', [2, 2], [6, 5], 16)).toEqual([6, 6]);
    expect(constrainShape('rect', [2, 2], [9, 4], 16)).toEqual([9, 9]);
  });
  it('paints with brush + mirror and respects bounds', () => {
    const f = blankFrame(8);
    paint(f, [[1, 1]], 3, { size: 8, mirror: 'x', brush: 1 });
    expect(lit(f)).toBe(2);
    const g = blankFrame(8);
    paint(g, [[0, 0]], 3, { size: 8, mirror: 'off', brush: 3 }); // clipped at the corner
    expect(lit(g)).toBe(4);
    const h = blankFrame(8);
    paint(h, [[4, 4]], 3, { size: 8, mirror: 'off', brush: 3 }, false); // thick:false ignores brush
    expect(lit(h)).toBe(1);
  });
  it('flood fills a region only', () => {
    const f = blankFrame(4);
    for (let y = 0; y < 4; y++) f[y * 4 + 2] = 1; // wall
    expect(floodFill(f, 4, 0, 0, 5)).toBe(true);
    expect(f[0]).toBe(5);
    expect(f[3]).toBe(EMPTY);
    expect(floodFill(f, 4, 0, 0, 5)).toBe(false);
  });
});

describe('palette', () => {
  it('finds the nearest colour', () => {
    const rgb = ['#000000', '#ff0000', '#ffffff'].map(hexToRgb);
    expect(nearestIndex(hexToRgb('#fe1010'), rgb)).toBe(1);
    expect(nearestIndex(hexToRgb('#fe1010'), rgb, 1)).not.toBe(1);
  });
  it('ships presets within limits', () => {
    for (const p of PRESETS) expect(p.colors.length).toBeGreaterThanOrEqual(2);
    expect(presetPalette('nope')).toBeUndefined();
  });
  it('edits become custom palettes', () => {
    const p = presetPalette('handheld')!;
    expect(recolor(p, 0, '#123456').key).toBe('custom');
    expect(appendColor(p, 0).colors).toHaveLength(5);
    expect(dropColor(p, 0).colors).toHaveLength(3);
    expect(paletteRgb(p)).toHaveLength(4);
  });
});

describe('sprite', () => {
  it('resizes keeping art centred', () => {
    const f = blankFrame(4);
    f[1 * 4 + 1] = 7;
    const big = resizeSprite(createSprite(4, [f]), 8);
    expect(big.frames[0][3 * 8 + 3]).toBe(7);
    expect(resizeSprite(big, 4).frames[0][1 * 4 + 1]).toBe(7);
  });
  it('remaps colours without touching empties', () => {
    const f = blankFrame(2);
    f[0] = 2;
    const s = remapColors(createSprite(2, [f]), () => 0);
    expect([...s.frames[0]]).toEqual([0, -1, -1, -1]);
    expect(colorUsage(s, 0)).toBe(1);
  });
  it('swaps frames', () => {
    const a = blankFrame(2), b = blankFrame(2);
    b[0] = 1;
    expect(swapFrames(createSprite(2, [a, b]), 0, 1).frames[0]).toBe(b);
  });
});
