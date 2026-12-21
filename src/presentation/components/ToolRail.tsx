import { Fragment } from 'react';
import { useApp, useEditor } from '../hooks/context';
import { SHORTCUTS } from '../shortcuts';
import { Icon, type IconName } from './Icon';
import { Tip } from './Tip';

const TOOLS = SHORTCUTS.filter((s) => s.tool);

export function ToolRail() {
  const { actions } = useApp();
  const current = useEditor((s) => s.settings.tool);
  return (
    <div className="rail" role="toolbar" aria-label="Tools" data-tour="rail">
      {TOOLS.map((t, i) => (
        <Fragment key={t.id}>
          {i === 4 && <hr />}
          <Tip s={t} side="right">
            <button className="btn" data-tool={t.tool} aria-pressed={current === t.tool} aria-label={t.label}
              onClick={() => actions.selectTool(t.tool!)}>
              <Icon name={t.tool as IconName} /><span className="badge" aria-hidden="true">{t.keys[0].toUpperCase()}</span>
            </button>
          </Tip>
        </Fragment>
      ))}
    </div>
  );
}
