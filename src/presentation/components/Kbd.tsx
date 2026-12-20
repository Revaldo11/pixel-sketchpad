import { showKey } from '../shortcuts';

/** Key chips for one shortcut: one <kbd> per key, Ctrl shown as ⌘ on Mac. */
export function Kbd({ keys }: { keys: string[] }) {
  return <span className="keyset">{keys.map((k) => <kbd key={k} className="kbd">{showKey(k)}</kbd>)}</span>;
}
