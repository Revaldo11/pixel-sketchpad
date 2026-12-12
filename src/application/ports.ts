/** Ports: what the application needs from the outside world. Infrastructure implements them. */
import type { Document } from './document';
import type { Prefs, Settings } from './state';

export type SfxName =
  | 'tool' | 'color' | 'undo' | 'redo' | 'grid' | 'clear' | 'fill' | 'pick' | 'draw' | 'erase'
  | 'export' | 'size' | 'nope' | 'click' | 'shape' | 'zoom' | 'palette' | 'brush' | 'frame';

export interface SoundPort {
  play(name: SfxName, arg?: number): void;
  setMuted(muted: boolean): void;
}

export interface MusicPort {
  /** Starts the loop; false if audio isn't available yet. */
  start(): boolean;
  stop(): void;
  readonly playing: boolean;
}

export interface StoredProject {
  readonly doc: Document;
  readonly settings: Partial<Settings>;
}
export interface StoragePort {
  loadProject(): StoredProject | null;
  saveProject(doc: Document, settings: Settings): void;
  loadPrefs(): Prefs;
  savePrefs(prefs: Prefs): void;
}

export interface ArtworkExporter {
  png(doc: Document, scale: number): Promise<Blob>;
  sheet(doc: Document, scale: number): Promise<Blob>;
  gif(doc: Document, fps: number, scale: number): Blob;
}
