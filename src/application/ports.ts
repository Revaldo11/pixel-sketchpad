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

export interface ArtworkSummary {
  readonly id: string;
  readonly name: string;
  readonly updatedAt: string;
}
/** Cloud gallery of the signed-in user. Every call rejects on failure. */
export interface GalleryPort {
  /** True when this page load came from the sign-in link in the email. */
  readonly fromEmailLink: boolean;
  onUser(listener: (email: string | null) => void): () => void;
  signIn(email: string): Promise<void>;
  signInWithPassword(email: string, password: string): Promise<void>;
  /** False when the person must first open the confirmation email. */
  signUp(email: string, password: string): Promise<boolean>;
  signOut(): Promise<void>;
  /** Newest first. */
  list(): Promise<ArtworkSummary[]>;
  create(name: string, doc: Document, settings: Settings): Promise<string>;
  update(id: string, doc: Document, settings: Settings): Promise<void>;
  load(id: string): Promise<StoredProject>;
  remove(id: string): Promise<void>;
}

export type ChangeCategory = 'Added' | 'Changed' | 'Fixed' | 'Performance' | 'Security';
export interface ChangelogEntry {
  readonly category: ChangeCategory;
  readonly text: string;
  readonly ref: string | null;
}
export interface ChangelogRelease {
  readonly version: string;
  readonly kind: 'MAJOR' | 'MINOR' | 'PATCH' | 'NEXT';
  readonly summary: string;
  /** 'YYYY-MM-DD'; null while unreleased. */
  readonly releasedAt: string | null;
  /** Already ordered by position. */
  readonly entries: readonly ChangelogEntry[];
}
export interface ChangelogPort {
  /** Unreleased first, then newest first. */
  list(): Promise<ChangelogRelease[]>;
}
