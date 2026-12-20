import { useCallback, useEffect, useMemo, useState } from 'react';
import type { EditorStore } from '../application/EditorStore';
import type { ChangelogPort, GalleryPort } from '../application/ports';
import { createActions } from './actions';
import { Viewport } from './canvas/Viewport';
import { AuthDialog } from './components/AuthDialog';
import { CanvasView } from './components/CanvasView';
import { ChangelogDialog } from './components/ChangelogDialog';
import { ExportDialog, PreviewDialog, type Preview } from './components/Dialogs';
import { FrameStrip } from './components/FrameStrip';
import { GalleryDialog, SignedInDialog } from './components/GalleryDialog';
import { Header } from './components/Header';
import { Onboarding } from './components/Onboarding';
import { OptionsBar } from './components/OptionsBar';
import { PalettePanel } from './components/PalettePanel';
import { ShortcutSheet } from './components/ShortcutSheet';
import { Splash } from './components/Splash';
import { StatusBar } from './components/StatusBar';
import { Toast } from './components/Toast';
import { ToolRail } from './components/ToolRail';
import { Tour } from './components/Tour';
import { AppProvider, useApp, useEditor } from './hooks/context';
import { usePlayback } from './hooks/usePlayback';
import { useShortcuts } from './hooks/useShortcuts';
import { ONBOARDING_FLAG, SHEET_FLAG, TOUR_FLAG, markSeen, seen, storage } from './shortcuts';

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

function opensWithSplash(): boolean {
  const [nav] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  return nav?.type === 'navigate' && !matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function Shell({ gallery, changelog }: { gallery: GalleryPort | null; changelog: ChangelogPort | null }) {
  const [changelogOpen, setChangelogOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [preview, setPreview] = useState<Preview | null>(null);
  const play = useEditor((s) => ({ playing: s.playing, fps: s.settings.fps, n: s.doc.sprite.frames.length, cur: s.doc.frameIndex }));
  const playIndex = usePlayback(play.playing, play.fps, play.n, play.cur);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetSeen, setSheetSeen] = useState(() => seen(SHEET_FLAG));
  const [tourOpen, setTourOpen] = useState(() => !seen(TOUR_FLAG));
  const [splash, setSplash] = useState(opensWithSplash);
  const endSplash = useCallback(() => setSplash(false), []);
  const [onboarding, setOnboarding] = useState(() => !seen(ONBOARDING_FLAG, storage('sessionStorage')));
  const [authOpen, setAuthOpen] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [galleryWanted, setGalleryWanted] = useState(false);
  const askLogin = (forGallery: boolean) => { setGalleryWanted(forGallery); setAuthOpen(true); };
  const enterEditor = useCallback(() => { setOnboarding(false); markSeen(ONBOARDING_FLAG, storage('sessionStorage')); }, []);
  useEffect(() => gallery?.onUser((email) => setSignedIn(!!email)), [gallery]);
  // a signed-in person skips the onboarding, but first gets to read the dialog's welcome message
  useEffect(() => { if (signedIn && !authOpen) enterEditor(); }, [signedIn, authOpen, enterEditor]);
  const openSheet = useCallback(() => { setSheetOpen(true); markSeen(SHEET_FLAG); setSheetSeen(true); }, []);
  // focus goes back to the header button, also when the opener (`?`, the sidebar card) is gone
  // deferred: the native dialog restores focus to the old element after its close event
  const closeSheet = useCallback(() => { setSheetOpen(false); setTimeout(() => document.getElementById('shortcuts')?.focus()); }, []);
  const toggleSheet = useCallback(() => (sheetOpen ? closeSheet() : openSheet()), [sheetOpen, openSheet, closeSheet]);
  const endTour = useCallback(() => { setTourOpen(false); markSeen(TOUR_FLAG); }, []);
  useShortcuts({ sheetOpen, tourOpen: tourOpen || splash || onboarding, toggleSheet });
  useGlobalEffects();

  return (
    <>
      {onboarding ? (
        <Onboarding inert={splash} onStart={enterEditor} onLogin={gallery ? () => askLogin(false) : undefined} />
      ) : (
        <div className="wrap">
          <div className="console" inert={splash}>
            <Header onExport={() => setExportOpen(true)} onShortcuts={openSheet} sheetOpen={sheetOpen} onGallery={gallery ? () => (signedIn ? setGalleryOpen(true) : askLogin(true)) : undefined} onChangelog={changelog ? () => setChangelogOpen(true) : undefined} />
            <div className="main">
              <ToolRail />
              <div className="screen">
                <OptionsBar />
                <CanvasView playIndex={playIndex} />
                <FrameStrip playIndex={playIndex} />
                <StatusBar />
              </div>
              <aside className="side"><PalettePanel showCard={!sheetSeen && !tourOpen} onOpenSheet={openSheet} /></aside>
            </div>
          </div>
          <ExportDialog open={exportOpen} onClose={() => setExportOpen(false)} onPreview={setPreview} />
          <PreviewDialog preview={preview} onClose={() => setPreview(null)} />
          {gallery && <GalleryDialog gallery={gallery} open={galleryOpen} onClose={() => setGalleryOpen(false)} />}
          {gallery && <SignedInDialog gallery={gallery} />}
          {changelog && <ChangelogDialog changelog={changelog} open={changelogOpen} onClose={() => setChangelogOpen(false)} />}
          <ShortcutSheet open={sheetOpen} onClose={closeSheet} />
          {tourOpen && !splash && <Tour onDone={endTour} />}
          <Toast />
        </div>
      )}
      {gallery && <AuthDialog gallery={gallery} open={authOpen} onClose={(finished) => { setAuthOpen(false); if (finished) enterEditor(); }}
        onSignedIn={galleryWanted ? () => { setAuthOpen(false); setGalleryOpen(true); } : undefined} />}
      {splash && <Splash onDone={endSplash} />}
    </>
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
