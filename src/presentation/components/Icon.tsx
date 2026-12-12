import { ICONS } from './iconData';

export type IconName = keyof typeof ICONS;

/** 16×16 pixel icon drawn in currentColor. `extra` adds more paths (e.g. a strike-through). */
export function Icon({ name, extra, style }: { name: IconName; extra?: string[]; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" style={style}>
      <path fill="currentColor" d={ICONS[name]} />
      {extra?.map((d) => <path key={d} fill="currentColor" d={d} />)}
    </svg>
  );
}
