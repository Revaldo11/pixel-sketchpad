/** Composition root: the only place that knows which concrete adapters implement each port. */
import { EditorStore } from './application/EditorStore';
import { AudioEngine } from './infrastructure/audio/AudioEngine';
import { ChiptuneMusic } from './infrastructure/audio/ChiptuneMusic';
import { WebAudioSfx } from './infrastructure/audio/WebAudioSfx';
import { CanvasArtworkExporter } from './infrastructure/export/CanvasArtworkExporter';
import { LocalStorageStorage } from './infrastructure/storage/LocalStorageStorage';
import { fromEmailLink, supabase } from './infrastructure/supabase/client';
import { SupabaseChangelog } from './infrastructure/supabase/SupabaseChangelog';
import { SupabaseGallery } from './infrastructure/supabase/SupabaseGallery';
import type { ChangelogPort, GalleryPort } from './application/ports';

export function createEditor(): EditorStore {
  const engine = new AudioEngine();
  return new EditorStore({
    storage: new LocalStorageStorage(),
    sound: new WebAudioSfx(engine),
    music: new ChiptuneMusic(engine),
    exporter: new CanvasArtworkExporter(),
  });
}

export function createGallery(): GalleryPort | null {
  return supabase && new SupabaseGallery(supabase, location.origin, fromEmailLink);
}

export function createChangelog(): ChangelogPort | null {
  return supabase && new SupabaseChangelog(supabase);
}
