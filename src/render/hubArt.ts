import Phaser from 'phaser';
import type { HubPieceKind } from '../data/hub';

/**
 * Pixel art for the hub village, drawn in code until Codex paints the real buildings
 * (art/prompts/10-hub-village.md). Same rules as the props in docs/01-art-bible.md: seen from the
 * front and a little above, light from the top-left, a 1 px dark outline in a deep shade of the
 * piece's own colour, standing on the bottom row of the canvas. To swap in painted art, load an image
 * under the same texture key (hubKey) before makeHubArt runs; existing keys are left alone.
 */

export function hubKey(kind: HubPieceKind | 'bubble' | 'questMark' | 'arrow' | 'drop' | 'glow' | 'smoke'): string {
  return `hub-${kind}`;
}

/** Where smoke leaves each chimney, from the piece's foot point (src/scenes/HubScene.ts puffs it). */
export const CHIMNEY: Partial<Record<HubPieceKind, { x: number; y: number; big: boolean }>> = {
  smithy: { x: -72, y: -176, big: true },
  inn: { x: -63, y: -176, big: false },
  house: { x: 35, y: -156, big: false },
};
/** The lantern on a lamp post, from its foot point. */
export const LAMP_LIGHT = { x: 0, y: -63 };
/** The top bowl of the fountain, from its foot point (water drips from its rim). */
export const FOUNTAIN_BOWL = { x: 0, y: -94, rx: 29 };
/** The fountain's basin water, from its foot point (sparkles twinkle on it). */
export const FOUNTAIN_POOL = { x: 0, y: -50, rx: 78, ry: 20 };

// ------------------------------------------------------------------ colour helpers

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
/** Five tones from one base colour: outline, dark, base, light, highlight (warm light, cool shade). */
function ramp(base: string): Ramp {
  return {
    o: mix(base, '#120a16', 0.72),
    d: mix(base, '#1c1230', 0.32),
    m: base,
    l: mix(base, '#fff3d6', 0.24),
    h: mix(base, '#fff8e8', 0.5),
  };
}
const TONES = ['o', 'd', 'm', 'l', 'h'] as const;
function step(r: Ramp, tone: keyof Ramp, by: number): string {
  const i = Math.max(0, Math.min(4, TONES.indexOf(tone) + by));
  return r[TONES[i]];
}

const WOOD = ramp('#8a5a34');
const WOOD_DARK = ramp('#5e3c22');
const PLANK = ramp('#a8784a');
const PLASTER = ramp('#e6d5ab');
const STONE = ramp('#8c8a94');
const STONE_WARM = ramp('#9a8e80');
const MORTAR = '#5c5a66';
const ROOF_RED = ramp('#b8543c');
const ROOF_BLUE = ramp('#3f66a6');
const ROOF_PURPLE = ramp('#7d4aa6');
const ROOF_SLATE = ramp('#4e5062');
const ROOF_GREEN = ramp('#3f7d44');
const GLASS = ramp('#5e94bf');
const GOLD = ramp('#f2c14e');
const IRON = ramp('#55566a');
const CLOTH_RED = ramp('#c23a3a');
const CLOTH_PINK = ramp('#e07aa8');
const CREAM = ramp('#f0e4c4');
const STRAW = ramp('#d9b65e');
const LEAF = ramp('#4f9a3e');
const WATER = ramp('#4aa0d8');

/** A tiny 0..1 hash so textures get the same speckles every time. */
function hash(x: number, y: number, seed = 0): number {
  let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ------------------------------------------------------------------ painter

const packCache = new Map<string, number>();
function pack(hex: string): number {
  let value = packCache.get(hex);
  if (value === undefined) {
    const [r, g, b] = hexToRgb(hex);
    value = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
    packCache.set(hex, value);
  }
  return value;
}

/** Paints whole pixels into a buffer; `outline()` then rings the silhouette in a dark shade of each edge colour. */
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

  clear(x: number, y: number): void {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.buf[y * this.w + x] = 0;
  }

  has(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.w && y < this.h && this.buf[y * this.w + x] !== 0;
  }

  rect(x: number, y: number, w: number, h: number, c: string): void {
    for (let yy = Math.round(y); yy < Math.round(y + h); yy++) for (let xx = Math.round(x); xx < Math.round(x + w); xx++) this.set(xx, yy, c);
  }

  /** A box with a light top-left and a dark bottom-right edge. */
  bevel(x: number, y: number, w: number, h: number, r: Ramp, base: keyof Ramp = 'm'): void {
    this.rect(x, y, w, h, r[base]);
    this.rect(x, y, w, 1, step(r, base, 1));
    this.rect(x, y, 1, h, step(r, base, 1));
    this.rect(x, y + h - 1, w, 1, step(r, base, -1));
    this.rect(x + w - 1, y, 1, h, step(r, base, -1));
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

  line(x0: number, y0: number, x1: number, y1: number, c: string): void {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.set(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c);
  }

  /** Draws a text pixel map; characters not in the palette stay as they are. */
  map(x: number, y: number, rows: readonly string[], palette: Record<string, string>): void {
    rows.forEach((row, yy) => {
      for (let xx = 0; xx < row.length; xx++) {
        const c = palette[row[xx]];
        if (c) this.set(x + xx, y + yy, c);
      }
    });
  }

  /** Rings everything painted so far with a dark version of the neighbouring colour. */
  outline(): void {
    const { w, h, buf } = this;
    const out = buf.slice();
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (buf[y * w + x] !== 0) continue;
        let n = 0;
        if (x > 0 && buf[y * w + x - 1]) n = buf[y * w + x - 1];
        else if (x < w - 1 && buf[y * w + x + 1]) n = buf[y * w + x + 1];
        else if (y > 0 && buf[(y - 1) * w + x]) n = buf[(y - 1) * w + x];
        else if (y < h - 1 && buf[(y + 1) * w + x]) n = buf[(y + 1) * w + x];
        if (!n) continue;
        const r = n & 255;
        const g = (n >> 8) & 255;
        const b = (n >> 16) & 255;
        out[y * w + x] = ((255 << 24) | (Math.round(b * 0.3 + 14) << 16) | (Math.round(g * 0.26 + 8) << 8) | Math.round(r * 0.32 + 12)) >>> 0;
      }
    }
    buf.set(out);
  }

  toTexture(scene: Phaser.Scene, key: string): void {
    const texture = scene.textures.createCanvas(key, this.w, this.h);
    if (!texture) return;
    const image = new ImageData(this.w, this.h);
    image.data.set(new Uint8Array(this.buf.buffer));
    texture.getContext().putImageData(image, 0, 0);
    texture.refresh();
  }
}

// ------------------------------------------------------------------ building parts

/** A shingled roof slab, wider at the eaves than at the ridge. */
function roof(p: Pix, x: number, y: number, w: number, h: number, r: Ramp, inset = Math.round(h * 0.12), rowH = 6, tile = 8): void {
  for (let yy = 0; yy < h; yy++) {
    const ins = Math.round((1 - yy / (h - 1)) * inset);
    const span = w - ins * 2;
    for (let xx = ins; xx < w - ins; xx++) {
      const fx = (xx - ins) / span;
      let tone: keyof Ramp;
      if (yy < 3) {
        tone = yy === 0 ? 'l' : 'd';
      } else if (yy >= h - 2) {
        tone = yy === h - 1 ? 'o' : 'd';
      } else {
        const ry = yy - 3;
        const row = Math.floor(ry / rowH);
        const t = ry % rowH;
        const seam = (xx + (row % 2) * (tile / 2)) % tile;
        tone = t === rowH - 1 ? 'd' : t === 0 ? 'l' : 'm';
        if (seam === 0 && t !== 0) tone = 'd';
        // Round the bottom corners of each shingle.
        if (t === rowH - 2 && (seam === 1 || seam === tile - 1)) tone = 'd';
        if (hash(xx, yy, 3) < 0.04 && tone === 'm') tone = 'l';
      }
      let c = r[tone];
      if (fx < 0.1 && tone !== 'o') c = step(r, tone, 1);
      else if (fx > 0.9 && tone !== 'o') c = step(r, tone, -1);
      p.set(x + xx, y + yy, c);
    }
  }
}

/** A pointed (cone) roof: shingle rows that widen toward the bottom. */
function coneRoof(p: Pix, cx: number, top: number, halfW: number, h: number, r: Ramp): void {
  for (let yy = 0; yy < h; yy++) {
    const hw = Math.round(1 + (halfW - 1) * Math.pow(yy / (h - 1), 0.9));
    for (let xx = -hw; xx <= hw; xx++) {
      const fx = (xx + hw) / (hw * 2 + 1);
      const row = Math.floor(yy / 5);
      const t = yy % 5;
      const seam = (xx + 40 + (row % 2) * 3) % 6;
      let tone: keyof Ramp = t === 4 ? 'd' : t === 0 ? 'l' : 'm';
      if (seam === 0 && t !== 0) tone = 'd';
      if (yy >= h - 1) tone = 'o';
      let c = r[tone];
      if (fx < 0.3 && tone !== 'o') c = step(r, tone, 1);
      else if (fx > 0.78 && tone !== 'o') c = step(r, tone, -1);
      p.set(cx + xx, top + yy, c);
    }
  }
}

/** Stone bricks in staggered rows, each with a light top edge and a dark bottom-right. */
function bricks(p: Pix, x: number, y: number, w: number, h: number, r: Ramp = STONE, bw = 9, bh = 5): void {
  p.rect(x, y, w, h, MORTAR);
  for (let row = 0; row * bh < h; row++) {
    const offset = (row % 2) * Math.floor(bw / 2);
    for (let bx = -offset; bx < w; bx += bw) {
      const x0 = Math.max(0, bx + 1);
      const x1 = Math.min(w, bx + bw);
      const y0 = row * bh + 1;
      const y1 = Math.min(h, row * bh + bh);
      if (x1 <= x0 || y1 <= y0) continue;
      const roll = hash(bx + x, row + y, 7);
      const base: keyof Ramp = roll < 0.18 ? 'd' : roll > 0.85 ? 'l' : 'm';
      for (let yy = y0; yy < y1; yy++) {
        for (let xx = x0; xx < x1; xx++) {
          let tone: keyof Ramp = base;
          if (yy === y0) tone = TONES[Math.min(4, TONES.indexOf(base) + 1)];
          else if (yy === y1 - 1 || xx === x1 - 1) tone = TONES[Math.max(1, TONES.indexOf(base) - 1)];
          p.set(x + xx, y + yy, r[tone]);
        }
      }
    }
  }
}

/** Plaster between dark timber beams, with the shadow of the eaves along the top. */
function timberWall(p: Pix, x: number, y: number, w: number, h: number, beams: number[], plaster: Ramp = PLASTER): void {
  for (let yy = 0; yy < h; yy++) {
    for (let xx = 0; xx < w; xx++) {
      let c = plaster.m;
      if (hash(x + xx, y + yy, 11) < 0.05) c = plaster.d;
      else if (hash(x + xx, y + yy, 12) < 0.03) c = plaster.l;
      if (xx < 2) c = plaster.l;
      if (yy < 4) c = yy < 2 ? mix(plaster.d, '#3a2a3a', 0.35) : plaster.d;
      p.set(x + xx, y + yy, c);
    }
  }
  const beam = (bx: number, by: number, bw: number, bh: number) => {
    p.rect(bx, by, bw, bh, WOOD_DARK.m);
    p.rect(bx, by, 1, bh, WOOD_DARK.l);
    p.rect(bx + bw - 1, by, 1, bh, WOOD_DARK.d);
  };
  for (const bx of beams) beam(x + bx, y + 3, 4, h - 3);
  p.rect(x, y + 3, w, 3, WOOD_DARK.m);
  p.rect(x, y + 3, w, 1, WOOD_DARK.l);
  p.rect(x, y + h - 3, w, 3, WOOD_DARK.m);
  p.rect(x, y + h - 3, w, 1, WOOD_DARK.l);
}

/** A plank door with a rounded top, an iron ring and a stone step. */
function door(p: Pix, cx: number, bottom: number, w: number, h: number, r: Ramp = WOOD, double = false): void {
  const x = Math.round(cx - w / 2);
  const top = bottom - h;
  p.rect(x - 2, top - 2, w + 4, h + 2, WOOD_DARK.d);
  for (let yy = 0; yy < h; yy++) {
    for (let xx = 0; xx < w; xx++) {
      // round the top corners
      const cr = 4;
      if (yy < cr) {
        const dx = xx < cr ? cr - xx - 0.5 : xx >= w - cr ? xx - (w - cr) + 0.5 : 0;
        const dy = cr - yy - 0.5;
        if (dx * dx + dy * dy > cr * cr) continue;
      }
      let tone: keyof Ramp = xx % 5 === 4 ? 'd' : xx % 5 === 0 ? 'l' : 'm';
      if (yy < 3) tone = 'd';
      if (double && Math.abs(xx - w / 2 + 0.5) < 1) tone = 'o';
      p.set(x + xx, top + yy, r[tone]);
    }
  }
  // iron bands
  for (const by of [top + 8, bottom - 9]) p.rect(x, by, w, 2, IRON.m);
  if (double) {
    p.set(cx - 3, top + h / 2, GOLD.m);
    p.set(cx + 2, top + h / 2, GOLD.m);
  } else {
    p.rect(x + w - 6, top + Math.round(h / 2), 2, 2, GOLD.m);
  }
  p.rect(x - 3, bottom - 1, w + 6, 2, STONE.l);
}

interface WindowOptions {
  shutters?: Ramp;
  flowers?: boolean;
  round?: boolean;
}

/** A window with a cross frame, a glint on the glass, a sill, and optional shutters and flower box. */
function windowAt(p: Pix, x: number, y: number, w: number, h: number, opt: WindowOptions = {}): void {
  p.rect(x - 1, y - 1, w + 2, h + 2, WOOD_DARK.d);
  for (let yy = 0; yy < h; yy++) {
    for (let xx = 0; xx < w; xx++) {
      if (opt.round && yy < 3) {
        const d = Math.abs(xx - (w - 1) / 2);
        if (d > (w / 2) * Math.sqrt(1 - Math.pow((3 - yy) / 3.5, 2))) continue;
      }
      let c = GLASS.m;
      const diag = xx + yy;
      if (diag < 4 || (diag > 6 && diag < 8)) c = GLASS.h;
      else if (xx > w * 0.6 && yy > h * 0.55) c = GLASS.d;
      p.set(x + xx, y + yy, c);
    }
  }
  p.rect(x + Math.floor(w / 2) - 1, y, 2, h, WOOD_DARK.m);
  p.rect(x, y + Math.floor(h / 2) - 1, w, 2, WOOD_DARK.m);
  p.rect(x - 2, y + h + 1, w + 4, 2, WOOD.l);
  p.rect(x - 2, y + h + 3, w + 4, 1, WOOD.d);
  if (opt.shutters) {
    for (const sx of [x - 7, x + w + 1]) {
      p.rect(sx, y - 1, 6, h + 2, opt.shutters.m);
      p.rect(sx, y - 1, 1, h + 2, opt.shutters.l);
      for (let yy = y + 1; yy < y + h; yy += 3) p.rect(sx + 1, yy, 4, 1, opt.shutters.d);
    }
  }
  if (opt.flowers) {
    p.rect(x - 2, y + h + 4, w + 4, 4, WOOD.m);
    p.rect(x - 2, y + h + 4, w + 4, 1, WOOD.l);
    for (let xx = 0; xx < w + 4; xx += 2) {
      p.set(x - 2 + xx, y + h + 3, LEAF.m);
      p.set(x - 1 + xx, y + h + 2, LEAF.l);
      if (hash(xx, y, 5) < 0.45) p.set(x - 2 + xx, y + h + 2, hash(xx, y, 6) < 0.5 ? '#f05a7a' : '#ffd84a');
    }
  }
}

/** A chimney of bricks with a dark cap. */
function chimney(p: Pix, x: number, y: number, w: number, h: number): void {
  bricks(p, x, y + 3, w, h - 3, STONE_WARM, 5, 4);
  p.rect(x - 1, y, w + 2, 4, STONE.d);
  p.rect(x - 1, y, w + 2, 1, STONE.l);
  p.rect(x + 1, y, w - 2, 1, '#2a2228');
}

/** A sun emblem (our own symbol, docs/01-art-bible.md): a gold disc with eight rays. */
function sun(p: Pix, cx: number, cy: number, r: number, ray: number): void {
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    for (let d = r; d <= r + ray; d++) {
      const x = cx + Math.cos(a) * d;
      const y = cy + Math.sin(a) * d;
      p.set(x, y, i % 2 === 0 ? GOLD.l : GOLD.m);
      if (i % 2 === 0 && d < r + ray - 1) p.set(x + (Math.abs(Math.cos(a)) > 0.5 ? 0 : 1), y + (Math.abs(Math.cos(a)) > 0.5 ? 1 : 0), GOLD.m);
    }
  }
  p.ellipse(cx, cy, r, r, (_x, _y, u, v) => (u + v < -0.7 ? GOLD.h : u + v > 0.6 ? GOLD.d : GOLD.m));
}

const ICONS = {
  potion: { rows: ['..oo..', '..aa..', '.oaao.', 'oaabbo', 'obbbbo', 'obbcbo', '.oooo.'], pal: { o: '#3a1020', a: '#fde0e6', b: '#e0405a', c: '#ff8aa0' } },
  anvil: { rows: ['ooooooooo', 'oaaaaaaao', '.oaaaaao.', '...oao...', '..oaaao..', '.ooooooo.'], pal: { o: '#1e1e28', a: '#9a9cb0' } },
  coin: { rows: ['..ooo..', '.oaaao.', 'oaabaao', 'oabbbao', 'oaabaao', '.oaaao.', '..ooo..'], pal: { o: '#5a3a08', a: '#f2c14e', b: '#fff1a8' } },
  moon: { rows: ['..ooo.', '.oaao.', 'oaao..', 'oao...', 'oaao..', '.oaaoo', '..ooo.'], pal: { o: '#2a2a50', a: '#ffe58a' } },
  sword: { rows: ['....o', '...oa', '..oa.', 'ooa..', '.bo..', 'b.o..'], pal: { o: '#2a2a3a', a: '#e8ecf4', b: '#8a5a34' } },
} as const;

/** A wooden sign hanging from an iron arm, with an icon painted on it. */
function hangSign(p: Pix, x: number, y: number, icon: keyof typeof ICONS): void {
  p.rect(x, y, 14, 2, IRON.d);
  p.set(x + 13, y - 1, IRON.d);
  p.set(x + 3, y + 2, IRON.m);
  p.set(x + 10, y + 2, IRON.m);
  p.bevel(x, y + 3, 14, 12, PLANK);
  const def = ICONS[icon];
  const iw = def.rows[0].length;
  p.map(x + Math.floor((14 - iw) / 2), y + 3 + Math.floor((12 - def.rows.length) / 2), def.rows, def.pal);
}

/** A cloth banner with a gold sun and a forked tail. */
function banner(p: Pix, x: number, y: number, w: number, h: number, cloth: Ramp): void {
  p.rect(x - 2, y - 2, w + 4, 2, WOOD_DARK.m);
  for (let yy = 0; yy < h; yy++) {
    for (let xx = 0; xx < w; xx++) {
      const tail = yy - (h - 5);
      if (tail > 0 && Math.abs(xx - (w - 1) / 2) < tail) continue;
      let c = cloth.m;
      if (xx === 0) c = cloth.l;
      else if (xx === w - 1) c = cloth.d;
      if (xx === 1 || xx === w - 2) c = GOLD.d;
      p.set(x + xx, y + yy, c);
    }
  }
  sun(p, x + Math.floor(w / 2), y + 10, 3, 2);
}

// ------------------------------------------------------------------ buildings

function house(roofR: Ramp, shutters: Ramp): Pix {
  const p = new Pix(152, 160);
  chimney(p, 104, 4, 14, 36);
  roof(p, 4, 16, 144, 82, roofR, 10);
  // attic window
  windowAt(p, 70, 46, 12, 12, { round: true });
  bricks(p, 17, 146, 118, 13, STONE, 9, 5);
  timberWall(p, 17, 98, 118, 48, [0, 40, 74, 114]);
  door(p, 57, 159, 22, 34);
  windowAt(p, 27, 110, 16, 16, { shutters });
  windowAt(p, 92, 110, 16, 16, { shutters, flowers: true });
  p.outline();
  return p;
}

function inn(): Pix {
  const p = new Pix(206, 178);
  chimney(p, 32, 2, 16, 40);
  roof(p, 4, 14, 198, 92, ROOF_GREEN, 12);
  windowAt(p, 60, 50, 14, 14, { round: true });
  windowAt(p, 132, 50, 14, 14, { round: true });
  bricks(p, 18, 164, 170, 13, STONE, 9, 5);
  timberWall(p, 18, 106, 170, 58, [0, 46, 80, 120, 166]);
  door(p, 103, 177, 26, 38);
  windowAt(p, 30, 120, 16, 18, { flowers: true });
  windowAt(p, 58, 120, 16, 18);
  windowAt(p, 134, 120, 16, 18);
  windowAt(p, 160, 120, 16, 18, { flowers: true });
  hangSign(p, 118, 110, 'moon');
  p.outline();
  return p;
}

function potionShop(): Pix {
  const p = new Pix(164, 176);
  // a thin stove pipe with a little cap
  p.rect(118, 6, 6, 30, IRON.m);
  p.rect(118, 6, 1, 30, IRON.l);
  p.rect(116, 3, 10, 4, IRON.d);
  roof(p, 4, 14, 156, 92, ROOF_PURPLE, 11);
  windowAt(p, 76, 48, 12, 12, { round: true });
  bricks(p, 18, 164, 128, 11, STONE, 9, 5);
  timberWall(p, 18, 106, 128, 58, [0, 58, 124], ramp('#e3d7b8'));
  // the display window: shelves of coloured bottles
  const wx = 26;
  const wy = 116;
  p.rect(wx - 2, wy - 2, 38, 32, WOOD_DARK.d);
  p.rect(wx, wy, 34, 28, '#2c2a44');
  const bottle = ['#e0405a', '#4ab0e8', '#5ed36a', '#f2c14e', '#b070e0'];
  for (const [row, sy] of [[0, wy + 12], [1, wy + 25]] as const) {
    p.rect(wx, sy, 34, 2, WOOD.m);
    for (let i = 0; i < 6; i++) {
      const bx = wx + 2 + i * 5 + (row % 2);
      const c = bottle[(i + row * 2) % bottle.length];
      p.rect(bx + 1, sy - 2, 2, 1, '#d8d0c0');
      p.rect(bx, sy - 7 + (i % 2), 4, 5 - (i % 2), c);
      p.set(bx, sy - 7 + (i % 2), '#ffffff');
    }
  }
  p.rect(wx, wy, 1, 28, GLASS.h);
  p.rect(wx - 3, wy + 29, 40, 2, WOOD.l);
  door(p, 96, 175, 22, 34, ramp('#6a4a8a'));
  windowAt(p, 122, 120, 14, 16, { flowers: true });
  hangSign(p, 108, 112, 'potion');
  p.outline();
  return p;
}

function smithy(): Pix {
  const p = new Pix(214, 178);
  chimney(p, 22, 2, 26, 64);
  roof(p, 4, 30, 206, 74, ROOF_SLATE, 10, 5, 7);
  bricks(p, 16, 104, 182, 73, STONE, 10, 6);
  // the forge: an arch glowing orange inside
  const fx = 130;
  const fw = 56;
  const ftop = 120;
  for (let yy = ftop; yy < 176; yy++) {
    for (let xx = 0; xx < fw; xx++) {
      const d = Math.abs(xx - (fw - 1) / 2);
      if (yy < ftop + 12 && d > (fw / 2) * Math.sqrt(1 - Math.pow((ftop + 12 - yy) / 13, 2))) continue;
      const heat = Math.max(0, (yy - 140) / 36) * (1 - d / (fw / 2)) + hash(xx, yy, 9) * 0.15;
      const c = heat > 0.75 ? '#fff0a0' : heat > 0.5 ? '#ffb347' : heat > 0.28 ? '#e0602c' : heat > 0.12 ? '#6a2a24' : '#2a1c22';
      p.set(fx + xx, yy, c);
    }
  }
  // arch stones
  for (let xx = -2; xx < fw + 2; xx++) {
    const d = Math.abs(xx - (fw - 1) / 2);
    const top = ftop + 12 - 13 * Math.sqrt(Math.max(0, 1 - Math.pow(d / (fw / 2 + 2), 2)));
    p.set(fx + xx, top - 1, STONE.h);
    p.set(fx + xx, top - 2, STONE.l);
  }
  // coals and an iron grate
  for (let xx = 4; xx < fw - 4; xx += 3) p.rect(fx + xx, 168, 2, 2, hash(xx, 1, 2) < 0.5 ? '#ff7a2f' : '#3a2a2a');
  p.rect(fx + 2, 171, fw - 4, 2, IRON.d);
  door(p, 82, 177, 24, 36, WOOD_DARK);
  windowAt(p, 30, 120, 16, 14);
  hangSign(p, 100, 112, 'anvil');
  p.outline();
  return p;
}

function guildHall(): Pix {
  const p = new Pix(270, 218);
  roof(p, 4, 46, 262, 92, ROOF_BLUE, 12);
  // the front tower with a pointed roof and a sun window
  const tx = 97;
  const tw = 76;
  coneRoof(p, 135, 0, 44, 46, ROOF_BLUE);
  timberWall(p, tx, 44, tw, 94, [0, tw - 4]);
  p.ellipse(135, 82, 13, 13, (_x, _y, u, v) => (u * u + v * v > 0.72 ? WOOD_DARK.d : u + v < -0.6 ? GLASS.l : GLASS.m));
  sun(p, 135, 82, 4, 3);
  windowAt(p, 127, 108, 16, 18);
  bricks(p, 18, 198, 234, 19, STONE, 10, 6);
  timberWall(p, 18, 138, 234, 60, [0, 48, 92, 138, 182, 230]);
  door(p, 135, 217, 40, 44, WOOD, true);
  // gold studs over the door
  for (let xx = 117; xx <= 153; xx += 6) p.set(xx, 171, GOLD.l);
  windowAt(p, 30, 152, 16, 20, { shutters: ROOF_BLUE });
  windowAt(p, 66, 152, 16, 20, { shutters: ROOF_BLUE });
  windowAt(p, 188, 152, 16, 20, { shutters: ROOF_BLUE });
  windowAt(p, 224, 152, 16, 20, { shutters: ROOF_BLUE });
  banner(p, 100, 146, 10, 34, CLOTH_RED);
  banner(p, 160, 146, 10, 34, CLOTH_RED);
  hangSign(p, 176, 186, 'sword');
  p.outline();
  return p;
}

function gate(): Pix {
  const p = new Pix(244, 214);
  const towers = [6, 174];
  const tw = 64;
  for (const tx of towers) {
    coneRoof(p, tx + tw / 2, 6, 38, 54, ROOF_BLUE);
    bricks(p, tx, 66, tw, 147, STONE, 10, 6);
    // battlement under the roof
    p.rect(tx - 2, 60, tw + 4, 7, STONE.d);
    p.rect(tx - 2, 60, tw + 4, 1, STONE.l);
    // a lit window and an arrow slit
    windowAt(p, tx + tw / 2 - 6, 90, 12, 14, { round: true });
    p.rect(tx + tw / 2 - 1, 128, 3, 14, '#1e1a24');
  }
  // gold sun finials
  for (const tx of towers) sun(p, tx + tw / 2, 6, 2, 2);
  // the bridge over the passage, with an arch and merlons
  const bx = 70;
  const bw = 104;
  bricks(p, bx, 80, bw, 52, STONE, 10, 6);
  for (let xx = 0; xx < bw; xx += 12) {
    p.rect(bx + xx, 72, 8, 8, STONE.m);
    p.rect(bx + xx, 72, 8, 1, STONE.l);
    p.rect(bx + xx + 7, 72, 1, 8, STONE.d);
  }
  const archTop = (xx: number) => 110 + 22 * (1 - Math.sqrt(Math.max(0, 1 - Math.pow((xx - bw / 2) / (bw / 2), 2))));
  for (let xx = 0; xx < bw; xx++) {
    const top = Math.round(archTop(xx));
    for (let yy = top; yy < 132; yy++) p.clear(bx + xx, yy);
    p.set(bx + xx, top - 1, STONE.h);
    p.set(bx + xx, top - 2, STONE.l);
  }
  // open door leaves folded against the towers
  for (const [lx, flip] of [[bx, false], [bx + bw - 6, true]] as const) {
    for (let yy = 136; yy < 213; yy++) {
      for (let xx = 0; xx < 6; xx++) p.set(lx + xx, yy, (flip ? xx === 5 : xx === 0) ? WOOD.l : xx % 3 === 2 ? WOOD.d : WOOD.m);
    }
    p.rect(lx, 146, 6, 2, IRON.m);
    p.rect(lx, 196, 6, 2, IRON.m);
  }
  banner(p, bx + bw / 2 - 6, 116, 12, 34, CLOTH_RED);
  p.outline();
  return p;
}

function wardrobeTent(): Pix {
  const p = new Pix(140, 128);
  const cx = 70;
  // inside, seen through the open front
  p.rect(30, 56, 80, 71, '#3a2a4e');
  // a standing mirror and a clothes rack
  p.rect(43, 66, 20, 50, GOLD.d);
  p.ellipse(53, 90, 8, 22, (_x, _y, u, v) => (u + v < -0.5 ? GLASS.h : u > 0.4 ? GLASS.d : GLASS.l));
  p.rect(48, 114, 10, 4, GOLD.m);
  p.rect(70, 70, 30, 2, IRON.l);
  p.rect(70, 70, 2, 54, IRON.m);
  p.rect(98, 70, 2, 54, IRON.m);
  const clothes = [CLOTH_RED, ramp('#4a7ad8'), ramp('#f2c14e')];
  clothes.forEach((r, i) => {
    const x = 74 + i * 8;
    p.rect(x + 2, 72, 2, 3, IRON.l);
    p.rect(x, 75, 7, 24 - i * 3, r.m);
    p.rect(x, 75, 1, 24 - i * 3, r.l);
    p.rect(x + 6, 75, 1, 24 - i * 3, r.d);
  });
  // the striped roof, peaked in the middle
  for (let yy = 8; yy < 54; yy++) {
    const hw = Math.round(6 + ((yy - 8) / 46) * 62);
    for (let xx = -hw; xx <= hw; xx++) {
      const stripe = Math.floor(((xx / hw + 1) / 2) * 9) % 2;
      const r = stripe ? CLOTH_PINK : CREAM;
      let c = r.m;
      if (xx < -hw + 2) c = r.l;
      else if (xx > hw - 2) c = r.d;
      p.set(cx + xx, yy, c);
    }
  }
  // scalloped valance with a gold trim
  for (let xx = -68; xx <= 68; xx++) {
    const drop = 4 - Math.abs(((xx + 68) % 12) - 6) * 0.6;
    for (let yy = 54; yy < 58 + drop; yy++) p.set(cx + xx, yy, yy === 54 ? GOLD.m : CLOTH_PINK.m);
  }
  // curtains drawn back on each side
  for (const [x0, w, side] of [[6, 26, -1], [108, 26, 1]] as const) {
    for (let yy = 58; yy < 127; yy++) {
      const pull = side < 0 ? Math.round((1 - (yy - 58) / 69) * 4) : 0;
      const pullR = side > 0 ? Math.round((1 - (yy - 58) / 69) * 4) : 0;
      for (let xx = pull; xx < w - pullR; xx++) {
        const fold = (xx + Math.floor(yy / 9)) % 6;
        p.set(x0 + xx, yy, fold === 0 ? CLOTH_PINK.d : fold === 1 ? CLOTH_PINK.l : CLOTH_PINK.m);
      }
    }
    p.rect(x0 + (side < 0 ? w - 3 : 0), 92, 3, 3, GOLD.m);
  }
  sun(p, cx, 6, 2, 2);
  p.outline();
  return p;
}

type StallGoods = 'fruit' | 'potions' | 'cloth';
function stall(awning: Ramp, goods: StallGoods): Pix {
  const p = new Pix(106, 88);
  // posts
  for (const x of [8, 94]) {
    p.rect(x, 22, 4, 66, WOOD_DARK.m);
    p.rect(x, 22, 1, 66, WOOD_DARK.l);
  }
  // counter
  p.rect(4, 62, 98, 25, WOOD.m);
  for (let yy = 66; yy < 87; yy += 6) p.rect(4, yy, 98, 1, WOOD.d);
  p.rect(4, 62, 98, 1, WOOD.l);
  p.rect(2, 57, 102, 5, PLANK.l);
  p.rect(2, 61, 102, 1, PLANK.d);
  // goods on the counter
  for (let i = 0; i < 12; i++) {
    const gx = 8 + i * 8;
    if (goods === 'fruit') {
      const c = i % 3 === 0 ? ramp('#e04a3a') : i % 3 === 1 ? ramp('#f29a2e') : ramp('#7cc243');
      p.ellipse(gx + 3, 54, 3.4, 3.2, (_x, _y, u, v) => (u + v < -0.5 ? c.h : u + v > 0.6 ? c.d : c.m));
      if (i % 2 === 0) p.ellipse(gx + 7, 51, 3.2, 3, (_x, _y, u, v) => (u + v < -0.5 ? c.h : c.m));
    } else if (goods === 'potions') {
      const c = ['#e0405a', '#4ab0e8', '#5ed36a', '#f2c14e'][i % 4];
      p.rect(gx + 1, 48, 4, 9, c);
      p.rect(gx + 2, 46, 2, 2, '#d8d0c0');
      p.set(gx + 1, 49, '#ffffff');
    } else {
      const c = [ramp('#4a7ad8'), ramp('#e07aa8'), ramp('#f2c14e')][i % 3];
      p.rect(gx, 50, 7, 7, c.m);
      p.rect(gx, 50, 7, 1, c.l);
      p.rect(gx + 6, 50, 1, 7, c.d);
    }
  }
  // striped awning with a scalloped edge
  for (let yy = 6; yy < 34; yy++) {
    const ins = Math.round(((34 - yy) / 28) * 8);
    for (let xx = 2 + ins; xx < 104 - ins; xx++) {
      const stripe = Math.floor((xx - 2) / 10) % 2;
      const r = stripe ? CREAM : awning;
      let c = yy < 9 ? r.l : r.m;
      if (yy > 28) c = r.d;
      p.set(xx, yy, c);
    }
  }
  for (let xx = 2; xx < 104; xx++) {
    const k = (xx - 2) % 10;
    const drop = Math.round(Math.sqrt(Math.max(0, 25 - (k - 4.5) * (k - 4.5))) * 0.9);
    const stripe = Math.floor((xx - 2) / 10) % 2;
    for (let yy = 34; yy < 34 + drop; yy++) p.set(xx, yy, (stripe ? CREAM : awning).d);
  }
  p.outline();
  return p;
}

function questBoard(): Pix {
  const p = new Pix(80, 92);
  for (const x of [10, 64]) {
    p.rect(x, 14, 6, 77, WOOD_DARK.m);
    p.rect(x, 14, 1, 77, WOOD_DARK.l);
  }
  roof(p, 2, 4, 76, 16, ramp('#8a5034'), 4, 5, 6);
  p.bevel(7, 22, 66, 44, PLANK);
  for (let yy = 30; yy < 66; yy += 8) p.rect(8, yy, 64, 1, PLANK.d);
  const notes: [number, number, boolean][] = [[12, 27, false], [27, 25, true], [44, 28, false], [58, 26, false], [17, 45, false], [36, 46, false], [53, 45, true]];
  for (const [nx, ny, urgent] of notes) {
    p.rect(nx, ny, 11, 14, CREAM.m);
    p.rect(nx, ny, 11, 1, CREAM.h);
    p.rect(nx + 10, ny, 1, 14, CREAM.d);
    for (let ly = ny + 4; ly < ny + 12; ly += 3) p.rect(nx + 2, ly, 7, 1, '#9a8a70');
    p.set(nx + 5, ny + 1, urgent ? '#e0405a' : '#4a7ad8');
    if (urgent) {
      p.rect(nx + 5, ny + 4, 1, 5, '#e0405a');
      p.set(nx + 5, ny + 11, '#e0405a');
    }
  }
  p.outline();
  return p;
}

function marketBoard(): Pix {
  const p = new Pix(92, 100);
  for (const x of [10, 76]) {
    p.rect(x, 16, 6, 83, WOOD_DARK.m);
    p.rect(x, 16, 1, 83, WOOD_DARK.l);
  }
  // striped mini awning
  for (let yy = 4; yy < 18; yy++) {
    const ins = Math.round(((18 - yy) / 14) * 5);
    for (let xx = 2 + ins; xx < 90 - ins; xx++) {
      const r = Math.floor((xx - 2) / 8) % 2 ? CREAM : CLOTH_RED;
      p.set(xx, yy, yy < 6 ? r.l : yy > 15 ? r.d : r.m);
    }
  }
  p.bevel(6, 22, 80, 54, PLANK);
  // a big coin up top, then listings
  p.ellipse(46, 34, 9, 9, (_x, _y, u, v) => (u * u + v * v > 0.7 ? GOLD.d : u + v < -0.5 ? GOLD.h : GOLD.m));
  p.rect(45, 29, 2, 10, GOLD.d);
  p.rect(43, 30, 6, 1, GOLD.d);
  p.rect(43, 37, 6, 1, GOLD.d);
  for (const [nx, ny] of [[12, 48], [28, 50], [52, 48], [68, 50], [20, 60], [60, 61]] as const) {
    p.rect(nx, ny, 12, 12, CREAM.m);
    p.rect(nx, ny, 12, 1, CREAM.h);
    p.rect(nx + 2, ny + 3, 5, 5, ['#4a7ad8', '#e0405a', '#5ed36a', '#f2c14e'][(nx + ny) % 4]);
    p.rect(nx + 8, ny + 4, 2, 1, GOLD.d);
    p.rect(nx + 8, ny + 7, 2, 1, GOLD.d);
  }
  p.outline();
  return p;
}

function fountain(): Pix {
  const p = new Pix(190, 162);
  const cx = 95;
  const top = 112;
  const rx = 88;
  const ry = 28;
  const wall = 18;
  // basin wall (front half)
  for (let xx = -rx; xx <= rx; xx++) {
    const yEdge = top + ry * Math.sqrt(Math.max(0, 1 - Math.pow(xx / rx, 2)));
    for (let yy = Math.round(top); yy < Math.round(yEdge + wall); yy++) {
      const row = Math.floor((yy - yEdge + 40) / 6);
      const seam = (xx + 200 + (row % 2) * 5) % 10 === 0;
      const t = Math.round(yy - yEdge + 40) % 6;
      let c = t === 0 ? MORTAR : seam ? MORTAR : t === 1 ? STONE.l : STONE.m;
      if (xx > rx * 0.55) c = c === STONE.m ? STONE.d : c;
      if (xx < -rx * 0.7 && c === STONE.m) c = STONE.l;
      p.set(cx + xx, yy, c);
    }
  }
  // rim and water
  p.ellipse(cx, top, rx, ry, (_x, _y, u, v) => {
    const inner = (u * rx) ** 2 / (rx - 8) ** 2 + (v * ry) ** 2 / (ry - 6) ** 2;
    if (inner > 1) return u + v < -0.4 ? STONE.h : u + v > 0.5 ? STONE.d : STONE.l;
    const ripple = Math.sin((u * u + v * v * 3) * 18) > 0.75;
    if (ripple) return WATER.l;
    return v < -0.3 ? WATER.d : WATER.m;
  });
  // the column
  for (let yy = 56; yy < top + 4; yy++) {
    for (let xx = -8; xx <= 8; xx++) p.set(cx + xx, yy, xx < -5 ? STONE.l : xx > 4 ? STONE.d : STONE.m);
  }
  for (const ry0 of [74, 92]) p.rect(cx - 9, ry0, 19, 2, STONE.d);
  // upper bowl
  p.ellipse(cx, 70, 30, 9, (_x, _y, _u, v) => (v > 0.2 ? STONE.d : STONE.m));
  p.ellipse(cx, 66, 30, 8, (_x, _y, u, v) => (u * u * 1.2 + v * v * 1.4 > 1 ? STONE.l : WATER.l));
  // water falling from the bowl into the basin
  for (const side of [-1, 1]) {
    for (let yy = 70; yy < top - 4; yy++) {
      const x = cx + side * (28 + Math.round((yy - 70) * 0.12));
      p.set(x, yy, WATER.h);
      p.set(x + side, yy, WATER.l);
    }
  }
  // pedestal and the gold sun on top
  p.rect(cx - 5, 40, 11, 18, STONE.m);
  p.rect(cx - 5, 40, 2, 18, STONE.l);
  p.rect(cx + 4, 40, 2, 18, STONE.d);
  sun(p, cx, 24, 9, 6);
  p.outline();
  return p;
}

// ------------------------------------------------------------------ town props

function wallH(): Pix {
  const p = new Pix(64, 56);
  for (let i = 0; i < 8; i++) {
    const x = i * 8;
    const lean = hash(i, 1, 4) < 0.5 ? 0 : 1;
    for (let yy = 2 + lean; yy < 55; yy++) {
      const point = yy - 2 - lean;
      for (let xx = 0; xx < 8; xx++) {
        if (point < 6 && Math.abs(xx - 3.5) > point * 0.75 + 0.5) continue;
        const c = xx === 0 ? WOOD.l : xx === 7 ? WOOD.o : xx === 6 ? WOOD.d : WOOD.m;
        p.set(x + xx, yy, hash(x + xx, yy, 2) < 0.06 ? WOOD.d : c);
      }
    }
  }
  for (const by of [18, 40]) {
    p.rect(0, by, 64, 4, WOOD_DARK.m);
    p.rect(0, by, 64, 1, WOOD_DARK.l);
    p.rect(0, by + 3, 64, 1, WOOD_DARK.d);
  }
  p.rect(0, 54, 64, 2, '#3a2a1c');
  p.outline();
  return p;
}

function wallPost(): Pix {
  const p = new Pix(14, 56);
  for (let yy = 2; yy < 55; yy++) {
    const point = yy - 2;
    for (let xx = 0; xx < 10; xx++) {
      if (point < 7 && Math.abs(xx - 4.5) > point * 0.75 + 0.5) continue;
      p.set(2 + xx, yy, xx < 2 ? WOOD.l : xx > 7 ? WOOD.d : WOOD.m);
    }
  }
  p.rect(2, 20, 10, 3, WOOD_DARK.m);
  p.rect(2, 42, 10, 3, WOOD_DARK.m);
  p.outline();
  return p;
}

function lamp(): Pix {
  const p = new Pix(20, 74);
  p.rect(8, 20, 4, 50, IRON.m);
  p.rect(8, 20, 1, 50, IRON.l);
  p.rect(6, 66, 8, 7, IRON.d);
  p.rect(6, 66, 8, 1, IRON.l);
  // lantern
  p.rect(5, 2, 10, 3, IRON.d);
  p.rect(7, 0, 6, 2, IRON.d);
  p.rect(5, 5, 10, 12, '#ffd36a');
  p.rect(6, 6, 3, 9, '#fff6c8');
  p.rect(12, 6, 2, 10, '#e8a43a');
  p.rect(9, 5, 2, 12, IRON.m);
  p.rect(4, 17, 12, 3, IRON.d);
  p.outline();
  return p;
}

function bench(): Pix {
  const p = new Pix(46, 28);
  p.rect(3, 3, 40, 3, WOOD.m);
  p.rect(3, 3, 40, 1, WOOD.l);
  p.rect(3, 7, 40, 3, WOOD.m);
  p.rect(3, 7, 40, 1, WOOD.l);
  for (const x of [6, 38]) p.rect(x, 3, 2, 22, IRON.m);
  p.rect(2, 13, 42, 4, PLANK.l);
  p.rect(2, 16, 42, 2, WOOD.d);
  p.outline();
  return p;
}

function planter(): Pix {
  const p = new Pix(42, 26);
  for (let x = 3; x < 39; x += 3) {
    p.ellipse(x + 1, 10 + (x % 2), 3, 4, (_x, _y, u, v) => (u + v < -0.4 ? LEAF.l : LEAF.m));
  }
  for (let x = 4; x < 38; x += 5) p.rect(x, 5 + (x % 3), 2, 2, ['#f05a7a', '#ffd84a', '#ffffff', '#b070e0'][x % 4]);
  p.rect(2, 13, 38, 12, WOOD.m);
  p.rect(2, 13, 38, 2, WOOD.l);
  for (let x = 2; x < 40; x += 9) p.rect(x, 15, 1, 10, WOOD.d);
  p.outline();
  return p;
}

function dummy(): Pix {
  const p = new Pix(32, 50);
  p.rect(14, 28, 4, 21, WOOD_DARK.m);
  p.rect(4, 20, 24, 3, WOOD_DARK.m);
  p.ellipse(16, 24, 8, 11, (_x, _y, u, v) => (u + v < -0.5 ? STRAW.h : u > 0.5 ? STRAW.d : STRAW.m));
  for (const y of [18, 29]) p.rect(9, y, 15, 2, WOOD.d);
  p.ellipse(16, 8, 6, 6, (_x, _y, u, v) => (u + v < -0.5 ? STRAW.h : u > 0.4 ? STRAW.d : STRAW.m));
  p.ellipse(16, 24, 3, 3, (_x, _y, u, v) => (u * u + v * v > 0.45 ? '#e0405a' : '#fff0f0'));
  p.outline();
  return p;
}

function anvil(): Pix {
  const p = new Pix(34, 24);
  p.rect(8, 13, 18, 10, WOOD.m);
  p.rect(8, 13, 18, 2, WOOD.l);
  p.rect(24, 13, 2, 10, WOOD.d);
  p.rect(2, 3, 28, 4, IRON.m);
  p.rect(2, 3, 28, 1, IRON.h);
  p.rect(0, 4, 3, 2, IRON.m);
  p.rect(11, 7, 12, 3, IRON.d);
  p.rect(9, 10, 16, 3, IRON.m);
  p.outline();
  return p;
}

function weaponRack(): Pix {
  const p = new Pix(46, 44);
  // sword
  p.rect(12, 2, 3, 26, '#dfe4ee');
  p.rect(12, 2, 1, 26, '#ffffff');
  p.rect(9, 28, 9, 2, GOLD.m);
  p.rect(12, 30, 3, 8, WOOD_DARK.m);
  // spear
  p.rect(23, 6, 2, 36, WOOD.m);
  p.rect(22, 1, 4, 6, '#dfe4ee');
  // staff with a blue gem
  p.rect(32, 8, 2, 34, WOOD_DARK.l);
  p.ellipse(33, 6, 3, 3, (_x, _y, u, v) => (u + v < -0.3 ? '#bfe9ff' : '#4a8ad8'));
  for (const x of [4, 38]) p.rect(x, 10, 4, 33, WOOD.m);
  p.rect(4, 12, 38, 3, WOOD.l);
  p.rect(4, 32, 38, 3, WOOD.m);
  p.outline();
  return p;
}

function well(): Pix {
  const p = new Pix(62, 78);
  // roof and posts
  for (const x of [8, 50]) p.rect(x, 18, 4, 34, WOOD_DARK.m);
  roof(p, 2, 4, 58, 18, ROOF_RED, 4, 5, 6);
  p.rect(10, 26, 42, 2, WOOD_DARK.d);
  p.rect(30, 28, 1, 8, '#c8b088');
  p.rect(27, 36, 7, 6, WOOD.m);
  p.rect(27, 36, 7, 1, IRON.l);
  // stone ring
  const cy = 52;
  for (let xx = -25; xx <= 25; xx++) {
    const yEdge = cy + 9 * Math.sqrt(Math.max(0, 1 - Math.pow(xx / 25, 2)));
    for (let yy = cy; yy < yEdge + 16; yy++) {
      const t = Math.round(yy - yEdge + 30) % 5;
      const seam = (xx + 100 + (Math.floor((yy - yEdge + 30) / 5) % 2) * 3) % 7 === 0;
      p.set(31 + xx, yy, t === 0 || seam ? MORTAR : xx > 14 ? STONE.d : t === 1 ? STONE.l : STONE.m);
    }
  }
  p.ellipse(31, cy, 25, 9, (_x, _y, u, v) => ((u * 25) ** 2 / 400 + (v * 9) ** 2 / 25 > 1 ? (u + v < -0.3 ? STONE.h : STONE.l) : '#1e3048'));
  p.outline();
  return p;
}

function signpost(): Pix {
  const p = new Pix(38, 54);
  p.rect(17, 10, 4, 43, WOOD_DARK.m);
  p.rect(17, 10, 1, 43, WOOD_DARK.l);
  // an arrow board pointing up the road
  for (let yy = 4; yy < 18; yy++) {
    const tip = Math.min(10, yy - 2);
    for (let xx = 0; xx < 26; xx++) {
      if (yy < 12 && Math.abs(xx - 12.5) > tip + 2) continue;
      p.set(6 + xx, yy, yy === 4 || xx === 0 ? PLANK.l : xx === 25 || yy === 17 ? PLANK.d : PLANK.m);
    }
  }
  p.rect(18, 8, 2, 7, WOOD_DARK.d);
  p.rect(16, 10, 6, 1, WOOD_DARK.d);
  p.outline();
  return p;
}

function hay(): Pix {
  const p = new Pix(36, 28);
  for (let yy = 4; yy < 27; yy++) {
    for (let xx = 2; xx < 34; xx++) {
      const corner = (xx < 4 || xx > 31) && (yy < 6 || yy > 24);
      if (corner) continue;
      let c = (yy + Math.floor(hash(xx, 0, 3) * 3)) % 4 === 0 ? STRAW.d : STRAW.m;
      if (yy < 8) c = STRAW.l;
      if (xx > 29) c = STRAW.d;
      p.set(xx, yy, c);
    }
  }
  for (const x of [10, 24]) p.rect(x, 4, 2, 23, WOOD.d);
  p.outline();
  return p;
}

// ------------------------------------------------------------------ small markers

function bubble(): Pix {
  const p = new Pix(16, 14);
  p.ellipse(8, 6, 7, 5.5, () => '#fffaf0');
  p.rect(4, 10, 3, 3, '#fffaf0');
  for (const x of [5, 8, 11]) p.set(x, 6, '#5a4a6a');
  p.outline();
  return p;
}

function questMark(): Pix {
  const p = new Pix(8, 16);
  p.rect(2, 1, 4, 9, '#ffd84a');
  p.rect(2, 1, 1, 9, '#fff4b0');
  p.rect(2, 12, 4, 3, '#ffd84a');
  p.outline();
  return p;
}

/** A gold arrow pointing up; the scene turns it toward where a new player should walk. */
function arrow(): Pix {
  const p = new Pix(13, 16);
  for (let yy = 1; yy < 8; yy++) for (let xx = 6 - (yy - 1); xx <= 6 + (yy - 1); xx++) p.set(xx, yy, yy < 3 ? GOLD.h : xx < 6 ? GOLD.l : GOLD.m);
  p.rect(4, 8, 5, 7, GOLD.m);
  p.rect(4, 8, 2, 7, GOLD.l);
  p.outline();
  return p;
}

function drop(): Pix {
  const p = new Pix(3, 3);
  p.rect(0, 0, 3, 3, WATER.l);
  p.set(0, 0, WATER.h);
  return p;
}

/** Soft round glow (not pixel art: drawn smooth). */
function makeGlow(scene: Phaser.Scene, key: string): void {
  const size = 64;
  const texture = scene.textures.createCanvas(key, size, size);
  if (!texture) return;
  const ctx = texture.getContext();
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,220,140,0.9)');
  g.addColorStop(0.4, 'rgba(255,190,90,0.35)');
  g.addColorStop(1, 'rgba(255,170,60,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  texture.refresh();
  texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
  texture.setSmoothPixelArt(false);
}

/** A soft grey puff of smoke. */
function makeSmoke(scene: Phaser.Scene, key: string): void {
  const size = 24;
  const texture = scene.textures.createCanvas(key, size, size);
  if (!texture) return;
  const ctx = texture.getContext();
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(220,214,224,0.75)');
  g.addColorStop(0.6, 'rgba(190,184,198,0.35)');
  g.addColorStop(1, 'rgba(170,164,180,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  texture.refresh();
  texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
  texture.setSmoothPixelArt(false);
}

const BUILDERS: Partial<Record<HubPieceKind | 'bubble' | 'questMark' | 'arrow' | 'drop', () => Pix>> = {
  house: () => house(ROOF_RED, ramp('#4f8a4a')),
  houseBlue: () => house(ROOF_BLUE, ramp('#b84a3a')),
  inn,
  potionShop,
  smithy,
  guildHall,
  gate,
  wardrobeTent,
  stallRed: () => stall(CLOTH_RED, 'fruit'),
  stallBlue: () => stall(ramp('#3f78c8'), 'potions'),
  stallGreen: () => stall(ramp('#4a9a4a'), 'cloth'),
  questBoard,
  marketBoard,
  fountain,
  wallH,
  wallPost,
  lamp,
  bench,
  planter,
  dummy,
  anvil,
  weaponRack,
  well,
  signpost,
  hay,
  bubble,
  questMark,
  arrow,
  drop,
};

/** Draws every code-made hub texture that isn't loaded already. Cheap after the first time (textures stay). */
export function makeHubArt(scene: Phaser.Scene): void {
  for (const [kind, build] of Object.entries(BUILDERS)) {
    const key = hubKey(kind as HubPieceKind);
    if (!build || scene.textures.exists(key)) continue;
    build().toTexture(scene, key);
  }
  if (!scene.textures.exists(hubKey('glow'))) makeGlow(scene, hubKey('glow'));
  if (!scene.textures.exists(hubKey('smoke'))) makeSmoke(scene, hubKey('smoke'));
}

/** True for pieces drawn by makeHubArt (the rest use the run map's prop art). */
export function isHubArt(kind: HubPieceKind): boolean {
  return kind in BUILDERS;
}
