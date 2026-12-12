/** Composition root: the only place that knows which concrete adapters implement each port. */
import { EditorStore } from './application/EditorStore';
import { AudioEngine } from './infrastructure/audio/AudioEngine';
import { ChiptuneMusic } from './infrastructure/audio/ChiptuneMusic';
import { WebAudioSfx } from './infrastructure/audio/WebAudioSfx';
import { CanvasArtworkExporter } from './infrastructure/export/CanvasArtworkExporter';
import { LocalStorageStorage } from './infrastructure/storage/LocalStorageStorage';

export function createEditor(): EditorStore {
  const engine = new AudioEngine();
  return new EditorStore({
    storage: new LocalStorageStorage(),
    sound: new WebAudioSfx(engine),
    music: new ChiptuneMusic(engine),
    exporter: new CanvasArtworkExporter(),
  });
}
