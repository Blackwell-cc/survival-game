import type Phaser from 'phaser';
import type { SkillId } from '../data/skills';
import { skillIconKey } from './assets';
import type { KitKey } from './uikit';

/**
 * Max form look (owner 2026-12-06, playtest round 8): once a skill reaches its top level its icon changes colour and its
 * slot and card frames turn the "awakened" pink, so the player sees at a glance which skills are maxed. No new art: the
 * icon and frame textures are recoloured once in code (a hue turn like CSS `hue-rotate`, a little more saturation and light)
 * and kept under new texture keys.
 */

/** How far each skill's icon turns round the colour wheel at max form (degrees), picked by eye so it still reads as the same skill. */
const MAX_HUE: Record<SkillId, number> = {
  // Mage: crimson bolt, blue flame, violet frost, red lightning, void meteor, pink shield, golden blink, pink lance, red storm.
  magicBolt: 120,
  fireball: 180,
  frostRing: 60,
  chainLightning: 300,
  meteor: 240,
  manaShield: 60,
  blink: 120,
  iceLance: 60,
  thunderStorm: 300,
  // Warrior: blue slash, violet whirl, violet bash, golden wave, violet cry, teal charge, violet slam, pink blades, ice-blue swords.
  broadSlash: 180,
  whirlSlash: 240,
  shieldBash: 240,
  swordWave: 180,
  warCry: 240,
  charge: 180,
  groundSlam: 240,
  bladeOrbit: 300,
  skyBlades: 180,
};

/** The awakened frame colour (slot glow, level dots, the card's label), and how far the gold kit frames turn to reach it. */
export const MAX_EDGE = 0xff6ad5;
export const MAX_EDGE_CSS = '#ff8fe0';
const FRAME_HUE = 280;

const SATURATE = 1.25;
const BRIGHTEN = 1.08;

/** The max-form icon of a skill (made on first use). */
export function maxIconKey(scene: Phaser.Scene, id: SkillId): string {
  return recolored(scene, skillIconKey(id), `${skillIconKey(id)}_max`, MAX_HUE[id], false);
}

/** A kit frame recoloured to the awakened pink, for `kitFrame`'s texture argument (made on first use). */
export function maxFrameKey(scene: Phaser.Scene, key: KitKey): string {
  return recolored(scene, key, `${key}_awake`, FRAME_HUE, true);
}

/**
 * Copies texture `from` into a canvas texture `to` with its colours turned by `hue` degrees. With `keepDark` only the bright
 * pixels turn (a frame's border, not its dark inside). Falls back to `from` if it is missing.
 */
function recolored(scene: Phaser.Scene, from: string, to: string, hue: number, keepDark: boolean): string {
  const textures = scene.textures;
  if (textures.exists(to)) return to;
  if (!textures.exists(from)) return from;
  const source = textures.get(from).getSourceImage() as HTMLImageElement | HTMLCanvasElement;
  const w = source.width;
  const h = source.height;
  const canvas = textures.createCanvas(to, w, h);
  if (!canvas) return from;
  const ctx = canvas.getContext();
  ctx.drawImage(source, 0, 0);
  const image = ctx.getImageData(0, 0, w, h);
  const m = colorMatrix(hue, SATURATE, BRIGHTEN);
  const d = image.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const w = keepDark ? Math.min(1, Math.max(0, (Math.max(r, g, b) - 90) / 70)) : 1;
    if (w === 0) continue;
    d[i] = r + w * (m[0] * r + m[1] * g + m[2] * b - r);
    d[i + 1] = g + w * (m[3] * r + m[4] * g + m[5] * b - g);
    d[i + 2] = b + w * (m[6] * r + m[7] * g + m[8] * b - b);
  }
  ctx.putImageData(image, 0, 0);
  canvas.refresh();
  return to;
}

/** The 3×3 matrix of CSS `hue-rotate(deg) saturate(s) brightness(b)` (the filter-effects luminance weights). */
function colorMatrix(deg: number, s: number, b: number): number[] {
  const a = (deg * Math.PI) / 180;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  const hue = [
    0.213 + cos * 0.787 - sin * 0.213, 0.715 - cos * 0.715 - sin * 0.715, 0.072 - cos * 0.072 + sin * 0.928,
    0.213 - cos * 0.213 + sin * 0.143, 0.715 + cos * 0.285 + sin * 0.14, 0.072 - cos * 0.072 - sin * 0.283,
    0.213 - cos * 0.213 - sin * 0.787, 0.715 - cos * 0.715 + sin * 0.715, 0.072 + cos * 0.928 + sin * 0.072,
  ];
  const sat = [
    0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s,
    0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s,
    0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s,
  ];
  const out: number[] = [];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      let sum = 0;
      for (let k = 0; k < 3; k++) sum += sat[row * 3 + k] * hue[k * 3 + col];
      out.push(sum * b);
    }
  }
  return out;
}
