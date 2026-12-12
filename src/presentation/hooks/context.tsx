import { createContext, useContext, useRef, useSyncExternalStore, type ReactNode } from 'react';
import type { EditorStore } from '../../application/EditorStore';
import type { EditorState } from '../../application/state';
import type { Actions } from '../actions';
import type { Viewport } from '../canvas/Viewport';

interface App { store: EditorStore; viewport: Viewport; actions: Actions }
const Ctx = createContext<App | null>(null);

export function AppProvider({ value, children }: { value: App; children: ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export function useApp(): App {
  const v = useContext(Ctx);
  if (!v) throw new Error('AppProvider missing');
  return v;
}

function shallowEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false;
  const ka = Object.keys(a), kb = Object.keys(b);
  return ka.length === kb.length && ka.every((k) => Object.is((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]));
}

/** Subscribe to a slice of editor state. Re-renders only when the (shallow) slice changes. */
export function useEditor<T>(selector: (s: EditorState) => T): T {
  const { store } = useApp();
  const cache = useRef<{ state: EditorState; value: T } | null>(null);
  const get = (): T => {
    const s = store.getState();
    const c = cache.current;
    if (c && c.state === s) return c.value;
    const value = selector(s);
    if (c && shallowEqual(c.value, value)) { c.state = s; return c.value; }
    cache.current = { state: s, value };
    return value;
  };
  return useSyncExternalStore(store.subscribe, get, get);
}

export function useViewportValue<T>(viewport: Viewport, read: () => T): T {
  return useSyncExternalStore(viewport.subscribe, read, read);
}
