import Phaser from 'phaser';
import type { SkillId } from '../data/skills';
import { SKILL_COLOR } from './looks';

/**
 * Skills whose painted icon (Codex, art/prompts/21-skill-icons-lv8-10.md) hasn't arrived yet. The game
 * draws a simple stand-in under the same texture key, so nothing else changes when the art lands:
 * delete the id here and the file `public/assets/icon_skill_<name>.png` loads like the others.
 */
export const PENDING_SKILL_ICONS: readonly SkillId[] = ['bladeOrbit', 'skyBlades', 'iceLance', 'thunderStorm'];

const SIZE = 96;

function hex(color: number): string {
  return `#${color.toString(16).padStart(6, '0')}`;
}

/** A round-cornered tile with a dark-to-colour gradient, like the painted icons' backgrounds. */
function background(ctx: CanvasRenderingContext2D, color: number): void {
  const gradient = ctx.createLinearGradient(0, 0, SIZE, SIZE);
  gradient.addColorStop(0, '#1d1830');
  gradient.addColorStop(1, hex(color));
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.roundRect(2, 2, SIZE - 4, SIZE - 4, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 3;
  ctx.stroke();
}

function sword(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, length: number, blade: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const w = length * 0.11;
  ctx.fillStyle = '#20202c';
  ctx.beginPath();
  ctx.moveTo(-w - 2, -length * 0.25);
  ctx.lineTo(w + 2, -length * 0.25);
  ctx.lineTo(w + 2, length * 0.55);
  ctx.lineTo(0, length * 0.72);
  ctx.lineTo(-w - 2, length * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = blade;
  ctx.beginPath();
  ctx.moveTo(-w, -length * 0.23);
  ctx.lineTo(w, -length * 0.23);
  ctx.lineTo(w, length * 0.54);
  ctx.lineTo(0, length * 0.68);
  ctx.lineTo(-w, length * 0.54);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-1, -length * 0.2, 2, length * 0.72);
  ctx.fillStyle = '#d9a63c';
  ctx.fillRect(-w * 3, -length * 0.3, w * 6, length * 0.07);
  ctx.fillStyle = '#6a4326';
  ctx.fillRect(-w * 0.7, -length * 0.46, w * 1.4, length * 0.16);
  ctx.restore();
}

const DRAW: Record<string, (ctx: CanvasRenderingContext2D) => void> = {
  bladeOrbit(ctx) {
    ctx.strokeStyle = 'rgba(223,232,242,0.55)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(48, 48, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    for (let k = 0; k < 3; k++) {
      const a = -Math.PI / 2 + (k / 3) * Math.PI * 2;
      sword(ctx, 48 + Math.cos(a) * 26, 48 + Math.sin(a) * 26, a, 30, '#e8eef6');
    }
  },
  skyBlades(ctx) {
    ctx.strokeStyle = 'rgba(255,241,192,0.6)';
    ctx.lineWidth = 2;
    for (const x of [26, 70, 36, 62]) {
      ctx.beginPath();
      ctx.moveTo(x, 10);
      ctx.lineTo(x, 34);
      ctx.stroke();
    }
    sword(ctx, 48, 40, 0, 64, '#f4ead2');
    ctx.fillStyle = 'rgba(255,233,168,0.7)';
    ctx.beginPath();
    ctx.ellipse(48, 84, 22, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  },
  iceLance(ctx) {
    ctx.save();
    ctx.translate(48, 48);
    ctx.rotate(-Math.PI / 4);
    ctx.fillStyle = '#2f6f9a';
    ctx.beginPath();
    ctx.moveTo(40, 0);
    ctx.lineTo(-6, -10);
    ctx.lineTo(-36, 0);
    ctx.lineTo(-6, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#bff0ff';
    ctx.beginPath();
    ctx.moveTo(36, 0);
    ctx.lineTo(-6, -7);
    ctx.lineTo(-32, 0);
    ctx.lineTo(-6, 7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(34, 0);
    ctx.lineTo(-4, -3);
    ctx.lineTo(-10, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(223,246,255,0.8)';
    for (const [x, y] of [[22, 70], [30, 80], [16, 60]]) ctx.fillRect(x, y, 4, 4);
  },
  thunderStorm(ctx) {
    ctx.fillStyle = '#4a4466';
    for (const [x, y, r] of [[34, 34, 14], [56, 30, 17], [70, 38, 12], [46, 40, 14]]) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fff27a';
    ctx.strokeStyle = '#7a5a10';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(52, 44);
    ctx.lineTo(38, 66);
    ctx.lineTo(50, 66);
    ctx.lineTo(42, 88);
    ctx.lineTo(64, 60);
    ctx.lineTo(52, 60);
    ctx.lineTo(60, 44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  },
};

/** Draws the stand-in icons under `keyOf(id)` (skipped when a texture with that key already exists). */
export function makePendingSkillIcons(scene: Phaser.Scene, keyOf: (id: SkillId) => string): void {
  for (const id of PENDING_SKILL_ICONS) {
    const key = keyOf(id);
    if (scene.textures.exists(key)) continue;
    const texture = scene.textures.createCanvas(key, SIZE, SIZE);
    if (!texture) continue;
    const ctx = texture.getContext();
    background(ctx, SKILL_COLOR[id]);
    DRAW[id]?.(ctx);
    texture.refresh();
    texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    texture.setSmoothPixelArt(false);
  }
}
