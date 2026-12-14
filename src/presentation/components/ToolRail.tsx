import type { Tool } from '../../application/state';
import { useApp, useEditor } from '../hooks/context';
import { Icon, type IconName } from './Icon';

const TOOLS: Array<{ tool: Tool; icon: IconName; label: string; title: string }> = [
  { tool: 'pencil', icon: 'pencil', label: 'Pencil', title: 'Pencil (B)' },
  { tool: 'eraser', icon: 'eraser', label: 'Eraser', title: 'Eraser (E)' },
  { tool: 'fill', icon: 'fill', label: 'Fill', title: 'Fill (G)' },
  { tool: 'picker', icon: 'picker', label: 'Eyedropper', title: 'Eyedropper (I)' },
  { tool: 'line', icon: 'line', label: 'Line', title: 'Line (L) — hold Shift for straight or 45°' },
  { tool: 'rect', icon: 'rect', label: 'Rectangle', title: 'Rectangle (R) — hold Shift for a square' },
  { tool: 'ellipse', icon: 'ellipse', label: 'Ellipse', title: 'Ellipse (O) — hold Shift for a circle' },
  { tool: 'select', icon: 'select', label: 'Select', title: 'Select (S) — drag to mark, drag inside to move' },
];

export function ToolRail() {
  const { actions } = useApp();
  const current = useEditor((s) => s.settings.tool);
  return (
    <div className="rail" role="toolbar" aria-label="Tools">
      {TOOLS.map((t, i) => (
        <span key={t.tool} style={{ display: 'contents' }}>
          {i === 4 && <hr />}
          <button className="btn" data-tool={t.tool} aria-pressed={current === t.tool} title={t.title} aria-label={t.label}
            onClick={() => actions.selectTool(t.tool)}><Icon name={t.icon} /></button>
        </span>
      ))}
    </div>
  );
}
