import type { ChangeCategory, ChangelogEntry, ChangelogRelease } from '../ports';

// UTC on both ends: a date-only string parses as UTC midnight and would slip a day west of Greenwich.
const dateFormat = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

export function releaseDate(releasedAt: string | null): string {
  return releasedAt === null ? 'SEDANG DIKERJAKAN' : dateFormat.format(new Date(releasedAt)).toUpperCase();
}

/** Categories in order of first appearance. */
export function groupEntries(entries: readonly ChangelogEntry[]): { category: ChangeCategory; items: ChangelogEntry[] }[] {
  const groups = new Map<ChangeCategory, ChangelogEntry[]>();
  for (const entry of entries) {
    const items = groups.get(entry.category);
    if (items) items.push(entry);
    else groups.set(entry.category, [entry]);
  }
  return [...groups].map(([category, items]) => ({ category, items }));
}

/** Expects releases in ChangelogPort order. */
export function changelogView(releases: readonly ChangelogRelease[], filter: ChangeCategory | null): {
  latest: string;
  total: number;
  all: number;
  releases: (ChangelogRelease & { groups: ReturnType<typeof groupEntries> })[];
} {
  const dated = releases.filter((r) => r.releasedAt !== null);
  return {
    latest: dated[0]?.version ?? '',
    total: dated.length,
    all: releases.length,
    releases: releases
      .map((r) => ({ ...r, groups: groupEntries(filter ? r.entries.filter((x) => x.category === filter) : r.entries) }))
      .filter((r) => !filter || r.groups.length > 0),
  };
}
