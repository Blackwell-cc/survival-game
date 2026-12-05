import Phaser from 'phaser';

/**
 * A tiny pixel painter for the stand-in art drawn in code (src/render/zoneArt.ts, src/render/objectiveArt.ts): rectangles,
 * ellipses, lines and polygons on a small canvas, a 1 px outline, and helpers to turn canvases into Phaser textures.
 * Painted files in public/assets/ replace these stand-ins without touching code.
 */
export class Paint {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;

  constructor(readonly w: number, readonly h: number) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = w;
    this.canvas.height = h;
    this.ctx = this.canvas.getContext('2d') as CanvasRenderingContext2D;
  }

  rect(x: number, y: number, w: number, h: number, color: string): this {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    return this;
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, color: string): this {
    this.ctx.fillStyle = color;
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const u = (x + 0.5 - cx) / rx;
        const v = (y + 0.5 - cy) / ry;
        if (u * u + v * v <= 1) this.ctx.fillRect(x, y, 1, 1);
      }
    }
    return this;
  }

  line(x0: number, y0: number, x1: number, y1: number, color: string, width = 1): this {
    this.ctx.fillStyle = color;
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.ctx.fillRect(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), width, width);
    return this;
  }

  /** A filled triangle (pixel rows, no smoothing). */
  tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, color: string): this {
    this.ctx.fillStyle = color;
    const top = Math.floor(Math.min(y0, y1, y2));
    const bottom = Math.ceil(Math.max(y0, y1, y2));
    const edges: [number, number, number, number][] = [[x0, y0, x1, y1], [x1, y1, x2, y2], [x2, y2, x0, y0]];
    for (let y = top; y <= bottom; y++) {
      const cy = y + 0.5;
      let left = Infinity;
      let right = -Infinity;
      for (const [ax, ay, bx, by] of edges) {
        if ((cy < Math.min(ay, by)) || (cy > Math.max(ay, by)) || ay === by) continue;
        const x = ax + ((bx - ax) * (cy - ay)) / (by - ay);
        left = Math.min(left, x);
        right = Math.max(right, x);
      }
      if (right >= left) this.ctx.fillRect(Math.round(left), y, Math.max(1, Math.round(right) - Math.round(left)), 1);
    }
    return this;
  }

  /** Runs `draw` with a see-through brush (glows, smoke). */
  fade(alpha: number, draw: () => void): this {
    this.ctx.save();
    this.ctx.globalAlpha = alpha;
    draw();
    this.ctx.restore();
    return this;
  }

  /** A 1 px dark ring round everything painted. */
  outline(color: readonly [number, number, number] = [0x1c, 0x12, 0x26]): this {
    const { w, h } = this;
    const image = this.ctx.getImageData(0, 0, w, h);
    const src = image.data;
    const out = new Uint8ClampedArray(src);
    const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && src[(y * w + x) * 4 + 3] > 200;
    const [r, g, b] = color;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (solid(x, y) || !(solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) continue;
        const i = (y * w + x) * 4;
        out[i] = r;
        out[i + 1] = g;
        out[i + 2] = b;
        out[i + 3] = 255;
      }
    }
    this.ctx.putImageData(new ImageData(out, w, h), 0, 0);
    return this;
  }
}

/** Joins painted frames side by side into one sheet texture with numbered frames. */
export function toSheet(scene: Phaser.Scene, key: string, cell: number, frames: Paint[]): void {
  const texture = scene.textures.createCanvas(key, cell * frames.length, cell);
  if (!texture) return;
  const ctx = texture.getContext();
  frames.forEach((paint, i) => ctx.drawImage(paint.canvas, i * cell, 0));
  texture.refresh();
  frames.forEach((_, i) => texture.add(i, 0, i * cell, 0, cell, cell));
}

export function toTexture(scene: Phaser.Scene, key: string, paint: Paint): void {
  const texture = scene.textures.createCanvas(key, paint.w, paint.h);
  if (!texture) return;
  texture.getContext().drawImage(paint.canvas, 0, 0);
  texture.refresh();
}
