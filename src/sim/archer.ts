import { DT } from './constants';
import type { Steer } from './behaviour';
import type { Enemy } from './types';
import type { World } from './world';

/**
 * The bandit archer (data in src/data/monsters.ts `ai: { kind: 'archer' }`): a ranged monster that keeps its distance.
 *   prowl   (act 0) – walks up to `hold` px from the hero, backs off when the hero gets closer than `near`, otherwise
 *                     shuffles sideways; when the hero is within `range` and its cooldown is over it starts to shoot;
 *   aim     (act 1) – stands still with the bow raised for `windup` seconds. A thin red line shows the shot: it follows the
 *                     hero for most of the wind-up, then freezes for the last moments, so a hero who keeps moving is
 *                     never where the arrow goes;
 *   release         – looses one arrow along the frozen line: slow (`arrowSpeed`), easy to see, hurts once and is gone;
 *   recover (act 2) – lowers the bow for `recover` seconds, then waits out the cooldown.
 * Arrows are plain data in `World.arrows`; the renderer reads them (src/render/archerFx.ts). Stunned archers lose their shot.
 */

/** An arrow in flight. */
export interface Arrow {
  alive: boolean;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  damage: number;
  /** Seconds before it drops to the ground. */
  life: number;
}

/** The aim line stops following the hero this share of the wind-up before the arrow is loosed. */
const FREEZE = 0.38;
const ARROW_RADIUS = 7;
/** How much of the hero's body an arrow must touch (the hero's radius times this): a near miss is a miss. */
const BODY = 0.8;
/** Arrows past this far from the hero are dropped, so a missed arrow never lingers off screen. */
const MAX_RANGE = 700;
/** The balance knobs, as a plain object so a test console or the bot script can try other values. */
export const ARCHER_TUNE = { strafe: 0.4, retreat: 0.9 };

/** Where the archer wants to go this tick. Returns the shared `out`, or null to walk at its target like anyone else. */
export function steerArcher(world: World, e: Enemy, _dx: number, _dy: number, dist: number, out: Steer): Steer | null {
  const ai = e.def.ai;
  if (!ai || ai.kind !== 'archer') return null;
  const p = world.player;
  const hx = p.x - e.x;
  const hy = p.y - e.y;
  const toHero = Math.hypot(hx, hy) || 1;
  // Going for the wagon or farm in an escort or defend stage: plain chaser (the aim point is not the hero).
  if (Math.abs(toHero - dist) > 1) return null;
  out.fly = false;

  if (e.act === 0) {
    if (e.cool > 0) e.cool -= DT;
    else if (toHero <= ai.range && toHero > 40) {
      e.act = 1;
      e.actTime = ai.windup;
      e.dirX = hx / toHero;
      e.dirY = hy / toHero;
    }
  }
  if (e.act === 1) {
    e.actTime -= DT;
    if (e.actTime > ai.windup * FREEZE) {
      e.dirX = hx / toHero;
      e.dirY = hy / toHero;
    } else if (e.actTime <= 0) {
      shoot(world, e, ai.arrowSpeed, ai.arrowLife);
      e.act = 2;
      e.actTime = ai.recover;
    }
    out.dirX = e.dirX;
    out.dirY = e.dirY;
    out.speedMul = 0;
    return out;
  }
  if (e.act === 2) {
    e.actTime -= DT;
    if (e.actTime <= 0) {
      e.act = 0;
      e.cool = ai.cooldown * (0.8 + 0.5 * e.phase);
    }
    out.dirX = hx / toHero;
    out.dirY = hy / toHero;
    out.speedMul = 0;
    return out;
  }

  const nx = hx / toHero;
  const ny = hy / toHero;
  if (toHero > ai.hold) {
    out.dirX = nx;
    out.dirY = ny;
    out.speedMul = 1;
  } else if (toHero < ai.near) {
    out.dirX = -nx;
    out.dirY = -ny;
    out.speedMul = ARCHER_TUNE.retreat;
  } else {
    // Between the two: circle slowly, each archer its own way round.
    const side = e.id % 2 === 0 ? 1 : -1;
    out.dirX = -ny * side;
    out.dirY = nx * side;
    out.speedMul = ARCHER_TUNE.strafe;
  }
  return out;
}

/** True while the archer has its bow raised (the renderer shows the aim line and the second frame). */
export function isAiming(e: Enemy): boolean {
  return e.alive && e.act === 1 && e.def.ai?.kind === 'archer';
}

function shoot(world: World, e: Enemy, speed: number, life: number): void {
  world.arrows.push({
    alive: true,
    x: e.x + e.dirX * (e.radius + 4),
    y: e.y + e.dirY * (e.radius + 4) - 6,
    prevX: e.x,
    prevY: e.y,
    vx: e.dirX * speed,
    vy: e.dirY * speed,
    damage: e.damage,
    life,
  });
}

/** One tick of every arrow: fly, hurt the hero once on touch, drop at the end of their life. Called from World.step. */
export function updateArrows(world: World): void {
  const arrows = world.arrows;
  if (arrows.length === 0) return;
  const p = world.player;
  let write = 0;
  for (const a of arrows) {
    a.prevX = a.x;
    a.prevY = a.y;
    a.x += a.vx * DT;
    a.y += a.vy * DT;
    a.life -= DT;
    const far = Math.hypot(a.x - p.x, a.y - p.y) > MAX_RANGE;
    if (a.life <= 0 || far) continue;
    // A dash slips past arrows; a hero still in the safe moment after a hit takes the arrow as a harmless thump.
    if (!p.dash && Math.hypot(a.x - p.x, a.y - p.y) < ARROW_RADIUS + p.radius * BODY) {
      world.hurtPlayer(a.damage);
      continue;
    }
    arrows[write++] = a;
  }
  arrows.length = write;
}
