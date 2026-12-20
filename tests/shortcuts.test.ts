import { describe, expect, it } from 'vitest';
import { authReady } from '../src/presentation/components/AuthDialog';
import { CELLS } from '../src/presentation/components/Splash';
import { nextStep } from '../src/presentation/components/Tour';
import { GROUPS, SHORTCUTS, TOUR_FLAG, ariaKeys, byId, filterShortcuts, markSeen, seen } from '../src/presentation/shortcuts';

describe('shortcut data', () => {
  it('has unique ids, 8 tools each once with a hint, 6 non-empty groups', () => {
    expect(new Set(SHORTCUTS.map((s) => s.id)).size).toBe(SHORTCUTS.length);
    const tools = SHORTCUTS.filter((s) => s.tool);
    expect(tools).toHaveLength(8);
    expect(new Set(tools.map((s) => s.tool)).size).toBe(8);
    for (const t of tools) expect(t.hint).toBeTruthy();
    expect(GROUPS).toHaveLength(6);
    for (const g of GROUPS) expect(SHORTCUTS.some((s) => s.group === g)).toBe(true);
  });
  it('maps keys to W3C aria-keyshortcuts names', () => {
    expect(ariaKeys(byId('redo'), false)).toBe('Control+Shift+Z');
    expect(ariaKeys(byId('undo'), true)).toBe('Meta+Z');
  });
});

describe('filterShortcuts', () => {
  it('"zoom" finds the View group only', () => expect(filterShortcuts('zoom').map(([g]) => g)).toEqual(['View']));
  it('matches keys, ignoring case', () => expect(filterShortcuts('Z').flatMap(([, l]) => l.map((s) => s.id))).toContain('undo'));
  it('is case-insensitive on labels', () => expect(filterShortcuts('PENCIL')[0][1][0].id).toBe('pencil'));
  it('returns nothing for an unknown query', () => expect(filterShortcuts('qwertyuiop')).toEqual([]));
});

it('splash draws every logo pixel once', () => {
  expect(new Set(CELLS.map((c) => `${c.x},${c.y}`)).size).toBe(CELLS.length);
  expect(CELLS.filter((c) => c.face)).toHaveLength(36);
  expect(CELLS).toHaveLength(56);
});

describe('tour', () => {
  it('steps forward and ends after the last', () => {
    expect(nextStep(0, 4)).toBe(1);
    expect(nextStep(3, 4)).toBeNull();
  });
  it('shows until marked seen', () => {
    const m = new Map<string, string>();
    const s = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
    expect(seen(TOUR_FLAG, s)).toBe(false);
    markSeen(TOUR_FLAG, s);
    expect(seen(TOUR_FLAG, s)).toBe(true);
  });
});

it('auth form needs a valid email, and 8 matching characters to sign up', () => {
  expect(authReady('login', ' a@b.co ', 'x', '')).toBe(true);
  expect(authReady('login', 'a@b', 'x', '')).toBe(false);
  expect(authReady('login', 'a@b.co', '', '')).toBe(false);
  expect(authReady('signup', 'a@b.co', '12345678', '12345678')).toBe(true);
  expect(authReady('signup', 'a@b.co', '1234567', '1234567')).toBe(false);
  expect(authReady('signup', 'a@b.co', '12345678', '12345679')).toBe(false);
});
