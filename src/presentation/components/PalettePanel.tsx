import { useEffect, useMemo, useState } from 'react';
import { MAX_COLORS, MIN_COLORS, PRESETS, isHex } from '../../domain/palette';
import { colorUsage } from '../../domain/sprite';
import { useApp, useEditor } from '../hooks/context';
import { Icon } from './Icon';

export function PalettePanel() {
  const { store, actions } = useApp();
  const p = useEditor((s) => ({
    palette: s.doc.palette, sprite: s.doc.sprite, color: s.settings.color, editing: s.editingColor, sample: s.isSample,
  }));
  const colors = p.palette.colors;
  const current = colors[p.color] ?? colors[0];
  const [hexText, setHexText] = useState(current.hex);

  // when the editor opens or the chosen colour changes, show its hex
  useEffect(() => { if (p.editing !== null) setHexText(current.hex); }, [p.editing, p.color]); // eslint-disable-line react-hooks/exhaustive-deps
  const used = useMemo(() => (p.editing !== null ? colorUsage(p.sprite, p.color) : 0), [p.sprite, p.color, p.editing]);

  const onHex = (raw: string) => {
    setHexText(raw);
    const v = raw.trim().startsWith('#') ? raw.trim() : `#${raw.trim()}`;
    if (isHex(v)) store.previewColor(v.toLowerCase());
  };

  return (
    <>
      <div className="cur">
        <b id="curSw" style={{ background: current.hex }} />
        <div><span>{current.name}</span><small>{current.hex}</small></div>
      </div>
      <div className="palbox">
        <div className="palhead">
          <label className="sel" htmlFor="palSel">Palette</label>
          <select id="palSel" aria-label="Palette set" value={p.palette.key} onChange={(e) => actions.applyPreset(e.target.value)}>
            {PRESETS.map((x) => <option key={x.key} value={x.key}>{x.name}</option>)}
            {p.palette.key === 'custom' && <option value="custom">Custom · {colors.length}</option>}
          </select>
        </div>
        <div className="pal" id="pal" role="group" aria-label="Palette colors">
          {colors.map((c, i) => (
            <button key={i} className="sw" style={{ background: c.hex }} title={`${c.name} ${c.hex}`} aria-label={c.name} aria-pressed={i === p.color}
              onClick={(e) => actions.pickColor(i, e.currentTarget)} onDoubleClick={() => store.beginColorEdit()} />
          ))}
          {colors.length < MAX_COLORS && <button className="sw add" title={`Add a color (up to ${MAX_COLORS})`} aria-label="Add a color" onClick={actions.addColor}>+</button>}
        </div>
        <div className="palact">
          <button className="btn" id="pEdit" aria-pressed={p.editing !== null} title="Change this color — every pixel using it updates (C)" onClick={actions.toggleColorEdit}><Icon name="edit" />Edit</button>
          <button className="btn" id="pDel" disabled={colors.length <= MIN_COLORS} title="Remove this color — its pixels take the nearest remaining color" onClick={() => store.removeColor()}><Icon name="trash" />Remove</button>
        </div>
        {p.editing !== null && (
          <div className="ped" id="ped">
            <input type="color" aria-label="Pick a color" value={current.hex} onChange={(e) => { setHexText(e.target.value); store.previewColor(e.target.value); }} />
            <input type="text" maxLength={7} spellCheck={false} autoComplete="off" aria-label="Hex color" value={hexText} autoFocus
              onChange={(e) => onHex(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') { e.preventDefault(); store.commitColorEdit(); }
                else if (e.key === 'Escape') { e.preventDefault(); store.cancelColorEdit(); }
              }} />
            <div className="row">
              <button className="btn" onClick={() => store.cancelColorEdit()}>Cancel</button>
              <button className="btn primary" onClick={() => store.commitColorEdit()}>Done</button>
            </div>
            <small>{used ? `${current.name} is used by ${used} pixel${used > 1 ? 's' : ''}${p.sprite.frames.length > 1 ? ' across all frames' : ''}; they change as you pick.` : `${current.name} isn't used yet.`}</small>
          </div>
        )}
      </div>
      <p className="keys">
        <kbd>B</kbd> pencil <kbd>E</kbd> eraser <kbd>G</kbd> fill <kbd>I</kbd> pick <kbd>L</kbd> line <kbd>R</kbd> rect <kbd>O</kbd> ellipse <kbd>S</kbd> select <kbd>X</kbd> mirror <kbd>[</kbd> <kbd>]</kbd> brush size<br />
        <kbd>,</kbd> <kbd>.</kbd> prev/next frame <kbd>D</kbd> duplicate <kbd>Enter</kbd> play <kbd>K</kbd> onion<br />
        <kbd>Scroll</kbd> or <kbd>+</kbd> <kbd>−</kbd> zoom <kbd>0</kbd> fit · <kbd>Space</kbd>-drag or middle-drag to pan · two fingers on touch<br />
        <kbd>H</kbd> grid lines <kbd>M</kbd> sfx <kbd>N</kbd> music <kbd>C</kbd> edit color <kbd>Ctrl Z</kbd> undo <kbd>Ctrl ⇧ Z</kbd> redo<br />
        Right-click erases. <kbd>Alt</kbd>-click picks a color.
      </p>
      <p className="note">{colors.length} of {MAX_COLORS} colors. Edit a color and every pixel using it changes too.</p>
      {p.sample && <p className="note">A sample sprite is loaded; Clear to start fresh.</p>}
    </>
  );
}
