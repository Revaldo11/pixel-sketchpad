# Pixel sketchpad

A pixel-art editor built with **React 19 + TypeScript + Vite**, organised with **Clean Architecture**.

```bash
npm install
npm run dev        # develop
npm test           # unit tests + architecture rule
npm run build      # typecheck, then one self-contained dist/index.html
```

## Layers

Dependencies point **inward only**. `tests/architecture.test.ts` fails the build if that rule is broken.

```
presentation ──┐
               ├──▶ application ──▶ domain
infrastructure ┘
```

| Layer | Contains | Knows about |
|---|---|---|
| `src/domain` | Entities and pure algorithms: `Sprite`, `Palette`, line/rect/ellipse/flood-fill, mirroring, brush stamps, colour maths | nothing |
| `src/application` | `EditorStore` (state + commands), `StrokeSession`, `History` (undo/redo), use cases (`frames`, `palette`, `export`), and the **ports** (interfaces) in `ports.ts` | domain |
| `src/infrastructure` | Adapters that implement the ports: `LocalStorageStorage`, `WebAudioSfx`, `ChiptuneMusic`, `CanvasArtworkExporter` + `GifEncoder` | domain, application |
| `src/presentation` | React components, hooks, the canvas renderer and viewport (zoom/pan), visual effects, and `actions.ts` (UI events → store commands) | domain, application |
| `src/composition-root.ts` | The only place that picks concrete adapters for each port | everything |

### Ports (`application/ports.ts`)

`StoragePort` · `SoundPort` · `MusicPort` · `ArtworkExporter`

Tests swap these for in-memory fakes (`tests/fakes.ts`), so the whole editor runs in Node with no browser.

### How a stroke flows

`CanvasView` (pointer events) → `EditorStore.beginStroke/updateStroke/endStroke` → `StrokeSession` (domain `paint`, `linePoints`, `shapePoints`) → new immutable `Document` → `History` (one undo step) → `StoragePort.saveProject`. React re-renders only the slices that changed (`useEditor(selector)` over `useSyncExternalStore`); the canvas redraws itself from store state outside React's render cycle.

### Design notes

- **Immutable document** (`palette`, `sprite`, `frameIndex`): undo snapshots are references, not copies.
- **Settings** (tool, brush, mirror, grid, onion, fps, colour) are not undoable; **view state** (zoom, pan, hover) lives in presentation only.
- **Saved data is backward compatible**: `LocalStorageStorage` reads and writes the same JSON as the earlier vanilla-JS version (`legacy/index.vanilla.html`).
