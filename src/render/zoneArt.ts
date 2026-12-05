import Phaser from 'phaser';
import { MINI_BOSS_IDS, MONSTERS, type MiniBossId } from '../data/monsters';
import { MONSTER_LOOK, miniBossSheetKey } from './looks';
import { makePixelTexture } from './pixelTexture';

/**
 * Art for the zone stage themes (art/prompts/19-zone1-bandits-caravan.md): the bandit, the escort wagon and its
 * broken twin, and the bandit's progress-bar icon. Each has a stand-in drawn in code so the stages play before the
 * painted files exist; a painted PNG with the same key in public/assets/ replaces its stand-in without touching
 * code (BootScene loads whatever exists, `makeZoneArt` only draws what is still missing).
 *
 * Sizes and feet rows follow the prompt: bandit 64 px cells (feet row 56), wagon 96 px cells (feet row 90).
 */

export interface ZoneSheet {
  key: string;
  cell: number;
  frames: number;
}

export const ZONE_SHEETS: readonly ZoneSheet[] = [
  { key: 'mon_bandit_move_2f', cell: 64, frames: 2 },
  // The bandit archer: frame 0 bow lowered, frame 1 bow raised. The painted file is in public/assets/; the stand-in reuses the bandit.
  { key: 'mon_bandit_archer_move_2f', cell: 64, frames: 2 },
  { key: 'prop_caravan_wagon_move_2f', cell: 96, frames: 2 },
  // The Bandit Chief: walking and attacking sheets, 160 px cells (no stand-in: the files are in public/assets/).
  { key: 'boss_bandit_chief_move_2f', cell: 160, frames: 2 },
  { key: 'boss_bandit_chief_attack_2f', cell: 160, frames: 2 },
  // The Wolf Alpha (art/prompts/24-boss-wolf-alpha.md, N15): running and howling sheets, 160 px cells. Until Codex's files land, makeWolfAlphaArt draws stand-ins from the wolf.
  { key: 'boss_wolf_alpha_move_2f', cell: 160, frames: 2 },
  { key: 'boss_wolf_alpha_howl_2f', cell: 160, frames: 2 },
  // The stage bosses (MonsterDef.mini): one 320x160 sheet each, `boss_<id>_move_2f`. makeMiniBossArt draws a stand-in from the base monster until the painted file lands.
  ...MINI_BOSS_IDS.map((id): ZoneSheet => ({ key: miniBossSheetKey(id as MiniBossId), cell: 160, frames: 2 })),
];


/** Single images: key and canvas size. */
export const ZONE_PROPS = [{ key: 'prop_caravan_wagon_broken', w: 96, h: 96 }] as const;

export const ZONE_TEX = { wagon: 'prop_caravan_wagon_move_2f', wagonBroken: 'prop_caravan_wagon_broken', iconBandit: 'tex-icon-bandit', flag: 'tex-zone-flag' } as const;

/** Where the wagon stands on its cell: (feet row + 1) / cell height. */
export const WAGON_ORIGIN_Y = 91 / 96;
export const WAGON_CELL = 96;

/** Loads the painted files that exist (a `present` set comes from `__PUBLIC_ASSETS__`). */
export function loadZoneArt(scene: Phaser.Scene, present: ReadonlySet<string>): void {
  for (const sheet of ZONE_SHEETS) {
    if (present.has(`${sheet.key}.png`)) scene.load.spritesheet(sheet.key, `assets/${sheet.key}.png`, { frameWidth: sheet.cell, frameHeight: sheet.cell });
  }
  for (const prop of ZONE_PROPS) {
    if (present.has(`${prop.key}.png`)) scene.load.image(prop.key, `assets/${prop.key}.png`);
  }
}

// ---------------------------------------------------------------- a tiny painter

class Paint {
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

  /** A 1 px dark ring round everything painted. */
  outline(): this {
    const { w, h } = this;
    const image = this.ctx.getImageData(0, 0, w, h);
    const src = image.data;
    const out = new Uint8ClampedArray(src);
    const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && src[(y * w + x) * 4 + 3] > 200;
    const [r, g, b] = [0x1c, 0x12, 0x26];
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

function toSheet(scene: Phaser.Scene, key: string, cell: number, frames: Paint[]): void {
  const texture = scene.textures.createCanvas(key, cell * frames.length, cell);
  if (!texture) return;
  const ctx = texture.getContext();
  frames.forEach((paint, i) => ctx.drawImage(paint.canvas, i * cell, 0));
  texture.refresh();
  frames.forEach((_, i) => texture.add(i, 0, i * cell, 0, cell, cell));
}

function toTexture(scene: Phaser.Scene, key: string, paint: Paint): void {
  const texture = scene.textures.createCanvas(key, paint.w, paint.h);
  if (!texture) return;
  texture.getContext().drawImage(paint.canvas, 0, 0);
  texture.refresh();
}

// ---------------------------------------------------------------- the stand-ins

/** The meadow bandit: a hooded cloak, a green mask, a club and a sack. Two running steps. */
function paintBandit(step: number): Paint {
  const p = new Paint(64, 64);
  const lead = step === 0;
  // Legs (feet on row 56).
  p.rect(lead ? 25 : 36, 47, 5, 10, '#3a2a22').rect(lead ? 36 : 25, 47, 5, lead ? 7 : 10, '#2e2018');
  // Cloak.
  p.ellipse(32, 40, 10, 11, '#8a5a36').rect(23, 42, 18, 6, '#6a4228');
  p.rect(22, 33, 20, 3, '#a06c42');
  // Sack at the belt.
  p.ellipse(24, 43, 4, 5, '#c9a96a').rect(23, 37, 3, 2, '#8a6a3a');
  // Hood and face.
  p.ellipse(33, 24, 10, 10, '#7a5232').ellipse(35, 26, 6, 6, '#e8c49a');
  p.rect(29, 28, 13, 6, '#4c9a4a');
  p.rect(31, 24, 3, 3, '#ffffff').rect(37, 24, 3, 3, '#ffffff').rect(32, 25, 2, 2, '#2a1a24').rect(38, 25, 2, 2, '#2a1a24');
  // Club.
  p.line(41, 38, lead ? 50 : 51, lead ? 26 : 29, '#a07040', 3).ellipse(lead ? 51 : 52, lead ? 24 : 27, 4, 4, '#8a5a30');
  return p.outline();
}

/** The merchant wagon: a cream canvas top on a wooden cart, a pony in front, two wheels. */
function paintWagon(step: number, broken = false): Paint {
  const p = new Paint(96, 96);
  if (broken) {
    // Tilted and stopped: the cart sags to one side, a wheel lies by it, crates have spilled, the pony sits.
    p.ellipse(18, 84, 9, 6, '#5a3a22').ellipse(18, 84, 4, 3, '#8a6a42');
    p.rect(10, 62, 46, 20, '#9a6a40').rect(10, 62, 46, 4, '#b98a5a');
    p.ellipse(32, 52, 20, 11, '#efe2c4').line(14, 52, 22, 62, '#c9b890', 2).line(40, 44, 54, 52, '#c9b890', 2);
    p.rect(60, 78, 9, 9, '#a87a48').rect(72, 80, 8, 8, '#8a5e3a').rect(62, 70, 8, 8, '#a87a48');
    p.ellipse(78, 72, 11, 9, '#c89a6a').ellipse(88, 62, 6, 6, '#c89a6a').rect(86, 56, 3, 4, '#a87a4a');
    p.rect(74, 78, 6, 11, '#c89a6a').rect(84, 80, 6, 9, '#b8895a').rect(88, 60, 2, 2, '#2a1a24');
    p.ellipse(44, 84, 7, 7, '#5a3a22').ellipse(44, 84, 3, 3, '#8a6a42');
    return p.outline();
  }
  const up = step === 0 ? 0 : 1;
  // Cart body.
  p.rect(6, 52, 52, 22, '#9a6a40').rect(6, 52, 52, 4, '#b98a5a').rect(6, 70, 52, 4, '#7a4e2c');
  // Canvas top.
  p.ellipse(32, 44, 24, 17, '#efe2c4').rect(8, 44, 48, 9, '#efe2c4').ellipse(26, 38, 12, 7, '#fbf3dc');
  p.line(14, 30, 12, 52, '#cdbb92', 2).line(50, 30, 52, 52, '#cdbb92', 2);
  // Crates and a barrel peeking out the back, a little lantern at the front.
  p.rect(2, 56, 8, 10, '#a87a48').rect(2, 56, 8, 2, '#c4965c');
  p.rect(56, 48, 3, 6, '#f2c14e').rect(55, 54, 5, 3, '#ffe9a0');
  // Pony.
  p.ellipse(74, 60, 12, 9, '#c89a6a').ellipse(87, 50, 6, 6, '#c89a6a').rect(84, 42, 3, 5, '#a87a4a');
  p.rect(88, 49, 2, 2, '#2a1a24').rect(80, 48, 3, 12, '#7a4e2c');
  p.rect(66, 66, 5, up ? 20 : 24, '#b8895a').rect(78, 66, 5, up ? 24 : 20, '#c89a6a');
  p.rect(63, 66, 3, 3, '#a87a4a');
  // Wheels (the spokes turn a quarter step).
  for (const cx of [20, 46]) {
    p.ellipse(cx, 82, 9, 9, '#5a3a22').ellipse(cx, 82, 6, 6, '#8a6a42');
    const a = step === 0 ? 0 : Math.PI / 4;
    for (let i = 0; i < 4; i++) {
      const t = a + (i * Math.PI) / 2;
      p.line(cx, 82, cx + Math.cos(t) * 8, 82 + Math.sin(t) * 8, '#3a2414');
    }
  }
  return p.outline();
}

const BANDIT_ICON = [
  '...ooooo...',
  '..obbbbbo..',
  '.obbbbbbbo.',
  '.obaaaaabo.',
  '.obaeaeabo.',
  '.obgggggbo.',
  '.obgggggbo.',
  '..obbbbbo..',
  '...ooooo...',
];

const FLAG = [
  'oo.........',
  'orro.......',
  'orrrro.....',
  'orrrrrro...',
  'orrrro.....',
  'orro.......',
  'oo.........',
  'o..........',
  'o..........',
  'o..........',
  'o..........',
  'o..........',
];

/**
 * Stand-ins for the Wolf Alpha's two sheets (feet on row 154 of the 160 px cell, like the painted ones): the wolf's own frames drawn twice
 * as big. The howl sheet reuses the same two frames, so the stand-in only crouches and runs; call after the forest art, which owns the wolf.
 */
export function makeWolfAlphaArt(scene: Phaser.Scene): void {
  const textures = scene.textures;
  const missing = ['boss_wolf_alpha_move_2f', 'boss_wolf_alpha_howl_2f'].filter((key) => !textures.exists(key));
  if (missing.length === 0 || !textures.exists('mon_wolf_move_2f')) return;
  const wolf = textures.get('mon_wolf_move_2f');
  const cell = 160;
  const scale = 2;
  for (const key of missing) {
    const sheet = textures.createCanvas(key, cell * 2, cell);
    if (!sheet) continue;
    const ctx = sheet.getContext();
    ctx.imageSmoothingEnabled = false;
    for (let i = 0; i < 2; i++) {
      const frame = wolf.get(i);
      const w = frame.cutWidth;
      const h = frame.cutHeight;
      // The wolf's feet stand on its row 58 of 64; the stand-in's go on row 154.
      const x = i * cell + Math.round((cell - w * scale) / 2);
      const y = 155 - Math.round((h * 59) / 64) * scale;
      ctx.drawImage(frame.source.image as CanvasImageSource, frame.cutX, frame.cutY, w, h, x, y, w * scale, h * scale);
    }
    sheet.refresh();
    for (let i = 0; i < 2; i++) sheet.add(i, 0, i * cell, 0, cell, cell);
  }
}

/**
 * Stand-ins for the stage bosses' sheets (feet on row 154 of the 160 px cell, like the painted ones): the base monster's own frames drawn
 * `mini.scale` times as big and multiplied by `mini.tint`. Call after the forest art and makeZoneArt, which own the base sheets.
 */
export function makeMiniBossArt(scene: Phaser.Scene): void {
  const textures = scene.textures;
  const cell = 160;
  for (const id of MINI_BOSS_IDS as MiniBossId[]) {
    const key = miniBossSheetKey(id);
    const mini = MONSTERS[id].mini;
    if (!mini || textures.exists(key)) continue;
    const baseLook = MONSTER_LOOK[mini.base];
    if (!textures.exists(baseLook.key)) continue;
    const base = textures.get(baseLook.key);
    const baseFrames = Math.max(1, base.frameTotal - 1);
    const sheet = textures.createCanvas(key, cell * 2, cell);
    if (!sheet) continue;
    const ctx = sheet.getContext();
    const tint = mini.tint === null ? null : `#${mini.tint.toString(16).padStart(6, '0')}`;
    for (let i = 0; i < 2; i++) {
      // A base with one frame (the archer) gets a small bob on the second frame so the stand-in still walks.
      const frame = base.get(baseFrames > 1 ? i % baseFrames : 0);
      const w = frame.cutWidth;
      const h = frame.cutHeight;
      const scale = mini.scale * (baseFrames === 1 && i === 1 ? 0.97 : 1);
      const dw = Math.round(w * scale);
      const dh = Math.round(h * scale);
      // The base's feet stand on row originY * h of its frame; the stand-in's go on row 155.
      const dx = Math.round((cell - dw) / 2);
      const dy = 155 - Math.round(baseLook.originY * h * scale);
      const tmp = document.createElement('canvas');
      tmp.width = cell;
      tmp.height = cell;
      const t = tmp.getContext('2d') as CanvasRenderingContext2D;
      t.imageSmoothingEnabled = false;
      const image = frame.source.image as CanvasImageSource;
      t.drawImage(image, frame.cutX, frame.cutY, w, h, dx, dy, dw, dh);
      if (tint) {
        t.globalCompositeOperation = 'multiply';
        t.fillStyle = tint;
        t.fillRect(0, 0, cell, cell);
        t.globalCompositeOperation = 'destination-in';
        t.drawImage(image, frame.cutX, frame.cutY, w, h, dx, dy, dw, dh);
      }
      ctx.drawImage(tmp, i * cell, 0);
    }
    sheet.refresh();
    for (let i = 0; i < 2; i++) sheet.add(i, 0, i * cell, 0, cell, cell);
  }
}

/** Draws every stand-in whose key was not loaded as a painted file. Cheap: a few small canvases, once. */
export function makeZoneArt(scene: Phaser.Scene): void {
  const textures = scene.textures;
  if (!textures.exists('mon_bandit_move_2f')) toSheet(scene, 'mon_bandit_move_2f', 64, [paintBandit(0), paintBandit(1)]);
  if (!textures.exists('mon_bandit_archer_move_2f')) toSheet(scene, 'mon_bandit_archer_move_2f', 64, [paintBandit(0), paintBandit(1)]);
  if (!textures.exists(ZONE_TEX.wagon)) toSheet(scene, ZONE_TEX.wagon, WAGON_CELL, [paintWagon(0), paintWagon(1)]);
  if (!textures.exists(ZONE_TEX.wagonBroken)) toTexture(scene, ZONE_TEX.wagonBroken, paintWagon(0, true));
  makePixelTexture(scene, ZONE_TEX.iconBandit, BANDIT_ICON, { o: '#2a1810', b: '#7a5232', a: '#e8c49a', e: '#2a1a24', g: '#4c9a4a' });
  makePixelTexture(scene, ZONE_TEX.flag, FLAG, { o: '#4a2a14', r: '#e0524a' });
}
