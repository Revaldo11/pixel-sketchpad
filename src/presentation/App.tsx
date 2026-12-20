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
import { SHEET_FLAG, TOUR_FLAG, markSeen, seen } from './shortcuts';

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

const CHANGELOG_PATH = '/changelog';
const atChangelog = () => location.pathname.replace(/\/$/, '') === CHANGELOG_PATH;

/** The changelog has its own URL, so a reload or a shared link stays on it, and Back closes it. */
function useChangelogRoute() {
  const [open, setOpen] = useState(atChangelog);
  useEffect(() => {
    const sync = () => setOpen(atChangelog());
    addEventListener('popstate', sync);
    return () => removeEventListener('popstate', sync);
  }, []);
  const show = useCallback(() => { history.pushState({ fromApp: true }, '', CHANGELOG_PATH); setOpen(true); }, []);
  const hide = useCallback(() => {
    setOpen(false);
    if (!atChangelog()) return; // already left through Back
    if (history.state?.fromApp) history.back();
    else history.replaceState(null, '', '/');
  }, []);
  return [open, show, hide] as const;
}

function opensWithSplash(): boolean {
  const [nav] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  return nav?.type === 'navigate' && !atChangelog() && !matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function Shell({ gallery, changelog }: { gallery: GalleryPort | null; changelog: ChangelogPort | null }) {
  const { store } = useApp();
  const [changelogOpen, openChangelog, closeChangelog] = useChangelogRoute();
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
  // "Try drawing now" lasts for this visit only: without a login, the next one starts at the onboarding again
  const [skipped, setSkipped] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [signedIn, setSignedIn] = useState<boolean | null>(gallery ? null : false); // null: session not read yet
  const [galleryWanted, setGalleryWanted] = useState(false);
  const askLogin = (forGallery: boolean) => { setGalleryWanted(forGallery); setAuthOpen(true); };
  const enterEditor = useCallback(() => setSkipped(true), []);
  useEffect(() => {
    let was = false;
    return gallery?.onUser((email) => {
      if (was && !email) { setSkipped(false); setGalleryOpen(false); } // logged out
      was = !!email;
      setSignedIn(was);
    });
  }, [gallery]);
  // signing in on the onboarding page keeps it up until the welcome message is closed
  const onboarding = !skipped && (signedIn === false || authOpen);
  const editor = skipped || (signedIn === true && !authOpen);
  const openSheet = useCallback(() => { setSheetOpen(true); markSeen(SHEET_FLAG); setSheetSeen(true); }, []);
  // focus goes back to the header button, also when the opener (`?`, the sidebar card) is gone
  // deferred: the native dialog restores focus to the old element after its close event
  const closeSheet = useCallback(() => { setSheetOpen(false); setTimeout(() => document.getElementById('shortcuts')?.focus()); }, []);
  const toggleSheet = useCallback(() => (sheetOpen ? closeSheet() : openSheet()), [sheetOpen, openSheet, closeSheet]);
  const endTour = useCallback(() => { setTourOpen(false); markSeen(TOUR_FLAG); }, []);
  useEffect(() => { store.setGuest(!!gallery && !signedIn); }, [store, gallery, signedIn]);
  useShortcuts({ sheetOpen, tourOpen: tourOpen || splash || !editor, toggleSheet });
  useGlobalEffects();

  return (
    <>
      {onboarding && <Onboarding inert={splash} onStart={enterEditor} onLogin={gallery ? () => askLogin(false) : undefined} />}
      {editor && (
        <div className="wrap">
          <div className="console" inert={splash}>
            <Header onExport={() => setExportOpen(true)} onShortcuts={openSheet} sheetOpen={sheetOpen} onGallery={gallery ? () => (signedIn ? setGalleryOpen(true) : askLogin(true)) : undefined} onChangelog={changelog ? openChangelog : undefined} />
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
          <ExportDialog open={exportOpen} locked={!!gallery && !signedIn} onClose={() => setExportOpen(false)} onPreview={setPreview} />
          <PreviewDialog preview={preview} onClose={() => setPreview(null)} />
          {gallery && <GalleryDialog gallery={gallery} open={galleryOpen} onClose={() => setGalleryOpen(false)} />}
          {gallery && <SignedInDialog gallery={gallery} />}
          <ShortcutSheet open={sheetOpen} onClose={closeSheet} />
          {tourOpen && !splash && !changelogOpen && <Tour onDone={endTour} />}
          <Toast />
        </div>
      )}
      {gallery && <AuthDialog gallery={gallery} open={authOpen} onClose={(finished) => { setAuthOpen(false); if (finished) enterEditor(); }}
        onSignedIn={galleryWanted ? () => { setAuthOpen(false); setGalleryOpen(true); } : undefined} />}
      {changelog && <ChangelogDialog changelog={changelog} open={changelogOpen} onClose={closeChangelog} />}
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
