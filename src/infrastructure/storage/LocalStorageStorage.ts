import type { Document } from '../../application/document';
import type { StoragePort, StoredProject } from '../../application/ports';
import type { Prefs, Settings } from '../../application/state';
import { parseProject, serializeProject } from './projectJson';

/**
 * Persists the project in localStorage using the same JSON shape as the earlier
 * (vanilla JS) version, so drawings made before the rewrite still open.
 */
const PROJECT_KEY = 'pixel-sketchpad-v1';
const MUTE_KEY = 'pixel-sketchpad-mute';
const MUSIC_KEY = 'pixel-sketchpad-music';

export class LocalStorageStorage implements StoragePort {
  constructor(private readonly store: Storage = localStorage) {}

  loadProject(): StoredProject | null {
    try {
      const raw = this.store.getItem(PROJECT_KEY);
      if (!raw) return null;
      return parseProject(JSON.parse(raw));
    } catch {
      return null;
    }
  }

  saveProject(doc: Document, st: Settings): void {
    try { this.store.setItem(PROJECT_KEY, JSON.stringify(serializeProject(doc, st))); } catch { /* storage may be unavailable */ }
  }

  loadPrefs(): Prefs {
    try {
      return { sfx: this.store.getItem(MUTE_KEY) !== '1', music: this.store.getItem(MUSIC_KEY) === '1' };
    } catch {
      return { sfx: true, music: false };
    }
  }

  savePrefs(p: Prefs): void {
    try {
      this.store.setItem(MUTE_KEY, p.sfx ? '0' : '1');
      this.store.setItem(MUSIC_KEY, p.music ? '1' : '0');
    } catch { /* ignore */ }
  }
}
