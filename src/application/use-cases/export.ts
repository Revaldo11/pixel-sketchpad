import { isFrameEmpty, isSpriteEmpty } from '../../domain/sprite';
import { currentFrame, type Document } from '../document';
import type { ArtworkExporter } from '../ports';

export type ExportKind = 'png' | 'sheet' | 'gif';
export type ExportOutcome =
  | { status: 'empty' }
  | { status: 'preview'; filename: string; blob: Blob; kind: ExportKind };

export const EXPORT_SCALES = [1, 2, 4, 8, 16, 32] as const;

/** Largest scale that keeps the image at or under ~512px. */
export function defaultScale(size: number): number {
  const want = Math.max(1, Math.floor(512 / size));
  return EXPORT_SCALES.filter((s) => s <= want).pop() ?? 1;
}

export function exportFilename(kind: ExportKind, doc: Document): string {
  const n = doc.sprite.size;
  const f = doc.sprite.frames.length;
  if (kind === 'gif') return `pixel-anim-${n}x${n}-${f}f.gif`;
  if (kind === 'sheet') return `pixel-sheet-${n}x${n}-${f}f.png`;
  return `pixel-art-${n}x${n}${f > 1 ? `-f${doc.frameIndex + 1}` : ''}.png`;
}

export async function exportArtwork(
  deps: { exporter: ArtworkExporter },
  doc: Document, fps: number, kind: ExportKind, scale: number,
): Promise<ExportOutcome> {
  if (kind === 'png' ? isFrameEmpty(currentFrame(doc)) : isSpriteEmpty(doc.sprite)) return { status: 'empty' };
  const blob = kind === 'gif' ? deps.exporter.gif(doc, fps, scale)
    : kind === 'sheet' ? await deps.exporter.sheet(doc, scale)
    : await deps.exporter.png(doc, scale);
  const filename = exportFilename(kind, doc);
  return { status: 'preview', filename, blob, kind };
}
