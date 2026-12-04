import Phaser from 'phaser';
import { isAiming } from '../sim/archer';
import type { World } from '../sim/world';

/**
 * Drawing for the bandit archers (rules in src/sim/archer.ts): the thin red line that shows where a raised bow will shoot,
 * and the arrows in flight. Both are drawn here with plain shapes; the archer's own sprite comes from Codex's sheet.
 */

const AIM = 0xff4d4d;
const SHAFT = 0x8a5a3a;
const HEAD = 0xe8e0d0;
const FEATHER = 0xd8534a;
/** Arrows fly this far above the ground point, about the height of a hand holding a bow. */
const LIFT = 6;
/** Arrows are drawn this much bigger than their 7 px hit circle suggests, so they read at a glance. */
const ARROW_SCALE = 1.35;

/** The aim lines of every archer with its bow raised: faint at first, stronger as the shot gets close. */
export function drawArcherGroundFx(g: Phaser.GameObjects.Graphics, world: World): void {
  for (const e of world.enemies) {
    if (!isAiming(e)) continue;
    const ai = e.def.ai;
    if (!ai || ai.kind !== 'archer') continue;
    const progress = Math.min(1, Math.max(0, 1 - e.actTime / ai.windup));
    const length = ai.arrowSpeed * ai.arrowLife * 0.5;
    const x0 = e.x + e.dirX * e.radius;
    const y0 = e.y + e.dirY * e.radius - LIFT;
    g.lineStyle(2, AIM, 0.18 + 0.5 * progress);
    g.lineBetween(x0, y0, x0 + e.dirX * length, y0 + e.dirY * length);
    // A small ring at the bow fills up as the shot comes.
    g.lineStyle(2, AIM, 0.5 + 0.4 * progress).strokeCircle(e.x, e.y - LIFT, 8 + 6 * (1 - progress));
  }
}

/** The arrows in flight, drawn over everything so they are easy to see and to dodge. */
export function drawArrowsTopFx(g: Phaser.GameObjects.Graphics, world: World): void {
  const k = ARROW_SCALE;
  for (const a of world.arrows) {
    const len = Math.hypot(a.vx, a.vy) || 1;
    const dx = a.vx / len;
    const dy = a.vy / len;
    const y = a.y - LIFT;
    const tailX = a.x - dx * 11 * k;
    const tailY = y - dy * 11 * k;
    // A dark halo first, so the arrow reads on any ground.
    g.lineStyle(6, 0x000000, 0.28).lineBetween(tailX, tailY, a.x + dx * 8 * k, y + dy * 8 * k);
    g.lineStyle(3, SHAFT, 1).lineBetween(tailX, tailY, a.x + dx * 8 * k, y + dy * 8 * k);
    const hx = a.x + dx * 6 * k;
    const hy = y + dy * 6 * k;
    g.fillStyle(HEAD, 1).fillTriangle(a.x + dx * 14 * k, y + dy * 14 * k, hx - dy * 4 * k, hy + dx * 4 * k, hx + dy * 4 * k, hy - dx * 4 * k);
    g.lineStyle(2, FEATHER, 1).lineBetween(tailX, tailY, tailX + dx * 5 * k - dy * 4 * k, tailY + dy * 5 * k + dx * 4 * k);
    g.lineBetween(tailX, tailY, tailX + dx * 5 * k + dy * 4 * k, tailY + dy * 5 * k - dx * 4 * k);
  }
}
