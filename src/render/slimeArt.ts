import Phaser from 'phaser';
import type { MonsterId } from '../data/monsters';
import { MONSTER_LOOK } from './looks';

/**
 * The slime family's painted animation sheets (art/prompts/50-slime-family-motion.md, Codex N40–N42) and the code-drawn
 * stand-ins used until they land. Every sheet is optional: BootScene loads the files that exist, and the renderer
 * (src/render/slimeMotion.ts, src/render/slimeFx.ts) uses a sheet when its texture exists and moves the old 2-frame art
 * with squash and stretch when it does not. A delivered PNG with the right name needs no code change.
 *
 * Small slimes: 48 px cells, the lowest body pixel on row 45 (like their old 2-frame sheets). King Slime: 160 px cells, row 154.
 * FX: 48, 96 or 160 px cells.
 */

export interface SlimeSheets {
  /** One hop: 8 frames starting at the landing (see SLIME_HOP_FRAMES). */
  hop: string;
  /** The attack: bump / spit / swell (boom), 6 frames. */
  attack?: string;
  /** Being hit, 2 frames. */
  hurt: string;
  /** Melting away, 6 frames (King: 8). */
  death: string;
  deathFrames: number;
  /** King Slime only: crouch, launch, rise, fall, impact, recoil (6), and his roar (4). */
  jump?: string;
  roar?: string;
  cell: number;
  originY: number;
}

const small = (base: string): SlimeSheets => ({
  hop: `${base}_hop_8f`, attack: `${base}_attack_6f`, hurt: `${base}_hurt_2f`, death: `${base}_death_6f`, deathFrames: 6, cell: 48, originY: 46 / 48,
});

export const SLIME_SHEETS: Partial<Record<MonsterId, SlimeSheets>> = {
  slimeGreen: small('mon_slime_green'),
  slimePoison: small('mon_slime_poison'),
  slimeSticky: small('mon_slime_sticky'),
  slimeBoom: small('mon_slime_boom'),
  kingSlime: {
    hop: 'boss_slime_king_hop_8f', hurt: 'boss_slime_king_hurt_2f', death: 'boss_slime_king_death_8f', deathFrames: 8,
    jump: 'boss_slime_king_jump_6f', roar: 'boss_slime_king_roar_4f', cell: 160, originY: 155 / 160,
  },
};

/** Painted effects (all optional; each has a code-drawn version in slimeFx.ts). */
export const SLIME_FX = {
  globToxic: { key: 'fx_slime_glob_toxic_4f', cell: 48, frames: 4 },
  globGreen: { key: 'fx_slime_glob_green_4f', cell: 48, frames: 4 },
  puddleToxic: { key: 'fx_slime_puddle_toxic_4f', cell: 96, frames: 4 },
  puddleGoo: { key: 'fx_slime_puddle_goo_4f', cell: 96, frames: 4 },
  puddleGreen: { key: 'fx_slime_puddle_green_4f', cell: 96, frames: 4 },
  boom: { key: 'fx_slime_boom_8f', cell: 96, frames: 8 },
  kingSlam: { key: 'fx_king_slam_6f', cell: 160, frames: 6 },
} as const;

export type SlimeFxKey = keyof typeof SLIME_FX;

/** The width a painted puddle covers in its 96 px cell (the rest is margin): the game scales it to the hazard's radius. */
export const PUDDLE_ART_WIDTH = 88;

function sheetList(): { key: string; cell: number }[] {
  const list: { key: string; cell: number }[] = [];
  for (const s of Object.values(SLIME_SHEETS)) {
    if (!s) continue;
    for (const key of [s.hop, s.attack, s.hurt, s.death, s.jump, s.roar]) if (key) list.push({ key, cell: s.cell });
  }
  for (const fx of Object.values(SLIME_FX)) list.push({ key: fx.key, cell: fx.cell });
  return list;
}

/** Loads the painted sheets that exist (a `present` set comes from `__PUBLIC_ASSETS__`). */
export function loadSlimeArt(scene: Phaser.Scene, present: ReadonlySet<string>): void {
  for (const sheet of sheetList()) {
    if (present.has(`${sheet.key}.png`)) scene.load.spritesheet(sheet.key, `assets/${sheet.key}.png`, { frameWidth: sheet.cell, frameHeight: sheet.cell });
  }
}

// ---------------------------------------------------------------- stand-ins for the new slimes

/**
 * Hue turns (degrees) that turn the green slime into each new one: `body` for its lime top, `base` for its teal bottom
 * (source hue 140–220°), then a saturation factor and a lightness shift for each.
 */
interface Recolour {
  key: string;
  body: [hue: number, sat: number, light: number];
  base: [hue: number, sat: number, light: number];
  top: 'fuse' | 'drip';
}

const RECOLOUR: Recolour[] = [
  // Sticky: aqua glue on a deep blue base.
  { key: 'mon_slime_sticky_move_2f', body: [92, 0.8, 0.03], base: [40, 0.9, -0.04], top: 'drip' },
  // Boom: hot orange on an ember-red base.
  { key: 'mon_slime_boom_move_2f', body: [-62, 1.15, 0.02], base: [178, 1.05, -0.06], top: 'fuse' },
];

/**
 * Draws the stand-in walking sheets of the sticky and boom slimes from the green slime's art: recoloured, with a fuse and
 * spark on the boom slime and a drip on the sticky one. Runs once per run scene; skipped when the painted file was loaded.
 */
export function makeSlimeArt(scene: Phaser.Scene): void {
  const textures = scene.textures;
  const baseKey = MONSTER_LOOK.slimeGreen.key;
  if (!textures.exists(baseKey)) return;
  const base = textures.get(baseKey);
  const source = base.getSourceImage() as HTMLImageElement | HTMLCanvasElement;
  const w = source.width;
  const h = source.height;
  for (const r of RECOLOUR) {
    if (textures.exists(r.key)) continue;
    const canvas = textures.createCanvas(r.key, w, h);
    if (!canvas) continue;
    const ctx = canvas.getContext();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(source, 0, 0);
    const img = ctx.getImageData(0, 0, w, h);
    recolour(img.data, r);
    ctx.putImageData(img, 0, 0);
    const cell = h;
    for (let f = 0; f < Math.floor(w / cell); f++) {
      const top = topOf(img.data, w, f * cell, cell, h);
      if (!top) continue;
      if (r.top === 'fuse') drawFuse(ctx, top.x, top.y);
      else drawDrip(ctx, top.x, top.y, f);
    }
    canvas.refresh();
    for (let f = 0; f < Math.floor(w / cell); f++) canvas.add(f, 0, f * cell, 0, cell, cell);
  }
}

/** The highest body pixel of one frame and the middle of that row. */
function topOf(data: Uint8ClampedArray, w: number, x0: number, cell: number, h: number): { x: number; y: number } | null {
  for (let y = 0; y < h; y++) {
    let first = -1;
    let last = -1;
    for (let x = x0; x < x0 + cell; x++) {
      if (data[(y * w + x) * 4 + 3] > 128) {
        if (first < 0) first = x;
        last = x;
      }
    }
    if (first >= 0) return { x: Math.round((first + last) / 2), y };
  }
  return null;
}

function drawFuse(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  // A short dark wick with a spark: orange, yellow and a white core.
  ctx.fillStyle = '#3a1a0c';
  ctx.fillRect(x - 1, y - 4, 2, 5);
  ctx.fillRect(x, y - 6, 2, 2);
  ctx.fillStyle = '#ff6a1f';
  ctx.fillRect(x, y - 9, 3, 3);
  ctx.fillStyle = '#ffd23a';
  ctx.fillRect(x + 1, y - 8, 1, 1);
  ctx.fillRect(x + 3, y - 10, 1, 1);
  ctx.fillRect(x - 1, y - 10, 1, 1);
}

function drawDrip(ctx: CanvasRenderingContext2D, x: number, y: number, frame: number): void {
  // A glossy bead of goo on its crown that sags a little more on the second frame.
  const sag = frame === 1 ? 1 : 0;
  ctx.fillStyle = '#0f3340';
  ctx.fillRect(x - 6, y + 1, 4, 4 + sag);
  ctx.fillStyle = '#7fe8e0';
  ctx.fillRect(x - 5, y + 1, 2, 3 + sag);
  ctx.fillStyle = '#e8fffb';
  ctx.fillRect(x - 5, y + 1, 1, 1);
}

function recolour(data: Uint8ClampedArray, how: Recolour): void {
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) continue;
    const [hh, ss, ll] = rgbToHsl(data[i], data[i + 1], data[i + 2]);
    const deg = hh * 360;
    const [hueTurn, satMul, lightAdd] = deg >= 140 && deg <= 220 ? how.base : how.body;
    const [r, g, b] = hslToRgb((hh + hueTurn / 360 + 2) % 1, Math.min(1, ss * satMul), Math.min(1, Math.max(0, ll + lightAdd)));
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
  }
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h /= 6;
  return [h, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const f = (t: number): number => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return [Math.round(f(h + 1 / 3) * 255), Math.round(f(h) * 255), Math.round(f(h - 1 / 3) * 255)];
}
