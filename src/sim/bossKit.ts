import type { Enemy } from './types';
import type { World } from './world';

/**
 * Small rules every boss shares (King Slime, Mushroom Queen, Bandit Chief, Wolf Alpha and the mini-bosses), so a new
 * boss gets them right without copying code.
 */

/**
 * A special attack's damage at this stage's strength: `base` is the attack's damage on the first stage; later stages
 * make the boss hit harder (zones.ts bossDmgMul), and its touch damage (enemy.damage) already carries that.
 */
export function bossHit(boss: Enemy, base: number): number {
  return boss.def.damage > 0 ? (base * boss.damage) / boss.def.damage : base;
}

/** How far a charge can run from x,y along dx,dy before the map's edge stops it. */
export function laneLength(world: World, x: number, y: number, dx: number, dy: number, want: number, radius: number): number {
  const w = world.map.walk - radius;
  let length = want;
  if (dx > 0) length = Math.min(length, (w - x) / dx);
  if (dx < 0) length = Math.min(length, (-w - x) / dx);
  if (dy > 0) length = Math.min(length, (w - y) / dy);
  if (dy < 0) length = Math.min(length, (-w - y) / dy);
  return Math.max(0, length);
}
