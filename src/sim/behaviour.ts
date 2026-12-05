import { steerArcher } from './archer';
import { DT } from './constants';
import { raiderOr } from './objectives';
import { steerSlime } from './slime';
import type { Enemy } from './types';
import type { World } from './world';

/**
 * Special moves of the Mushroom Forest monsters (data in src/data/monsters.ts `ai`). World.moveEnemies asks
 * `steerEnemy` where a monster with an `ai` wants to go this tick; monsters without one just walk at the hero.
 * The mushroom has no entry here: it is slow and tough, and its spore cloud is a `puddle` (src/sim/world.ts).
 */

/** What a special monster wants this tick. One shared object: read it straight away, don't keep it. */
export interface Steer {
  dirX: number;
  dirY: number;
  /** Multiplies the monster's own speed (0 = stand still). */
  speedMul: number;
  /** Flies over obstacles: skips the sliding round trees and rocks. */
  fly: boolean;
}

const STEER: Steer = { dirX: 0, dirY: 0, speedMul: 1, fly: false };

/** The golden-ratio fraction of a number, a cheap personal random value that never touches the run's random stream. */
export function personalPhase(id: number): number {
  return (id * 0.6180339887) % 1;
}

/**
 * Steering for one monster that has an `ai`, or null to walk straight at the hero as usual.
 * (dx, dy) points from the monster to the hero and `dist` is its length.
 */
export function steerEnemy(world: World, e: Enemy, dx: number, dy: number, dist: number): Steer | null {
  const ai = e.def.ai;
  if (!ai) return null;
  if (ai.kind === 'bat') {
    // Two slow sine swings added together make an uneven zig-zag; every bat has its own phase, so a flock
    // fans out instead of flying in one line. Close in, the swings tighten so the bat still lands its touch.
    const t = world.time * ai.rate;
    const swing = Math.sin((t + e.phase) * Math.PI * 2) * 0.7 + Math.sin((t * 2.3 + e.phase * 1.7) * Math.PI * 2) * 0.3;
    const tighten = dist < 90 ? 0.35 : 1;
    const heading = Math.atan2(dy, dx) + swing * ai.wobble * tighten;
    STEER.dirX = Math.cos(heading);
    STEER.dirY = Math.sin(heading);
    STEER.speedMul = 0.85 + 0.3 * (0.5 + 0.5 * Math.sin((t * 1.7 + e.phase * 3) * Math.PI * 2));
    STEER.fly = true;
    return STEER;
  }

  if (ai.kind === 'raider') return raiderOr(world, e);
  if (ai.kind === 'archer') return steerArcher(world, e, dx, dy, dist, STEER);
  if (ai.kind === 'slime') return steerSlime(world, e, dx, dy, dist, STEER);

  // Wolf: prowl (act 0) → crouch (1) → lunge (2) → catch breath (3) → prowl.
  STEER.fly = false;
  if (e.act === 0) {
    if (e.cool > 0) {
      e.cool -= DT;
      return null;
    }
    if (dist >= ai.range || dist <= 50) return null;
    e.act = 1;
    e.actTime = ai.windup;
    e.dirX = dx / dist;
    e.dirY = dy / dist;
  }
  e.actTime -= DT;
  STEER.dirX = e.dirX;
  STEER.dirY = e.dirY;
  if (e.act === 1) {
    STEER.speedMul = 0;
    if (e.actTime <= 0) {
      e.act = 2;
      e.actTime = ai.lungeTime;
    }
  } else if (e.act === 2) {
    // The lunge is an absolute speed, so a slow wolf is still a fast lunge (frost slows it, a little).
    STEER.speedMul = ai.lungeSpeed / Math.max(1, e.speed);
    if (e.actTime <= 0) {
      e.act = 3;
      e.actTime = ai.recover;
    }
  } else {
    STEER.dirX = dx / dist;
    STEER.dirY = dy / dist;
    STEER.speedMul = 0.35;
    if (e.actTime <= 0) {
      e.act = 0;
      e.cool = ai.cooldown * (0.8 + 0.5 * e.phase);
    }
  }
  return STEER;
}

/** A wolf crouching to lunge: the renderer draws a red lane in front of it while this is true. */
export function isWindingUp(e: Enemy): boolean {
  return e.act === 1 && e.alive;
}
