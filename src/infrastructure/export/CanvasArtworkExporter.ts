import type { Document } from '../../application/document';
import type { ArtworkExporter } from '../../application/ports';
import { hexToRgb } from '../../domain/palette';
import type { Frame } from '../../domain/sprite';
import { encodeGif } from './GifEncoder';

export class CanvasArtworkExporter implements ArtworkExporter {
  private draw(doc: Document, frame: Frame, scale: number, c: HTMLCanvasElement, ox: number): void {
    const x = c.getContext('2d')!;
    const n = doc.sprite.size;
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const v = frame[j * n + i];
        if (v >= 0) { x.fillStyle = doc.palette.colors[v].hex; x.fillRect(ox + i * scale, j * scale, scale, scale); }
      }
  }
  private toBlob = (c: HTMLCanvasElement) =>
    new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('PNG encoding failed'))), 'image/png'));

  async png(doc: Document, scale: number): Promise<Blob> {
    const c = document.createElement('canvas');
    c.width = c.height = doc.sprite.size * scale;
    this.draw(doc, doc.sprite.frames[doc.frameIndex], scale, c, 0);
    return this.toBlob(c);
  }

  async sheet(doc: Document, scale: number): Promise<Blob> {
    const n = doc.sprite.size * scale;
    const c = document.createElement('canvas');
    c.width = n * doc.sprite.frames.length;
    c.height = n;
    doc.sprite.frames.forEach((f, k) => this.draw(doc, f, scale, c, k * n));
    return this.toBlob(c);
  }

  gif(doc: Document, fps: number, scale: number): Blob {
    const bytes = encodeGif(doc.sprite.frames, doc.palette.colors.map((c) => hexToRgb(c.hex)), doc.sprite.size, scale, fps);
    return new Blob([bytes as BlobPart], { type: 'image/gif' });
  }
}
