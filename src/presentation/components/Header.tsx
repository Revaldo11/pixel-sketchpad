import { GRID_SIZES } from '../../domain/sprite';
import { useApp, useEditor } from '../hooks/context';
import { EXTRA_PATHS } from './iconData';
import { byId } from '../shortcuts';
import { Icon } from './Icon';
import { Kbd } from './Kbd';
import { Tip } from './Tip';

export function Header({ onExport, onShortcuts, sheetOpen, onGallery, onChangelog }: {
  onExport: () => void; onShortcuts: () => void; sheetOpen: boolean; onGallery?: () => void; onChangelog?: () => void;
}) {
  const { store, actions } = useApp();
  const h = useEditor((s) => ({
    size: s.doc.sprite.size, canUndo: s.canUndo, canRedo: s.canRedo, grid: s.settings.showGrid, sfx: s.prefs.sfx, music: s.prefs.music,
  }));
  return (
    <header>
      <h1><i />Pixel sketchpad</h1>
      <div className="bar">
        <label className="sel" htmlFor="size">Grid
          <select id="size" value={h.size} onChange={(e) => actions.resize(+e.target.value)} onPointerDown={() => store.cue('click')}>
            {GRID_SIZES.map((n) => <option key={n} value={n}>{n} × {n}</option>)}
          </select>
        </label>
        <Tip s={byId('undo')} side="top"><button className="btn" id="undo" aria-label="Undo" disabled={!h.canUndo} onClick={actions.undo}><Icon name="undo" /></button></Tip>
        <Tip s={byId('redo')} side="top"><button className="btn" id="redo" aria-label="Redo" disabled={!h.canRedo} onClick={actions.redo}><Icon name="redo" /></button></Tip>
        <Tip s={byId('grid')} side="top">
          <button className="btn" id="grid" aria-pressed={h.grid} onClick={actions.toggleGrid}>
            <Icon name="grid" extra={h.grid ? undefined : [EXTRA_PATHS.gridX]} />{h.grid ? 'Grid on' : 'Grid off'}
          </button>
        </Tip>
        <button className="btn" id="clear" title="Clear canvas" onClick={actions.clear}>Clear</button>
        <Tip s={byId('music')} side="top">
        <button className="btn" id="music" aria-pressed={h.music} onClick={actions.toggleMusic}>
          <Icon name="music" />
          <svg className="eq" viewBox="0 0 12 16" style={{ width: 14 }} aria-hidden="true">
            <rect x="0" y="4" width="3" height="12" fill="currentColor" /><rect x="4.5" y="1" width="3" height="15" fill="currentColor" /><rect x="9" y="6" width="3" height="10" fill="currentColor" />
          </svg>Music
        </button>
        </Tip>
        <Tip s={byId('sfx')} side="top">
          <button className="btn" id="mute" aria-pressed={!h.sfx} aria-label="Sound effects" onClick={actions.toggleSfx}>
            <Icon name="sound" extra={[h.sfx ? EXTRA_PATHS.waves : EXTRA_PATHS.cross]} />
          </button>
        </Tip>
        <button className={`btn${sheetOpen ? ' pressed' : ''}`} id="shortcuts" data-tour="shortcuts" aria-haspopup="dialog" aria-expanded={sheetOpen} onClick={onShortcuts}>
          <Icon name="keyboard" /><span className="lbl-kb">Shortcuts</span><span className="lbl-touch">Gestures</span><span className="lbl-kb"><Kbd keys={['?']} /></span>
        </button>
        {onGallery && <button className="btn" id="gallery" title="Your saved artworks" onClick={() => { store.cue('click'); onGallery(); }}>Gallery</button>}
        {onChangelog && <button className="btn" id="changelog" title="Release history" onClick={() => { store.cue('click'); onChangelog(); }}>Changelog</button>}
        <button className="btn primary" id="export" title="Export PNG, sprite sheet or GIF" onClick={onExport}><Icon name="download" />Export</button>
      </div>
    </header>
  );
}
