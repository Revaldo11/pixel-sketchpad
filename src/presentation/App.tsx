import { useEffect, useMemo, useState } from 'react';
import type { EditorStore } from '../application/EditorStore';
import type { ChangelogPort, GalleryPort } from '../application/ports';
import { createActions } from './actions';
import { Viewport } from './canvas/Viewport';
import { CanvasView } from './components/CanvasView';
import { ChangelogDialog } from './components/ChangelogDialog';
import { ExportDialog, PreviewDialog, type Preview } from './components/Dialogs';
import { FrameStrip } from './components/FrameStrip';
import { GalleryDialog, SignedInDialog } from './components/GalleryDialog';
import { Header } from './components/Header';
import { OptionsBar } from './components/OptionsBar';
import { PalettePanel } from './components/PalettePanel';
import { StatusBar } from './components/StatusBar';
import { Toast } from './components/Toast';
import { ToolRail } from './components/ToolRail';
import { AppProvider, useApp, useEditor } from './hooks/context';
import { usePlayback } from './hooks/usePlayback';
import { useShortcuts } from './hooks/useShortcuts';

export function App({ store, gallery, changelog }: { store: EditorStore; gallery: GalleryPort | null; changelog: ChangelogPort | null }) {
  const app = useMemo(() => {
    const viewport = new Viewport();
    return { store, viewport, actions: createActions(store, viewport) };
  }, [store]);
  return (
    <AppProvider value={app}>
      <Shell gallery={gallery} changelog={changelog} />
    </AppProvider>
  );
}

function Shell({ gallery, changelog }: { gallery: GalleryPort | null; changelog: ChangelogPort | null }) {
  const [changelogOpen, setChangelogOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [preview, setPreview] = useState<Preview | null>(null);
  const play = useEditor((s) => ({ playing: s.playing, fps: s.settings.fps, n: s.doc.sprite.frames.length, cur: s.doc.frameIndex }));
  const playIndex = usePlayback(play.playing, play.fps, play.n, play.cur);
  useShortcuts();
  useGlobalEffects();

  return (
    <div className="wrap">
      <div className="console">
        <Header onExport={() => setExportOpen(true)} onGallery={gallery ? () => setGalleryOpen(true) : undefined} onChangelog={changelog ? () => setChangelogOpen(true) : undefined} />
        <div className="main">
          <ToolRail />
          <div className="screen">
            <OptionsBar />
            <CanvasView playIndex={playIndex} />
            <FrameStrip playIndex={playIndex} />
            <StatusBar />
          </div>
          <aside className="side"><PalettePanel /></aside>
        </div>
      </div>
      <ExportDialog open={exportOpen} onClose={() => setExportOpen(false)} onPreview={setPreview} />
      <PreviewDialog preview={preview} onClose={() => setPreview(null)} />
      {gallery && <GalleryDialog gallery={gallery} open={galleryOpen} onClose={() => setGalleryOpen(false)} />}
      {gallery && <SignedInDialog gallery={gallery} />}
      {changelog && <ChangelogDialog changelog={changelog} open={changelogOpen} onClose={() => setChangelogOpen(false)} />}
      <Toast />
    </div>
  );
}

/** Page-wide behaviour: button press flash, and resuming remembered music on the first gesture. */
function useGlobalEffects() {
  const { store } = useApp();
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const b = (e.target as HTMLElement).closest?.('.btn,.sw') as HTMLButtonElement | null;
      if (!b || b.disabled) return;
      b.classList.remove('hit');
      void b.offsetWidth;
      b.classList.add('hit');
      b.addEventListener('animationend', () => b.classList.remove('hit'), { once: true });
    };
    const first = (e: PointerEvent) => {
      if (!(e.target as HTMLElement).closest?.('#music')) store.resumeRememberedMusic();
    };
    document.addEventListener('click', onClick);
    addEventListener('pointerdown', first, { capture: true, once: true });
    return () => {
      document.removeEventListener('click', onClick);
      removeEventListener('pointerdown', first, { capture: true });
    };
  }, [store]);
}
