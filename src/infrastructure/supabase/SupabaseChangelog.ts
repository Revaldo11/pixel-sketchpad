import type { SupabaseClient } from '@supabase/supabase-js';
import type { ChangelogPort, ChangelogRelease } from '../../application/ports';
import { unwrap } from './unwrap';

export class SupabaseChangelog implements ChangelogPort {
  constructor(private readonly client: SupabaseClient) {}

  async list(): Promise<ChangelogRelease[]> {
    const rows = unwrap(await this.client.from('changelog_releases')
      .select('version, kind, summary, released_at, changelog_entries(category, text, ref)')
      .order('released_at', { ascending: false, nullsFirst: true })
      .order('created_at', { ascending: false })
      .order('position', { referencedTable: 'changelog_entries', ascending: true }));
    return (rows ?? []).map((r) => ({
      version: r.version, kind: r.kind, summary: r.summary, releasedAt: r.released_at, entries: r.changelog_entries,
    }));
  }
}
