import type { SupabaseClient } from '@supabase/supabase-js';
import { describe, expect, it } from 'vitest';
import type { ChangelogRelease } from '../src/application/ports';
import { changelogView, groupEntries, releaseDate } from '../src/application/use-cases/changelog';
import { SupabaseChangelog } from '../src/infrastructure/supabase/SupabaseChangelog';

const e = (category: 'Added' | 'Fixed', text: string) => ({ category, text, ref: null });
const releases: ChangelogRelease[] = [
  { version: 'Unreleased', kind: 'NEXT', summary: 'u', releasedAt: null, entries: [e('Added', 'a')] },
  { version: 'v1.1.0', kind: 'MINOR', summary: 'n', releasedAt: '2026-12-19', entries: [e('Fixed', 'b'), e('Added', 'c'), e('Fixed', 'd')] },
  { version: 'v1.0.0', kind: 'MAJOR', summary: 'o', releasedAt: '2026-12-01', entries: [] },
];

describe('changelog', () => {
  it('formats dates the way the design shows them', () => {
    expect(releaseDate('2026-12-19')).toBe('19 DES 2026');
    expect(releaseDate('2026-12-01')).toBe('1 DES 2026');
    expect(releaseDate(null)).toBe('SEDANG DIKERJAKAN');
  });
  it('groups by first appearance and keeps entry order', () => {
    const g = groupEntries(releases[1].entries);
    expect(g.map((x) => x.category)).toEqual(['Fixed', 'Added']);
    expect(g[0].items.map((x) => x.text)).toEqual(['b', 'd']);
  });
  it('derives latest and totals, and keeps every release without a filter', () => {
    const v = changelogView(releases, null);
    expect([v.latest, v.total, v.all, v.releases.length]).toEqual(['v1.1.0', 2, 3, 3]);
  });
  it('hides releases with nothing in the filtered category', () => {
    const v = changelogView(releases, 'Fixed');
    expect(v.releases.map((r) => r.version)).toEqual(['v1.1.0']);
    expect([v.latest, v.total, v.all]).toEqual(['v1.1.0', 2, 3]);
  });
  it('copes with no releases', () => {
    expect(changelogView([], null)).toEqual({ latest: '', total: 0, all: 0, releases: [] });
  });
});

const client = (result: { data: unknown; error: { message: string } | null }) => {
  const q = { select: () => q, order: () => q, then: (ok: (v: unknown) => unknown) => Promise.resolve(result).then(ok) };
  return { from: () => q } as unknown as SupabaseClient;
};

describe('SupabaseChangelog', () => {
  it('maps rows to the model', async () => {
    const row = { version: 'v1.1.0', kind: 'MINOR', summary: 's', released_at: '2026-12-19',
      changelog_entries: [{ category: 'Added', text: 't', ref: '#12' }] };
    expect(await new SupabaseChangelog(client({ data: [row], error: null })).list()).toEqual([
      { version: 'v1.1.0', kind: 'MINOR', summary: 's', releasedAt: '2026-12-19', entries: [{ category: 'Added', text: 't', ref: '#12' }] },
    ]);
  });
  it('rejects when the query fails', async () => {
    await expect(new SupabaseChangelog(client({ data: null, error: { message: 'boom' } })).list()).rejects.toThrow('boom');
  });
});
