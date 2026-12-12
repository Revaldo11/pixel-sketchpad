import type { ArtworkExporter, MusicPort, SfxName, SoundPort, StoragePort, StoredProject } from '../src/application/ports';
import type { Document } from '../src/application/document';
import type { Prefs, Settings } from '../src/application/state';

export class FakeSound implements SoundPort {
  played: SfxName[] = [];
  muted = false;
  play(name: SfxName) { if (!this.muted) this.played.push(name); }
  setMuted(m: boolean) { this.muted = m; }
}
export class FakeMusic implements MusicPort {
  playing = false;
  start() { this.playing = true; return true; }
  stop() { this.playing = false; }
}
export class MemoryStorage implements StoragePort {
  project: { doc: Document; settings: Settings } | null = null;
  prefs: Prefs = { sfx: true, music: false };
  saves = 0;
  loadProject(): StoredProject | null { return this.project; }
  saveProject(doc: Document, settings: Settings) { this.project = { doc, settings }; this.saves++; }
  loadPrefs() { return this.prefs; }
  savePrefs(p: Prefs) { this.prefs = p; }
}
export class FakeExporter implements ArtworkExporter {
  calls: string[] = [];
  async png() { this.calls.push('png'); return new Blob(['p']); }
  async sheet() { this.calls.push('sheet'); return new Blob(['s']); }
  gif() { this.calls.push('gif'); return new Blob(['g']); }
}
import { EditorStore } from '../src/application/EditorStore';
export function makeStore() {
  const f = { sound: new FakeSound(), music: new FakeMusic(), storage: new MemoryStorage(), exporter: new FakeExporter() };
  const store = new EditorStore(f);
  return { store, ...f };
}
