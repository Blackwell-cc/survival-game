import Phaser from 'phaser';
import type { StageDef } from '../data/stages';
import { FOREST_PROPS, FOREST_SHEETS, type ForestProp } from './forestAssets';
import { makeGround } from './groundTiles';
import { makePixelTexture } from './pixelTexture';

/**
 * Pixel art for map 2 (the Mushroom Forest), drawn in code so the map plays before the painted art arrives
 * (docs/03-stages-monsters.md). Same rules as docs/01-art-bible.md: seen from the front and a little above,
 * light from the top-left, a 1 px dark outline in a deep shade of each edge colour, standing on the sizes and
 * feet rows listed in forestAssets.ts. A texture is only drawn when no painted PNG with its key was loaded, so
 * adding the real file to public/assets/ replaces the stand-in without touching code.
 */

export const FOREST_TEX = {
  floor: 'tex-forest-floor',
  mote: 'tex-spore-mote',
  vignette: 'tex-vignette',
  iconMushroom: 'tex-icon-mushroom',
  iconBat: 'tex-icon-bat',
  iconWolf: 'tex-icon-wolf',
} as const;

// ------------------------------------------------------------------ colours

type Ramp = { o: string; d: string; m: string; l: string; h: string };

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1, 7), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgbToHex(r: number, g: number, b: number): string {
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}
function mix(a: string, b: string, t: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  return rgbToHex(ar + (br - ar) * t, ag + (bg - ag) * t, ab + (bb - ab) * t);
}
/** Five tones from one base colour: outline, dark (cool shade), base, light (warm light), highlight. */
function ramp(base: string): Ramp {
  return {
    o: mix(base, '#0e0a1a', 0.74),
    d: mix(base, '#1a1236', 0.36),
    m: base,
    l: mix(base, '#f4ffd8', 0.22),
    h: mix(base, '#ffffff', 0.5),
  };
}

const BARK = ramp('#5d4152');
const BARK_WARM = ramp('#7d5a3c');
const LEAF = ramp('#2f7560');
const LEAF_B = ramp('#3a6a78');
const MOSS = ramp('#5aa656');
const STONE = ramp('#7d8794');
const CAP_RED = ramp('#d6423f');
const CAP_BLUE = ramp('#4f6fe0');
const CAP_PINK = ramp('#d84a98');
const CAP_AMBER = ramp('#f0a63a');
const CREAM = ramp('#efe2c4');
const LAVENDER = ramp('#c8b8e8');
const WATER = ramp('#1f8a8e');

const GOLD = ramp('#f2c14e');
const PLANK = ramp('#8a5e3a');
const STRAW = ramp('#a88c4a');
const GLOW_CYAN = '#7ff0e0';
const GLOW_PINK = '#ff9ad8';
const GLOW_AMBER = '#ffd36a';
const WHITE = '#fffbe8';

/** A tiny 0..1 hash so every texture gets the same speckles every time. */
function hash(x: number, y: number, seed = 0): number {
  let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Picks a tone by how lit a spot is: `t` runs from -1 (facing the light) to +1 (in shade). */
function tone(r: Ramp, t: number): string {
  return t < -0.55 ? r.h : t < -0.18 ? r.l : t < 0.4 ? r.m : r.d;
}

// ------------------------------------------------------------------ painter

const packCache = new Map<string, number>();
function pack(hex: string, alpha = 255): number {
  const id = `${hex}/${alpha}`;
  let value = packCache.get(id);
  if (value === undefined) {
    const [r, g, b] = hexToRgb(hex);
    value = ((alpha << 24) | (b << 16) | (g << 8) | r) >>> 0;
    packCache.set(id, value);
  }
  return value;
}

/** Paints whole pixels into a buffer; `outline()` then rings the solid parts in a dark shade of each edge colour. */
class Pix {
  readonly buf: Uint32Array;

  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.buf = new Uint32Array(w * h);
  }

  set(x: number, y: number, c: string): void {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.buf[y * this.w + x] = pack(c);
  }

  /** Blends a colour over what is there (or lays it down see-through where nothing is): glows and haze. */
  soft(x: number, y: number, c: string, alpha: number): void {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = y * this.w + x;
    const old = this.buf[i];
    const oldA = old >>> 24;
    if (oldA === 0) {
      this.buf[i] = pack(c, Math.round(alpha * 255));
      return;
    }
    const [r, g, b] = hexToRgb(c);
    const or = old & 255;
    const og = (old >> 8) & 255;
    const ob = (old >> 16) & 255;
    this.buf[i] = ((oldA << 24) | (Math.round(ob + (b - ob) * alpha) << 16) | (Math.round(og + (g - og) * alpha) << 8) | Math.round(or + (r - or) * alpha)) >>> 0;
  }

  solid(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.w && y < this.h && this.buf[y * this.w + x] >>> 24 >= 200;
  }

  rect(x: number, y: number, w: number, h: number, c: string): void {
    for (let yy = Math.round(y); yy < Math.round(y + h); yy++) for (let xx = Math.round(x); xx < Math.round(x + w); xx++) this.set(xx, yy, c);
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, color: (x: number, y: number, u: number, v: number) => string | null): void {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const u = (x + 0.5 - cx) / rx;
        const v = (y + 0.5 - cy) / ry;
        if (u * u + v * v > 1) continue;
        const c = color(x, y, u, v);
        if (c) this.set(x, y, c);
      }
    }
  }

  /** A lit ball of one ramp: light from the top-left, a little leafy grain. */
  blob(cx: number, cy: number, rx: number, ry: number, r: Ramp, seed = 1, grain = 0.3): void {
    this.ellipse(cx, cy, rx, ry, (x, y, u, v) => tone(r, u * 0.5 + v * 0.8 + (hash(x, y, seed) - 0.5) * grain));
  }

  /** Fills a polygon (even-odd) with `color(x, y)`. */
  poly(points: readonly (readonly [number, number])[], color: (x: number, y: number) => string | null): void {
    let minY = Infinity;
    let maxY = -Infinity;
    for (const [, y] of points) {
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
    for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
      const cy = y + 0.5;
      const xs: number[] = [];
      for (let i = 0; i < points.length; i++) {
        const [x0, y0] = points[i];
        const [x1, y1] = points[(i + 1) % points.length];
        if ((y0 <= cy && y1 > cy) || (y1 <= cy && y0 > cy)) xs.push(x0 + ((cy - y0) / (y1 - y0)) * (x1 - x0));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) {
          const c = color(x, y);
          if (c) this.set(x, y, c);
        }
      }
    }
  }

  line(x0: number, y0: number, x1: number, y1: number, c: string): void {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.set(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c);
  }

  /** A soft round glow (hazy light) over what is already painted. */
  glow(cx: number, cy: number, r: number, c: string, strength = 0.5): void {
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / r;
        if (d >= 1) continue;
        this.soft(x, y, c, strength * (1 - d) * (1 - d));
      }
    }
  }

  /** Rings everything solid with a dark version of the neighbouring colour. */
  outline(): void {
    const { w, h, buf } = this;
    const out = buf.slice();
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (buf[y * w + x] >>> 24 >= 200) continue;
        let n = 0;
        if (x > 0 && this.solid(x - 1, y)) n = buf[y * w + x - 1];
        else if (x < w - 1 && this.solid(x + 1, y)) n = buf[y * w + x + 1];
        else if (y > 0 && this.solid(x, y - 1)) n = buf[(y - 1) * w + x];
        else if (y < h - 1 && this.solid(x, y + 1)) n = buf[(y + 1) * w + x];
        if (!n) continue;
        const r = n & 255;
        const g = (n >> 8) & 255;
        const b = (n >> 16) & 255;
        out[y * w + x] = ((255 << 24) | (Math.round(b * 0.3 + 16) << 16) | (Math.round(g * 0.26 + 8) << 8) | Math.round(r * 0.32 + 12)) >>> 0;
      }
    }
    buf.set(out);
  }

  imageData(): ImageData {
    const image = new ImageData(this.w, this.h);
    image.data.set(new Uint8Array(this.buf.buffer));
    return image;
  }
}

function toTexture(scene: Phaser.Scene, key: string, pix: Pix): void {
  const texture = scene.textures.createCanvas(key, pix.w, pix.h);
  if (!texture) return;
  texture.getContext().putImageData(pix.imageData(), 0, 0);
  texture.refresh();
}

/** One frame after another along a row, registered as frames 0, 1, … of one texture (like a loaded sprite sheet). */
function toSheet(scene: Phaser.Scene, key: string, cell: number, frames: Pix[]): void {
  const texture = scene.textures.createCanvas(key, cell * frames.length, cell);
  if (!texture) return;
  const ctx = texture.getContext();
  frames.forEach((pix, i) => ctx.putImageData(pix.imageData(), i * cell, 0));
  texture.refresh();
  frames.forEach((_, i) => texture.add(i, 0, i * cell, 0, cell, cell));
}

// ------------------------------------------------------------------ small parts

/** A hanging strand of moss or vine. */
function strand(p: Pix, x: number, y: number, len: number, seed: number): void {
  for (let i = 0; i < len; i++) {
    p.set(x + Math.round(Math.sin((i + seed) * 0.9) * 0.8), y + i, i > len - 3 ? MOSS.l : i % 3 === 2 ? MOSS.d : MOSS.m);
  }
}

/** A small standing toadstool: stem, cap, optional spots; `bottom` is the stem's lowest row. */
function toadstool(p: Pix, cx: number, bottom: number, size: number, cap: Ramp, spots = true, stem: Ramp = CREAM): void {
  const sw = Math.max(1, Math.round(size * 0.22));
  const sh = Math.max(2, Math.round(size * 0.5));
  p.rect(cx - sw, bottom - sh, sw * 2 + 1, sh + 1, stem.m);
  p.rect(cx - sw, bottom - sh, 1, sh + 1, stem.l);
  p.rect(cx + sw, bottom - sh, 1, sh + 1, stem.d);
  const capH = Math.max(2, Math.round(size * 0.42));
  p.ellipse(cx, bottom - sh - capH * 0.35, size * 0.5, capH, (_x, _y, u, v) => (v > 0.55 ? cap.d : tone(cap, u * 0.5 + v * 0.7)));
  if (spots && size >= 6) {
    p.set(cx - Math.round(size * 0.18), bottom - sh - capH * 0.7, WHITE);
    p.set(cx + Math.round(size * 0.2), bottom - sh - capH * 0.4, WHITE);
  }
}

function sparkle(p: Pix, x: number, y: number, c: string): void {
  p.set(x, y, c);
  p.soft(x - 1, y, c, 0.5);
  p.soft(x + 1, y, c, 0.5);
  p.soft(x, y - 1, c, 0.5);
  p.soft(x, y + 1, c, 0.5);
}

// ------------------------------------------------------------------ scenery

/** Twisted dark tree with a heavy teal crown, hanging moss and shelf fungi on its roots. */
function paintTreeDark(): Pix {
  const p = new Pix(128, 128);
  for (let y = 122; y >= 50; y--) {
    const k = (122 - y) / 72;
    const cx = 64 + Math.sin(k * 3.4) * 5;
    const half = 8 - k * 3.5 + (y > 112 ? (y - 112) * 0.7 : 0);
    for (let x = Math.floor(cx - half); x <= Math.ceil(cx + half); x++) {
      const u = (x + 0.5 - cx) / half;
      if (Math.abs(u) > 1) continue;
      let t = u * 0.95 + (hash(x, y, 2) - 0.5) * 0.25;
      if ((x + Math.floor(y / 11)) % 4 === 0) t += 0.4;
      p.set(x, y, tone(BARK, t));
    }
  }
  // crown: back blobs first, then the lit ones in front
  p.blob(64, 30, 26, 18, LEAF, 3);
  p.blob(40, 48, 24, 18, LEAF, 4);
  p.blob(90, 50, 25, 18, LEAF, 5);
  p.blob(64, 50, 34, 22, LEAF, 6);
  p.blob(48, 36, 17, 12, LEAF_B, 7, 0.4);
  p.blob(78, 32, 14, 10, LEAF_B, 8, 0.4);
  for (let i = 0; i < 40; i++) {
    const x = 28 + hash(i, 1, 9) * 72;
    const y = 18 + hash(i, 2, 9) * 56;
    if (p.solid(Math.round(x), Math.round(y))) p.rect(x, y, 2, 1, i % 3 === 0 ? LEAF.l : LEAF.d);
  }
  for (const [x, len] of [[34, 8], [44, 5], [58, 7], [72, 4], [84, 9], [96, 6]] as const) strand(p, x, 62 + (len % 3), len, x);
  // shelf fungi on the trunk
  p.ellipse(58, 106, 6, 3, (_x, _y, _u, v) => (v > 0.1 ? CAP_AMBER.d : CAP_AMBER.l));
  p.ellipse(71, 96, 5, 2.5, (_x, _y, _u, v) => (v > 0.1 ? CREAM.d : CREAM.l));
  toadstool(p, 52, 122, 7, CAP_RED);
  p.outline();
  sparkle(p, 38, 40, GLOW_CYAN);
  sparkle(p, 92, 58, GLOW_CYAN);
  sparkle(p, 66, 28, GLOW_PINK);
  return p;
}

/** A wider, rounder old tree with a purple-tinted crown and vines. */
function paintTreeDarkB(): Pix {
  const p = new Pix(128, 128);
  for (let y = 120; y >= 60; y--) {
    const k = (120 - y) / 60;
    const cx = 62 + Math.sin(k * 2.2 + 1) * 3;
    const half = 10 - k * 4 + (y > 108 ? (y - 108) * 0.9 : 0);
    for (let x = Math.floor(cx - half); x <= Math.ceil(cx + half); x++) {
      const u = (x + 0.5 - cx) / half;
      if (Math.abs(u) > 1) continue;
      let t = u * 0.95 + (hash(x, y, 12) - 0.5) * 0.25;
      if ((x + Math.floor(y / 9)) % 5 === 0) t += 0.4;
      p.set(x, y, tone(BARK, t));
    }
  }
  const PURPLE = ramp('#4c5aa0');
  p.blob(64, 40, 44, 28, LEAF, 13);
  p.blob(34, 56, 22, 16, LEAF, 14);
  p.blob(96, 58, 22, 16, LEAF, 15);
  p.blob(54, 34, 26, 16, PURPLE, 16, 0.45);
  p.blob(86, 42, 18, 12, PURPLE, 17, 0.45);
  p.blob(40, 46, 14, 9, LEAF_B, 18, 0.4);
  for (let i = 0; i < 46; i++) {
    const x = 22 + hash(i, 3, 19) * 84;
    const y = 14 + hash(i, 4, 19) * 56;
    if (p.solid(Math.round(x), Math.round(y))) p.rect(x, y, 2, 1, i % 3 === 0 ? PURPLE.l : LEAF.d);
  }
  for (const [x, len] of [[24, 11], [34, 7], [48, 13], [70, 8], [88, 12], [102, 7], [112, 5]] as const) strand(p, x, 62 + (len % 4), len, x);
  toadstool(p, 76, 120, 8, CAP_BLUE);
  toadstool(p, 82, 121, 5, CAP_BLUE);
  p.outline();
  sparkle(p, 44, 30, GLOW_PINK);
  sparkle(p, 90, 36, GLOW_CYAN);
  return p;
}

/** A giant toadstool you could shelter under. */
function paintGiantMushroom(cap: Ramp, spot: string, glowSpots: boolean): Pix {
  const p = new Pix(96, 96);
  // stem
  for (let y = 88; y >= 42; y--) {
    const k = (88 - y) / 46;
    const half = 8 - k * 1.5 + (y > 80 ? (y - 80) * 0.5 : 0);
    for (let x = Math.floor(48 - half); x <= Math.ceil(48 + half); x++) {
      const u = (x + 0.5 - 48) / half;
      if (Math.abs(u) > 1) continue;
      p.set(x, y, tone(glowSpots ? LAVENDER : CREAM, u * 0.9 + (hash(x, y, 21) - 0.5) * 0.2 + (y < 52 ? 0.45 : 0)));
    }
  }
  // gills under the cap
  p.ellipse(48, 46, 33, 8, (x, y, u, _v) => (Math.abs(u) > 0.8 ? cap.d : mix(cap.d, '#120a22', 0.35 + 0.1 * ((x + y) % 3))));
  // the cap
  p.ellipse(48, 38, 38, 26, (x, y, u, v) => {
    if (y > 46) return null;
    return tone(cap, u * 0.55 + v * 0.8 + (hash(x, y, 22) - 0.5) * 0.18);
  });
  // spots, each a little lit ball
  for (const [sx, sy, r] of [[28, 28, 5], [52, 20, 6], [68, 32, 4.5], [40, 38, 3.5], [58, 40, 3], [22, 38, 2.5]] as const) {
    p.ellipse(sx, sy, r, r * 0.75, (x, y, u, v) => {
      if (!p.solid(x, y)) return null;
      return glowSpots ? (u + v < -0.2 ? WHITE : spot) : u + v > 0.4 ? mix(spot, '#c8b8a8', 0.4) : spot;
    });
  }
  // grass and moss at the foot
  for (let x = 34; x <= 62; x += 2) {
    const h = 2 + Math.round(hash(x, 5, 23) * 3);
    for (let i = 0; i < h; i++) p.set(x, 89 - i, i === h - 1 ? MOSS.l : MOSS.m);
  }
  p.outline();
  if (glowSpots) {
    p.glow(48, 34, 40, GLOW_CYAN, 0.18);
    sparkle(p, 30, 26, GLOW_CYAN);
    sparkle(p, 68, 30, GLOW_CYAN);
  }
  return p;
}

/** A tuft of small toadstools. */
function paintCluster(): Pix {
  const p = new Pix(48, 48);
  toadstool(p, 14, 40, 11, CAP_RED);
  toadstool(p, 31, 42, 14, CAP_PINK);
  toadstool(p, 23, 36, 8, CAP_AMBER, false);
  toadstool(p, 40, 40, 7, CAP_RED);
  for (let x = 8; x <= 44; x += 3) p.set(x, 43 - Math.round(hash(x, 7, 31) * 2), MOSS.m);
  p.outline();
  return p;
}

/** A fallen log, its cut end to the right, moss on top and shelf fungi on its side. */
function paintLog(): Pix {
  const p = new Pix(96, 64);
  // body: a horizontal cylinder lit from above
  for (let x = 12; x <= 78; x++) {
    const bow = Math.sin(((x - 12) / 66) * Math.PI) * 1.5;
    for (let y = 26; y <= 50; y++) {
      const v = (y - 38 + bow) / 12.5;
      if (Math.abs(v) > 1) continue;
      let t = v * 0.95 + (hash(x, y, 33) - 0.5) * 0.2;
      if ((y + Math.floor(x / 14)) % 5 === 0) t += 0.35;
      p.set(x, y, tone(BARK_WARM, t));
    }
  }
  // the cut end: a ring pattern
  p.ellipse(78, 38, 7, 12.5, (_x, _y, u, v) => {
    const d = Math.hypot(u, v);
    if (d > 0.82) return BARK_WARM.d;
    return Math.floor(d * 5) % 2 === 0 ? '#e0b87a' : '#c8965a';
  });
  // mossy top
  p.ellipse(40, 27, 26, 5, (x, y, u, v) => (v < 0.3 ? tone(MOSS, u * 0.4 + v * 0.7 + (hash(x, y, 34) - 0.5) * 0.4) : null));
  for (const x of [24, 46, 58]) for (let i = 0; i < 4; i++) p.set(x + (i % 2), 24 - i, MOSS.l);
  // fungi on the side
  p.ellipse(34, 44, 6, 3, (_x, _y, _u, v) => (v > 0 ? CAP_AMBER.d : CAP_AMBER.l));
  p.ellipse(52, 47, 5, 2.5, (_x, _y, _u, v) => (v > 0 ? CREAM.d : CREAM.l));
  toadstool(p, 20, 30, 8, CAP_RED);
  p.outline();
  return p;
}

/** A moss-covered stump with a toadstool growing from it. */
function paintStump(): Pix {
  const p = new Pix(48, 48);
  for (let y = 41; y >= 20; y--) {
    const half = 11 + (y > 34 ? (y - 34) * 0.7 : 0) - (y < 26 ? (26 - y) * 0.15 : 0);
    for (let x = Math.floor(24 - half); x <= Math.ceil(24 + half); x++) {
      const u = (x + 0.5 - 24) / half;
      if (Math.abs(u) > 1) continue;
      let t = u * 0.95 + (hash(x, y, 41) - 0.5) * 0.25;
      if ((x + y) % 6 === 0) t += 0.3;
      p.set(x, y, tone(BARK_WARM, t));
    }
  }
  p.ellipse(24, 21, 11, 5, (_x, _y, u, v) => (Math.hypot(u, v) > 0.8 ? BARK_WARM.l : Math.floor(Math.hypot(u, v * 1.4) * 4) % 2 === 0 ? '#e0b87a' : '#c8965a'));
  p.ellipse(18, 21, 6, 3, (x, y, u, v) => tone(MOSS, u * 0.4 + v * 0.8 + (hash(x, y, 42) - 0.5) * 0.4));
  toadstool(p, 30, 22, 8, CAP_PINK);
  p.outline();
  return p;
}

/** A grey boulder furred with moss. */
function paintRockMossy(): Pix {
  const p = new Pix(96, 96);
  p.ellipse(48, 66, 36, 18, (x, y, u, v) => tone(STONE, u * 0.5 + v * 0.85 + (hash(x, y, 51) - 0.5) * 0.3));
  p.blob(40, 56, 24, 17, STONE, 52, 0.35);
  p.blob(62, 62, 18, 13, STONE, 53, 0.35);
  // cracks
  p.line(30, 56, 38, 66, STONE.d);
  p.line(58, 52, 54, 64, STONE.d);
  // moss draped over the top
  p.ellipse(44, 52, 24, 9, (x, y, u, v) => (p.solid(x, y) && v < 0.5 - u * u * 0.4 ? tone(MOSS, u * 0.4 + v * 0.8 + (hash(x, y, 54) - 0.5) * 0.45) : null));
  for (const [x, y, len] of [[28, 56, 6], [38, 60, 4], [60, 58, 5], [68, 62, 3]] as const) strand(p, x, y, len, x);
  toadstool(p, 66, 54, 7, CAP_RED);
  p.outline();
  return p;
}

/** A clump of dark ferns, flat on the ground. */
function paintFern(): Pix {
  const p = new Pix(48, 48);
  const FERN = ramp('#2a6a4a');
  for (let f = 0; f < 7; f++) {
    const angle = -Math.PI / 2 + (f - 3) * 0.42;
    const len = 15 + (f % 2) * 4;
    for (let i = 1; i <= len; i++) {
      const bend = (i / len) ** 2 * (f - 3) * 1.1;
      const x = 24 + Math.cos(angle) * i * 0.9 + bend;
      const y = 33 + Math.sin(angle) * i * 0.7 + (i / len) ** 2 * 5;
      p.set(x, y, i > len * 0.8 ? FERN.l : FERN.m);
      if (i % 3 === 0 && i < len - 1) {
        p.set(x - 2, y + 1, FERN.m);
        p.set(x + 2, y + 1, FERN.d);
      }
    }
  }
  p.outline();
  return p;
}

/** A patch of glowing night flowers, flat on the ground. */
function paintGlowFlowers(): Pix {
  const p = new Pix(48, 48);
  const spots: [number, number, string][] = [[12, 28, GLOW_CYAN], [24, 20, GLOW_PINK], [35, 30, GLOW_CYAN], [20, 36, GLOW_PINK], [32, 40, GLOW_AMBER], [10, 40, GLOW_AMBER]];
  for (const [x, y, c] of spots) p.glow(x, y, 8, c, 0.35);
  for (const [x, y, c] of spots) {
    p.line(x, y, x, y + 5, MOSS.d);
    p.set(x - 1, y, c);
    p.set(x + 1, y, c);
    p.set(x, y - 1, c);
    p.set(x, y + 1, WHITE);
  }
  return p;
}

/** A huge old tree with a doorway-shaped hollow glowing from inside. */
function paintHollowTree(): Pix {
  const p = new Pix(192, 192);
  // trunk with a flared root base
  for (let y = 178; y >= 70; y--) {
    const k = (178 - y) / 108;
    const cx = 96 + Math.sin(k * 2.6) * 4;
    const half = 36 - k * 12 + (y > 150 ? (y - 150) * 1.5 : 0);
    for (let x = Math.floor(cx - half); x <= Math.ceil(cx + half); x++) {
      const u = (x + 0.5 - cx) / half;
      if (Math.abs(u) > 1) continue;
      let t = u * 0.95 + (hash(x, y, 61) - 0.5) * 0.28;
      if ((x + Math.floor(y / 13)) % 6 === 0) t += 0.4;
      p.set(x, y, tone(BARK, t));
    }
  }
  // the hollow: an arched opening, dark at the edges and warm inside
  p.ellipse(96, 128, 15, 28, (_x, _y, u, v) => {
    if (v > 0.6 && Math.abs(u) > 0.75) return null;
    const d = Math.hypot(u, v);
    return d > 0.82 ? BARK.o : mix('#3a2418', GLOW_AMBER, Math.max(0, 0.6 - d * 0.6) * (v < 0.3 ? 1 : 0.5));
  });
  p.rect(81, 150, 30, 20, BARK.m);
  p.ellipse(96, 160, 24, 7, (_x, _y, u, v) => tone(BARK, u * 0.6 + v));
  p.ellipse(96, 150, 14, 6, (_x, _y, _u, v) => mix('#2a1a12', GLOW_AMBER, 0.35 * (1 - v * v)));
  // crown
  p.blob(96, 40, 56, 30, LEAF, 62);
  p.blob(54, 62, 32, 22, LEAF, 63);
  p.blob(140, 62, 32, 22, LEAF, 64);
  p.blob(96, 62, 50, 24, LEAF, 65);
  p.blob(76, 34, 28, 16, LEAF_B, 66, 0.4);
  p.blob(116, 44, 20, 12, LEAF_B, 67, 0.4);
  for (let i = 0; i < 80; i++) {
    const x = 40 + hash(i, 5, 68) * 112;
    const y = 12 + hash(i, 6, 68) * 76;
    if (p.solid(Math.round(x), Math.round(y))) p.rect(x, y, 2, 1, i % 3 === 0 ? LEAF.l : LEAF.d);
  }
  for (const [x, len] of [[48, 10], [62, 6], [78, 12], [118, 8], [134, 13], [148, 7], [158, 5]] as const) strand(p, x, 80 + (len % 4), len, x);
  // fungi on the roots
  toadstool(p, 56, 178, 12, CAP_AMBER);
  toadstool(p, 130, 176, 14, CAP_RED);
  toadstool(p, 142, 178, 8, CAP_RED);
  p.ellipse(70, 118, 9, 4, (_x, _y, _u, v) => (v > 0.1 ? CREAM.d : CREAM.l));
  p.ellipse(124, 104, 8, 3.5, (_x, _y, _u, v) => (v > 0.1 ? CAP_AMBER.d : CAP_AMBER.l));
  p.outline();
  p.glow(96, 128, 30, GLOW_AMBER, 0.28);
  sparkle(p, 60, 50, GLOW_CYAN);
  sparkle(p, 150, 70, GLOW_PINK);
  sparkle(p, 90, 144, GLOW_AMBER);
  return p;
}

/** A ring of toadstools round a patch of faintly glowing moss, flat on the ground. */
function paintFairyRing(): Pix {
  const p = new Pix(192, 128);
  p.ellipse(96, 66, 88, 52, (x, y, u, v) => {
    const d = Math.hypot(u, v);
    if (d > 0.97) return null;
    const grain = hash(x, y, 71);
    const base = d > 0.88 ? '#2a5a3a' : '#38744a';
    return grain < 0.12 ? mix(base, '#1a3a2a', 0.5) : grain > 0.9 ? mix(base, '#9be0a0', 0.4) : base;
  });
  p.glow(96, 66, 66, GLOW_CYAN, 0.2);
  const ring: { x: number; y: number; size: number; cap: Ramp }[] = [];
  const n = 15;
  for (let k = 0; k < n; k++) {
    const angle = (k / n) * Math.PI * 2 + 0.2;
    ring.push({
      x: 96 + Math.cos(angle) * 76,
      y: 70 + Math.sin(angle) * 42,
      size: 12 + (k % 3) * 2,
      cap: k % 4 === 0 ? CAP_PINK : k % 5 === 0 ? CAP_AMBER : CAP_RED,
    });
  }
  ring.sort((a, b) => a.y - b.y);
  for (const m of ring) toadstool(p, Math.round(m.x), Math.round(m.y) + 6, m.size, m.cap);
  for (const [x, y] of [[80, 60], [110, 72], [96, 52], [124, 58], [70, 76], [100, 86]] as const) sparkle(p, x, y, hash(x, y) > 0.5 ? GLOW_CYAN : GLOW_PINK);
  return p;
}

/** A glowing pond: dark mossy rim, deep water, bright ripples, lily pads. Flat on the ground. */
function paintGlowPond(): Pix {
  const p = new Pix(192, 192);
  // rim of stones and moss
  p.ellipse(96, 96, 92, 44, (x, y, u, v) => (v > 0.3 ? tone(STONE, u * 0.4 + v * 0.5 + (hash(x, y, 81) - 0.5) * 0.5) : tone(MOSS, u * 0.4 + v * 0.7 + (hash(x, y, 82) - 0.5) * 0.5)));
  p.ellipse(96, 98, 82, 36, (x, y, u, v) => {
    const d = Math.hypot(u, v);
    const base = mix(WATER.d, '#52d6c8', Math.max(0, 1 - d) * 0.9);
    return hash(x, y, 83) < 0.06 ? mix(base, '#c8fff0', 0.5) : base;
  });
  // ripples
  for (const [r, a0, a1] of [[0.35, 0.2, 2.6], [0.55, 3.4, 5.6], [0.72, 0.6, 2.0], [0.72, 3.8, 5.2]] as const) {
    for (let a = a0; a < a1; a += 0.05) p.soft(96 + Math.cos(a) * 82 * r, 98 + Math.sin(a) * 36 * r, '#d8fff4', 0.5);
  }
  // lily pads
  for (const [x, y, w] of [[66, 90, 9], [128, 104, 10], [110, 82, 7], [78, 112, 8]] as const) {
    p.ellipse(x, y, w, w * 0.42, (_x, _y, u, v) => (Math.abs(u) < 0.18 && v < 0 ? null : tone(MOSS, u * 0.5 + v * 0.8)));
    p.soft(x - 2, y - 1, '#ffd0f0', 0.9);
    p.soft(x + 2, y, '#ffffff', 0.9);
  }
  p.glow(96, 98, 70, GLOW_CYAN, 0.22);
  for (const [x, y] of [[90, 96], [118, 92], [76, 104], [104, 110], [136, 98]] as const) sparkle(p, x, y, '#e0fffa');
  // pebbles on the rim
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const x = 96 + Math.cos(a) * 88;
    const y = 96 + Math.sin(a) * 41;
    p.ellipse(x, y, 4, 2.6, (_x, _y, u, v) => tone(STONE, u * 0.5 + v * 0.8));
  }
  return p;
}

/** The woodcutter's hut after the roof fell in. */
function paintRuinedHut(): Pix {
  const p = new Pix(160, 144);
  // foundation stones
  for (let x = 14; x < 146; x += 11) {
    p.ellipse(x + 5, 128, 6, 4, (_x, _y, u, v) => tone(STONE, u * 0.5 + v * 0.8 + hash(x, 1, 91) * 0.3));
  }
  // left wall: planks
  const planks = (x0: number, x1: number, top: (x: number) => number): void => {
    for (let x = x0; x < x1; x++) {
      const t0 = top(x);
      for (let y = t0; y <= 126; y++) {
        const col = Math.floor((x - x0) / 7);
        let t = ((x - x0) % 7 === 0 ? -0.4 : (x - x0) % 7 === 6 ? 0.5 : 0) + (hash(col, y >> 3, 92) - 0.5) * 0.5;
        if (y < t0 + 2) t -= 0.3;
        p.set(x, y, tone(PLANK, t));
      }
    }
  };
  planks(16, 78, (x) => 72 + Math.round(Math.sin(x * 0.3) * 1.5));
  planks(100, 144, (x) => 92 + Math.round(((x - 100) * 7) % 11) - (x > 126 ? 12 : 0));
  // the doorway between, dark with a broken frame
  p.rect(78, 78, 22, 48, '#1a1220');
  p.rect(76, 74, 3, 52, PLANK.l);
  p.rect(99, 80, 3, 46, PLANK.d);
  p.rect(76, 72, 26, 4, PLANK.m);
  // fallen roof: a tilted slab of straw and moss, a gap where it broke
  p.poly([[6, 74], [14, 40], [86, 22], [96, 52], [60, 66], [40, 74]], (x, y) => {
    const row = Math.floor((y + x * 0.2) / 5);
    let t = ((y + x * 0.2) % 5 === 0 ? -0.5 : (y + x * 0.2) % 5 === 4 ? 0.5 : 0) + (hash(x >> 1, row, 93) - 0.5) * 0.6;
    if (y < 34 + (86 - x) * -0.1) t -= 0.2;
    return tone(STRAW, t);
  });
  p.poly([[10, 70], [16, 46], [40, 40], [34, 62]], (x, y) => tone(MOSS, ((x + y) % 7 === 0 ? 0.3 : -0.1) + (hash(x, y, 94) - 0.5) * 0.4));
  // bare rafters where the roof is gone
  p.poly([[96, 52], [138, 70], [136, 74], [96, 58]], () => PLANK.d);
  p.poly([[100, 44], [140, 62], [138, 66], [98, 50]], () => PLANK.m);
  p.line(110, 56, 108, 90, PLANK.d);
  p.line(124, 64, 122, 94, PLANK.d);
  // chimney stub
  p.rect(120, 74, 16, 22, STONE.m);
  p.rect(120, 74, 3, 22, STONE.l);
  p.rect(133, 74, 3, 22, STONE.d);
  p.rect(118, 72, 20, 4, STONE.l);
  // overgrowth
  for (const [x, y, len] of [[22, 74, 9], [38, 76, 6], [56, 70, 8], [90, 58, 7], [110, 90, 10], [128, 94, 8]] as const) strand(p, x, y, len, x);
  toadstool(p, 36, 66, 10, CAP_AMBER);
  toadstool(p, 46, 66, 7, CAP_RED);
  toadstool(p, 112, 128, 10, CAP_BLUE);
  toadstool(p, 20, 128, 8, CAP_RED);
  p.outline();
  p.glow(89, 100, 16, GLOW_AMBER, 0.15);
  return p;
}

/** A mushroom that glows like a lantern. */
function paintLanternShroom(): Pix {
  const p = new Pix(48, 64);
  for (let y = 58; y >= 30; y--) {
    const half = 3 + (y > 52 ? (y - 52) * 0.5 : 0);
    const cx = 24 + Math.sin((58 - y) * 0.12) * 2;
    for (let x = Math.floor(cx - half); x <= Math.ceil(cx + half); x++) {
      const u = (x + 0.5 - cx) / half;
      if (Math.abs(u) > 1) continue;
      p.set(x, y, tone(CREAM, u * 0.9));
    }
  }
  p.ellipse(24, 28, 16, 12, (_x, y, u, v) => {
    if (y > 33) return null;
    const lit = Math.max(0, 1 - Math.hypot(u * 0.9, v * 1.2));
    return mix(CAP_AMBER.d, '#fff0b0', Math.min(1, lit * 1.1));
  });
  p.ellipse(24, 35, 13, 3, () => '#6a3a20');
  for (let x = 14; x <= 34; x += 3) p.set(x, 59 - Math.round(hash(x, 3, 95) * 2), MOSS.m);
  p.outline();
  p.glow(24, 28, 22, GLOW_AMBER, 0.45);
  return p;
}

// ------------------------------------------------------------------ monsters

/** Mushroom: a stout toadstool with stubby feet and a grumpy face. */
function paintMushroom(frame: number): Pix {
  const p = new Pix(48, 48);
  const bob = frame === 1 ? 1 : 0;
  // feet
  p.ellipse(18, 45 - (frame === 0 ? 1 : 0), 4.5, 2.5, (_x, _y, u, v) => tone(CREAM, u * 0.4 + v * 0.9 + 0.2));
  p.ellipse(30, 45 - (frame === 1 ? 1 : 0), 4.5, 2.5, (_x, _y, u, v) => tone(CREAM, u * 0.4 + v * 0.9 + 0.2));
  // body
  p.ellipse(24, 34 + bob, 10, 11, (x, y, u, v) => tone(CREAM, u * 0.7 + v * 0.7 + (hash(x, y, 101) - 0.5) * 0.15));
  // cap
  p.ellipse(24, 21 + bob, 20, 14, (x, y, u, v) => {
    if (y > 27 + bob) return null;
    return tone(CAP_RED, u * 0.55 + v * 0.85 + (hash(x, y, 102) - 0.5) * 0.14);
  });
  p.ellipse(24, 28 + bob, 18, 2.5, () => CAP_RED.d);
  for (const [sx, sy, r] of [[14, 20, 3], [26, 13, 3.5], [34, 21, 2.5], [22, 22, 2]] as const) {
    p.ellipse(sx, sy + bob, r, r * 0.8, (x, y, u, v) => (p.solid(x, y) ? (u + v > 0.3 ? '#d8cdb8' : WHITE) : null));
  }
  // face: angry brows, glassy eyes, small mouth
  p.rect(17, 32 + bob, 5, 5, WHITE);
  p.rect(26, 32 + bob, 5, 5, WHITE);
  p.rect(19, 34 + bob, 3, 3, '#1a1224');
  p.rect(26, 34 + bob, 3, 3, '#1a1224');
  p.line(16, 30 + bob, 21, 32 + bob, '#3a1a1a');
  p.line(32, 30 + bob, 27, 32 + bob, '#3a1a1a');
  p.rect(22, 39 + bob, 5, 1, '#5a2a2a');
  p.outline();
  return p;
}

/** Bat: purple, big ears and fangs, wings up on frame 0 and down on frame 1. */
function paintBat(frame: number): Pix {
  const p = new Pix(48, 48);
  const BAT = ramp('#6a4a8e');
  const WING = ramp('#4a3a70');
  const tipY = frame === 0 ? 6 : 38;
  const midY = frame === 0 ? 14 : 32;
  for (const side of [-1, 1] as const) {
    const sx = (x: number) => 24 + side * x;
    p.poly(
      [[sx(4), 22], [sx(11), midY], [sx(22), tipY], [sx(18), midY + (frame === 0 ? 4 : -4)], [sx(14), 26], [sx(10), 30], [sx(6), 30]],
      (x, y) => tone(WING, (y - 22) / 18 * (frame === 0 ? 0.6 : -0.3) + (hash(x, y, 111) - 0.5) * 0.3 + Math.abs(x - 24) * 0.012),
    );
    p.line(sx(4), 23, sx(22), tipY, BAT.l);
    p.line(sx(8), 24, sx(18), midY + (frame === 0 ? 4 : -4), BAT.d);
  }
  // body, head, ears
  p.ellipse(24, 28, 6.5, 8.5, (_x, _y, u, v) => tone(BAT, u * 0.5 + v * 0.8));
  p.ellipse(24, 20, 6.5, 5.5, (_x, _y, u, v) => tone(BAT, u * 0.5 + v * 0.8));
  p.poly([[18, 18], [17, 9], [22, 16]], () => BAT.m);
  p.poly([[30, 18], [31, 9], [26, 16]], () => BAT.d);
  p.set(18, 13, '#e8a0c8');
  p.set(30, 13, '#c880a8');
  // face
  p.rect(20, 19, 2, 2, '#ffe06a');
  p.rect(26, 19, 2, 2, '#ffe06a');
  p.set(22, 24, WHITE);
  p.set(26, 24, WHITE);
  p.set(24, 23, '#2a1a30');
  // feet
  p.set(21, 36, BAT.d);
  p.set(27, 36, BAT.d);
  p.outline();
  return p;
}

/** Wolf: lean grey wolf in profile facing right; legs swap between frames. */
function paintWolf(frame: number): Pix {
  const p = new Pix(64, 64);
  const FUR = ramp('#7b8296');
  const BELLY = ramp('#c8ccd8');
  const lift = frame === 1 ? 2 : 0;
  // far legs (darker), then the body, then near legs
  const leg = (x: number, spread: number, near: boolean, up: number): void => {
    for (let y = 40; y <= 58 - up; y++) {
      const w = y < 48 ? 4 : 3;
      for (let xx = x - w + Math.round((y - 40) * spread * 0.2); xx <= x + w + Math.round((y - 40) * spread * 0.2); xx++) {
        p.set(xx, y, near ? tone(FUR, (xx - x) / w * 0.8) : FUR.d);
      }
    }
    p.ellipse(x + Math.round(18 * spread * 0.2) + 1, 58 - up, 4, 2, () => (near ? BELLY.d : FUR.d));
  };
  leg(21, frame === 0 ? -1 : 1, false, lift);
  leg(43, frame === 0 ? 1 : -1, false, 2 - lift);
  p.ellipse(31, 38, 21, 11, (x, y, u, v) => (v > 0.45 ? tone(BELLY, u * 0.3 + (v - 0.45)) : tone(FUR, u * 0.45 + v * 0.9 + (hash(x, y, 121) - 0.5) * 0.3)));
  p.ellipse(46, 35, 11, 11, (x, y, u, v) => tone(FUR, u * 0.5 + v * 0.8 + (hash(x, y, 122) - 0.5) * 0.3));
  p.ellipse(17, 38, 11, 11, (x, y, u, v) => tone(FUR, u * 0.5 + v * 0.8 + (hash(x, y, 123) - 0.5) * 0.3));
  leg(26, frame === 0 ? 1 : -1, true, 2 - lift);
  leg(48, frame === 0 ? -1 : 1, true, lift);
  // bushy tail
  p.poly([[8, 34], [2, 24], [6, 22], [11, 30], [12, 38]], (x, y) => tone(FUR, (x - 6) * 0.1 + (y - 28) * 0.04 + (hash(x, y, 124) - 0.5) * 0.4));
  p.set(3, 23, BELLY.l);
  p.set(4, 22, BELLY.l);
  // head: skull, snout, ears
  p.ellipse(54, 25, 8.5, 7.5, (_x, _y, u, v) => tone(FUR, u * 0.5 + v * 0.8));
  p.ellipse(60, 29, 6, 3.6, (_x, _y, u, v) => tone(BELLY, u * 0.4 + v * 0.9 - 0.3));
  p.poly([[48, 20], [47, 11], [53, 17]], () => FUR.m);
  p.poly([[56, 19], [58, 10], [61, 18]], () => FUR.d);
  p.set(48, 15, '#e8a0b0');
  p.set(64 - 3, 28, '#2a1a24');
  p.rect(60, 31, 4, 1, WHITE);
  p.set(61, 32, WHITE);
  p.set(63, 32, WHITE);
  // eye: a hard yellow glint under an angry brow
  p.rect(56, 23, 3, 2, '#ffd23a');
  p.line(54, 21, 59, 23, '#2a2030');
  p.outline();
  return p;
}

/** Queen of the forest: a towering pink cap with a pale face beneath, a leafy gown, golden crown spikes. */
function paintQueen(frame: number, casting: boolean): Pix {
  const p = new Pix(160, 160);
  const bob = !casting && frame === 1 ? 2 : 0;
  const lift = casting ? (frame === 1 ? 4 : 0) : 0;
  const SKIN = ramp('#e8d4f0');
  const GOWN = ramp('#5a3a9a');
  const GOWN_L = ramp('#8a5ad0');
  const CAP = casting ? ramp('#e85aaa') : CAP_PINK;

  // gown: a bell of frilled petals ending in a root-like hem
  p.ellipse(80, 130 + bob, 40, 22, (x, y, u, v) => tone(GOWN, u * 0.5 + v * 0.85 + (hash(x, y, 131) - 0.5) * 0.2));
  for (let k = 0; k < 9; k++) {
    const x = 42 + k * 9.5;
    p.ellipse(x, 148 + (k % 2) * 2, 7, 6, (_xx, _yy, u, v) => tone(GOWN_L, u * 0.4 + v * 0.8));
  }
  p.ellipse(80, 138 + bob, 34, 14, (x, y, u, v) => tone(GOWN_L, u * 0.4 + v * 0.8 + (hash(x, y, 132) - 0.5) * 0.3));
  // torso and collar
  p.ellipse(80, 100 + bob, 18, 24, (_x, _y, u, v) => tone(GOWN, u * 0.6 + v * 0.7));
  p.ellipse(80, 90 + bob, 16, 6, (_x, _y, u, v) => tone(CREAM, u * 0.4 + v * 0.8 - 0.1));
  for (let k = 0; k < 7; k++) p.set(66 + k * 4.5, 92 + bob + (k % 2), CREAM.d);
  // belt of gold
  p.rect(64, 108 + bob, 32, 4, GOLD.m);
  p.rect(64, 108 + bob, 32, 1, GOLD.l);
  p.rect(78, 107 + bob, 4, 6, CAP_RED.m);
  // arms: down by her sides, or thrown up while casting
  for (const side of [-1, 1] as const) {
    const sx = 80 + side * 18;
    const hand = casting
      ? ([80 + side * 38, 54 - lift] as const)
      : ([80 + side * 30, 112 + bob + (frame === 1 ? 3 : 0)] as const);
    const mid = [(sx + hand[0]) / 2 + side * 3, (96 + bob + hand[1]) / 2] as const;
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const x = (1 - t) * (1 - t) * sx + 2 * t * (1 - t) * mid[0] + t * t * hand[0];
      const y = (1 - t) * (1 - t) * (94 + bob) + 2 * t * (1 - t) * mid[1] + t * t * hand[1];
      p.ellipse(x, y, 3.2, 3.2, (_xx, _yy, u, v) => tone(SKIN, u * 0.5 + v * 0.8));
    }
    // leaf glove
    p.ellipse(hand[0], hand[1], 5.5, 5, (_xx, _yy, u, v) => tone(casting ? ramp('#6ae0c8') : MOSS, u * 0.5 + v * 0.8));
    if (casting) p.glow(hand[0], hand[1], 16, GLOW_CYAN, 0.7);
  }
  // neck and face
  p.rect(74, 80 + bob, 12, 8, SKIN.d);
  p.ellipse(80, 68 + bob, 17, 17, (x, y, u, v) => tone(SKIN, u * 0.45 + v * 0.8 + (hash(x, y, 133) - 0.5) * 0.1));
  // eyes: big, with lashes; they blaze white while she casts
  for (const side of [-1, 1] as const) {
    const ex = 80 + side * 7;
    p.ellipse(ex, 68 + bob, 4, 5, () => (casting ? '#ffffff' : WHITE));
    p.ellipse(ex + (side > 0 ? 0.5 : -0.5), 69 + bob, 2.2, 3.2, () => (casting ? '#ff3a9a' : '#2a1a50'));
    p.set(ex - 1, 67 + bob, WHITE);
    p.line(ex - 4 * side, 63 + bob, ex + 3 * side, 64 + bob, '#2a1a3a');
    p.set(ex + 4 * side, 65 + bob, '#2a1a3a');
  }
  p.ellipse(72, 75 + bob, 3, 2, () => '#f0a0c0');
  p.ellipse(88, 75 + bob, 3, 2, () => '#f0a0c0');
  p.rect(77, 78 + bob, 6, 1, '#8a2a5a');
  p.set(76, 77 + bob, '#8a2a5a');
  p.set(83, 77 + bob, '#8a2a5a');
  // the great cap: gills underneath, then a dome with spots
  p.ellipse(80, 52 + bob, 58, 11, (x, y, u, _v) => (Math.abs(u) > 0.85 ? CAP.d : mix(CAP.d, '#1a0a2a', 0.45 + 0.1 * ((x + y) % 3))));
  p.ellipse(80, 40 + bob, 60, 36, (x, y, u, v) => {
    if (y > 54 + bob) return null;
    return tone(CAP, u * 0.55 + v * 0.8 + (hash(x, y, 134) - 0.5) * 0.16);
  });
  for (const [sx, sy, r] of [[44, 38, 7], [66, 22, 9], [96, 18, 7], [116, 34, 8], [84, 40, 5], [58, 48, 4], [108, 48, 4], [76, 12, 4]] as const) {
    p.ellipse(sx, sy + bob, r, r * 0.8, (x, y, u, v) => (p.solid(x, y) ? (casting ? (u + v < 0 ? '#ffffff' : '#ffd0f0') : u + v > 0.4 ? '#e0d4c0' : WHITE) : null));
  }
  // golden crown spikes on top
  for (const [x, h] of [[58, 10], [70, 15], [80, 19], [90, 15], [102, 10]] as const) {
    p.poly([[x - 4, 18 + bob], [x, 18 - h + bob], [x + 4, 18 + bob]], (xx, _yy) => (xx < x ? GOLD.l : GOLD.m));
    p.set(x, 18 - h + bob - 1, casting ? '#ffffff' : GOLD.h);
  }
  p.outline();
  // floating spores around her
  const spores: [number, number][] = casting
    ? [[20, 40], [140, 36], [14, 80], [148, 84], [30, 120], [130, 124], [48, 8], [112, 6]]
    : [[24, 60], [136, 70], [18, 110], [144, 108]];
  for (const [x, y] of spores) {
    const oy = frame === 1 ? -3 : 0;
    p.glow(x, y + oy, 6, casting ? GLOW_CYAN : GLOW_PINK, 0.7);
    p.set(x, y + oy, '#ffffff');
  }
  if (casting) {
    p.glow(80, 40 + bob, 64, GLOW_PINK, frame === 1 ? 0.28 : 0.18);
    p.glow(80, 68 + bob, 22, '#ffffff', frame === 1 ? 0.3 : 0.15);
  }
  return p;
}

// ------------------------------------------------------------------ icons, ground, ambience

const MUSHROOM_ICON = [
  '...ooooo...',
  '.ooaaabaoo.',
  'oabbaaaabbo',
  'oabbaaaaaao',
  'oaaaaaaaaao',
  '.ooccccooo.',
  '...occco...',
  '..oecceco..',
  '..ooooooo..',
];
const BAT_ICON = [
  '.o.......o.',
  'obo.ooo.obo',
  'obbooaoobbo',
  'obbbaaabbbo',
  'obbbeaebbbo',
  '.obbaaabbo.',
  '..obbbbbo..',
  '...ooooo...',
];
const WOLF_ICON = [
  '.o...o.....',
  'obo.obo.ooo',
  'oabooabaaao',
  'oaaaaaaaaeo',
  '.oaaaaaaaao',
  '.oaaaaaoooo',
  '.oao.oao...',
  '.ooo.ooo...',
];

function makeForestFloor(scene: Phaser.Scene): void {
  const size = 128;
  const texture = scene.textures.createCanvas(FOREST_TEX.floor, size, size);
  if (!texture) return;
  const ctx = texture.getContext();
  ctx.fillStyle = '#2c5240';
  ctx.fillRect(0, 0, size, size);
  const dot = (x: number, y: number, w: number, h: number, color: string): void => {
    ctx.fillStyle = color;
    ctx.fillRect(((x % size) + size) % size, ((y % size) + size) % size, w, h);
  };
  // soft darker and lighter mossy patches
  for (let i = 0; i < 34; i++) {
    const x = Math.floor(hash(i, 1, 141) * size);
    const y = Math.floor(hash(i, 2, 141) * size);
    dot(x, y, 8, 3, '#274b3a');
    dot(x + 2, y + 3, 6, 2, '#274b3a');
  }
  for (let i = 0; i < 22; i++) {
    const x = Math.floor(hash(i, 3, 142) * size);
    const y = Math.floor(hash(i, 4, 142) * size);
    dot(x, y, 7, 2, '#34604a');
  }
  // fallen leaves: dull purple and amber specks
  const leaves = ['#5a3f56', '#6a5238', '#4a3650'];
  for (let i = 0; i < 26; i++) {
    const x = Math.floor(hash(i, 5, 143) * size);
    const y = Math.floor(hash(i, 6, 143) * size);
    const c = leaves[i % 3];
    dot(x, y, 3, 2, c);
    dot(x + 1, y + 1, 2, 1, c);
  }
  // blades with pale tips, and a few tiny glowing toadstools
  for (let i = 0; i < 70; i++) {
    const x = Math.floor(hash(i, 7, 144) * size);
    const y = Math.floor(hash(i, 8, 144) * size);
    dot(x, y, 1, 2, '#1f3e30');
    dot(x + 2, y + 1, 1, 2, '#1f3e30');
    dot(x + 1, y - 1, 1, 1, '#4f8a5c');
  }
  for (let i = 0; i < 9; i++) {
    const x = Math.floor(hash(i, 9, 145) * size);
    const y = Math.floor(hash(i, 10, 145) * size);
    const c = i % 3 === 0 ? '#ff9ad8' : i % 3 === 1 ? '#7ff0e0' : '#f0e0a0';
    dot(x - 1, y, 3, 1, c);
    dot(x, y - 1, 1, 1, c);
    dot(x, y + 1, 1, 2, '#e8dcc0');
  }
  texture.refresh();
}

/** A soft white dot the ambience tints and fades (drifting spores). */
function makeMote(scene: Phaser.Scene): void {
  const size = 16;
  const texture = scene.textures.createCanvas(FOREST_TEX.mote, size, size);
  if (!texture) return;
  const ctx = texture.getContext();
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.3, 'rgba(255,255,255,0.55)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  texture.refresh();
  texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
  texture.setSmoothPixelArt(false);
}

/** Transparent in the middle, dark teal at the edges: stretched over the screen to make the forest dim. */
function makeVignette(scene: Phaser.Scene): void {
  const size = 256;
  const texture = scene.textures.createCanvas(FOREST_TEX.vignette, size, size);
  if (!texture) return;
  const ctx = texture.getContext();
  const gradient = ctx.createRadialGradient(size / 2, size / 2, size * 0.14, size / 2, size / 2, size * 0.6);
  gradient.addColorStop(0, 'rgba(6,16,22,0)');
  gradient.addColorStop(0.5, 'rgba(6,16,26,0.42)');
  gradient.addColorStop(1, 'rgba(4,8,18,0.97)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  texture.refresh();
  texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
  texture.setSmoothPixelArt(false);
}

// ------------------------------------------------------------------ entry point

const PAINTERS: Record<string, () => Pix> = {
  mfTreeDark: paintTreeDark,
  mfTreeDarkB: paintTreeDarkB,
  mfMushroomRed: () => paintGiantMushroom(CAP_RED, '#fff4e0', false),
  mfMushroomBlue: () => paintGiantMushroom(CAP_BLUE, '#bff4ff', true),
  mfMushroomCluster: paintCluster,
  mfLog: paintLog,
  mfStump: paintStump,
  mfRockMossy: paintRockMossy,
  mfFern: paintFern,
  mfGlowFlowers: paintGlowFlowers,
  mfHollowTree: paintHollowTree,
  mfFairyRing: paintFairyRing,
  mfGlowPond: paintGlowPond,
  mfRuinedHut: paintRuinedHut,
  mfLanternShroom: paintLanternShroom,
};

const SHEET_PAINTERS: Record<string, (frame: number) => Pix> = {
  mon_mushroom_move_2f: paintMushroom,
  mon_bat_move_2f: paintBat,
  mon_wolf_move_2f: paintWolf,
  boss_mushroom_queen_move_2f: (frame) => paintQueen(frame, false),
  boss_mushroom_queen_cast_2f: (frame) => paintQueen(frame, true),
};

/**
 * Draws every map 2 picture that has no painted PNG loaded under its key. Called by RunScene before the HUD is
 * built, only when the stage needs it (the textures are shared, so a second run costs nothing).
 */
/**
 * The forest's monsters (wolves, bats, mushrooms) and their progress-bar icons. Zone stages of the meadow bring
 * wolves too (src/data/zones.ts), so these are drawn for every map; the forest's scenery only for the forest.
 */
export function makeForestMonsterArt(scene: Phaser.Scene): void {
  const textures = scene.textures;
  for (const sheet of FOREST_SHEETS) {
    if (textures.exists(sheet.key)) continue;
    const paint = SHEET_PAINTERS[sheet.key];
    toSheet(scene, sheet.key, sheet.cell, Array.from({ length: sheet.frames }, (_, i) => paint(i)));
  }
  makePixelTexture(scene, FOREST_TEX.iconMushroom, MUSHROOM_ICON, { o: '#3a1414', a: '#e0524a', b: '#fff2e0', c: '#f0e2c4', e: '#2a1a24' });
  makePixelTexture(scene, FOREST_TEX.iconBat, BAT_ICON, { o: '#1c1230', a: '#a07ad0', b: '#6a4a8e', e: '#ffe06a' });
  makePixelTexture(scene, FOREST_TEX.iconWolf, WOLF_ICON, { o: '#1c2030', a: '#9aa2b8', b: '#6a7288', e: '#ffd23a' });
}

export function makeForestArt(scene: Phaser.Scene, stage: StageDef): void {
  makeForestMonsterArt(scene);
  if (stage.id !== 'mushroomForest') return;
  const textures = scene.textures;
  for (const [kind, prop] of Object.entries(FOREST_PROPS) as [string, ForestProp][]) {
    if (!textures.exists(prop.key)) toTexture(scene, prop.key, PAINTERS[kind]());
  }
  // Codex's painted forest floor tiles (N5 tile_forest_a/b) when loaded, else the code-drawn floor.
  if (!textures.exists(FOREST_TEX.floor) && !makeGround(scene, 'forest', 1024, FOREST_TEX.floor)) makeForestFloor(scene);
  if (!textures.exists(FOREST_TEX.mote)) makeMote(scene);
  if (!textures.exists(FOREST_TEX.vignette)) makeVignette(scene);
}
