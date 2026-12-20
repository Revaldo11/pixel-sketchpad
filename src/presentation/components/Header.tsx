import { GRID_SIZES } from '../../domain/sprite';
import { useApp, useEditor } from '../hooks/context';
import { EXTRA_PATHS } from './iconData';
import { Icon } from './Icon';

export function Header({ onExport, onGallery, onChangelog }: { onExport: () => void; onGallery?: () => void; onChangelog?: () => void }) {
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
        <button className="btn" id="undo" title="Undo (Ctrl+Z)" aria-label="Undo" disabled={!h.canUndo} onClick={actions.undo}><Icon name="undo" /></button>
        <button className="btn" id="redo" title="Redo (Ctrl+Shift+Z)" aria-label="Redo" disabled={!h.canRedo} onClick={actions.redo}><Icon name="redo" /></button>
        <button className="btn" id="grid" aria-pressed={h.grid} title="Show or hide grid lines (H)" onClick={actions.toggleGrid}>
          <Icon name="grid" extra={h.grid ? undefined : [EXTRA_PATHS.gridX]} />{h.grid ? 'Grid on' : 'Grid off'}
        </button>
        <button className="btn" id="clear" title="Clear canvas" onClick={actions.clear}>Clear</button>
        <button className="btn" id="music" aria-pressed={h.music} title="Background music (N)" onClick={actions.toggleMusic}>
          <Icon name="music" />
          <svg className="eq" viewBox="0 0 12 16" style={{ width: 14 }} aria-hidden="true">
            <rect x="0" y="4" width="3" height="12" fill="currentColor" /><rect x="4.5" y="1" width="3" height="15" fill="currentColor" /><rect x="9" y="6" width="3" height="10" fill="currentColor" />
          </svg>Music
        </button>
        <button className="btn" id="mute" aria-pressed={!h.sfx} title="Sound effects on/off (M)" aria-label="Sound effects" onClick={actions.toggleSfx}>
          <Icon name="sound" extra={[h.sfx ? EXTRA_PATHS.waves : EXTRA_PATHS.cross]} />
        </button>
        {onGallery && <button className="btn" id="gallery" title="Your saved artworks" onClick={() => { store.cue('click'); onGallery(); }}>Gallery</button>}
        {onChangelog && <button className="btn" id="changelog" title="Riwayat rilis" onClick={() => { store.cue('click'); onChangelog(); }}>Changelog</button>}
        <button className="btn primary" id="export" title="Export PNG, sprite sheet or GIF" onClick={onExport}><Icon name="download" />Export</button>
      </div>
    </header>
  );
}
