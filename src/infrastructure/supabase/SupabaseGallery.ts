import type { SupabaseClient } from '@supabase/supabase-js';
import type { Document } from '../../application/document';
import type { ArtworkSummary, GalleryPort, StoredProject } from '../../application/ports';
import type { Settings } from '../../application/state';
import { parseProject, serializeProject } from '../storage/projectJson';
import { unwrap } from './unwrap';

/** RLS hides other people's and deleted rows, so "no error, no row" still means nothing happened. */
function touched(rows: unknown[] | null): void {
  if (!rows?.length) throw new Error('That artwork no longer exists.');
}

export class SupabaseGallery implements GalleryPort {
  constructor(private readonly client: SupabaseClient, private readonly redirectTo: string, readonly fromEmailLink = false) {}

  private get table() { return this.client.from('artworks'); }

  onUser(listener: (email: string | null) => void): () => void {
    const { data } = this.client.auth.onAuthStateChange((_, session) => listener(session?.user.email ?? null));
    return () => data.subscription.unsubscribe();
  }
  async signIn(email: string): Promise<void> {
    unwrap(await this.client.auth.signInWithOtp({ email, options: { emailRedirectTo: this.redirectTo } }));
  }
  async signInWithPassword(email: string, password: string): Promise<void> {
    const { error } = await this.client.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
  }
  async signUp(email: string, password: string): Promise<boolean> {
    const { session } = unwrap(await this.client.auth.signUp({ email, password, options: { emailRedirectTo: this.redirectTo } }));
    return session !== null;
  }
  async signOut(): Promise<void> {
    const { error } = await this.client.auth.signOut();
    if (error) throw new Error(error.message);
  }
  async list(): Promise<ArtworkSummary[]> {
    const rows = unwrap(await this.table.select('id,name,updated_at').order('updated_at', { ascending: false }));
    return (rows ?? []).map((r) => ({ id: r.id, name: r.name, updatedAt: r.updated_at }));
  }
  async create(name: string, doc: Document, settings: Settings): Promise<string> {
    const row = unwrap(await this.table.insert({ name, data: serializeProject(doc, settings) }).select('id').single());
    return row!.id;
  }
  async update(id: string, doc: Document, settings: Settings): Promise<void> {
    touched(unwrap(await this.table.update({ data: serializeProject(doc, settings) }).eq('id', id).select('id')));
  }
  async load(id: string): Promise<StoredProject> {
    const row = unwrap(await this.table.select('data').eq('id', id).single());
    const project = parseProject(row?.data);
    if (!project) throw new Error('That artwork is damaged and cannot be opened.');
    return project;
  }
  async remove(id: string): Promise<void> {
    touched(unwrap(await this.table.delete().eq('id', id).select('id')));
  }
}
