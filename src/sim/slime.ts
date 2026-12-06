import type { MonsterPuddle, SlimeAttack, SlimeHop } from '../data/monsters';
import type { Steer } from './behaviour';
import { DT } from './constants';
import type { Enemy, SlimeTint } from './types';
import type { World } from './world';

/**
 * The slime family (data in src/data/monsters.ts `ai: { kind: 'slime' }`, design in docs/03-stages-monsters.md "ครอบครัวสไลม์").
 *
 * Every slime moves in hops: squashed on the ground for a moment (barely moving), then a quick flight forward. On average it
 * still walks at its `speed`, so the balance of the stages is unchanged. `hopPhase` is shared with the renderer, which lifts
 * the drawing during the flight and squashes it on landing (src/render/slimeMotion.ts): the sim decides, the drawing follows.
 *
 * Attacks (one per slime, `SlimeAttack`), all with a tell the player can see:
 *   act 0 hopping · act 1 wind-up (squash / puff up / swell and flash) · act 2 the leap (bump only) · act 3 recover.
 *   bump – squashes down, then leaps at the hero (the leap hurts by touch like any monster);
 *   spit – puffs up, then lobs a glob at where the hero stands; the landing spot is marked while it flies (`Glob`);
 *   boom – stops, swells and flashes, then bursts round itself. It gives no EXP when it bursts by itself.
 * Globs are plain data in `World.globs`; King Slime's goo rain uses them too (src/sim/boss.ts).
 */

/**
 * How a crowd of slimes takes turns, so the pressure stays about the same however many there are (the others keep hopping in):
 * at most `bumps` crouch or leap at once, and the next starts no sooner than `bumpGap` s after the last; at most `globs` spat
 * globs fly at once, and the next spit starts no sooner than `spitGap` s after the last. Without it every slime in reach goes on
 * the same beat and a crowd is a wall of hits. Exported for the balance tools in tools/.
 */
export const SLIME_TURNS = { bumps: 1, bumpGap: 1.6, globs: 3, spitGap: 2.2 };
/** How much of the hero's body a splash must reach (the hero's radius times this): a near miss is a miss. */
const BODY = 0.6;

/** A glob of goo in flight: from (x0, y0) to (tx, ty) over `time` seconds, `height` px high at the top of its arc. */
export interface Glob {
  alive: boolean;
  x0: number;
  y0: number;
  tx: number;
  ty: number;
  /** Seconds flown so far, and the whole flight. */
  t: number;
  time: number;
  height: number;
  /** Height it starts from (the slime's mouth, the King's top). */
  z0: number;
  damage: number;
  /** Splash radius where it lands. */
  splash: number;
  puddle: MonsterPuddle | null;
  tint: SlimeTint;
}

/** Where a slime is in its hop, 0..1: 0 is the landing, the share `1 - air` after it is on the ground, the rest in the air. */
export function hopPhase(e: Enemy, hop: SlimeHop, time: number): number {
  const p = time / hop.period + e.phase;
  return p - Math.floor(p);
}

/** Speed multiplier at a point of the hop: slow on the ground, fast in the air, 1 on average. */
function hopSpeed(phase: number, hop: SlimeHop): number {
  const ground = 1 - hop.air;
  if (phase < ground) return hop.creep;
  return (1 - ground * hop.creep) / hop.air;
}

/** True while a slime is in the air between hops (looks only; it still touches). */
export function inAir(phase: number, hop: SlimeHop): boolean {
  return phase >= 1 - hop.air;
}

/** Where the slime wants to go this tick (see the file comment). Returns the shared `out`. */
export function steerSlime(world: World, e: Enemy, dx: number, dy: number, dist: number, out: Steer): Steer | null {
  const ai = e.def.ai;
  if (!ai || ai.kind !== 'slime') return null;
  out.fly = false;
  const attack = ai.attack;
  const p = world.player;
  const hx = p.x - e.x;
  const hy = p.y - e.y;
  const toHero = Math.hypot(hx, hy) || 1;
  // Going for the wagon or farm (escort and defend stages): just hop there. Attacks are for the hero.
  const forHero = Math.abs(toHero - dist) <= 1;
  if (attack && (e.act !== 0 || forHero)) {
    const acting = act(world, e, attack, hx / toHero, hy / toHero, toHero, out);
    if (acting) return acting;
  }
  out.dirX = dx / dist;
  out.dirY = dy / dist;
  out.speedMul = hopSpeed(hopPhase(e, ai.hop, world.time), ai.hop);
  return out;
}

/** Runs the attack's steps; null while it is just hopping (act 0 with nothing to start). */
function act(world: World, e: Enemy, a: SlimeAttack, nx: number, ny: number, dist: number, out: Steer): Steer | null {
  if (e.act === 0) {
    if (e.cool > 0) {
      e.cool -= DT;
      return null;
    }
    if (!canStart(world, a, dist)) return null;
    const t = turns(world);
    if (a.kind === 'bump') {
      t.bumps++;
      t.nextBump = world.time + SLIME_TURNS.bumpGap;
    } else if (a.kind === 'spit') t.nextSpit = world.time + SLIME_TURNS.spitGap;
    e.act = 1;
    e.actTime = a.kind === 'boom' ? a.fuse : a.windup;
    e.dirX = nx;
    e.dirY = ny;
  }
  e.actTime -= DT;
  out.dirX = e.dirX;
  out.dirY = e.dirY;
  out.speedMul = 0;

  if (e.act === 1) {
    // Wind-up: stand still. The bump aims as it crouches and keeps that line (like a wolf), so a hero who moves steps out of it;
    // the spit turns to the hero until it lets go (its glob is slow and its landing spot is marked).
    if (a.kind === 'spit') {
      e.dirX = nx;
      e.dirY = ny;
    }
    if (e.actTime > 0) return out;
    if (a.kind === 'boom') {
      burst(world, e, a);
      return out;
    }
    if (a.kind === 'spit') {
      spit(world, e, a);
      e.act = 3;
      e.actTime = a.recover;
      return out;
    }
    e.act = 2;
    e.actTime = a.leapTime;
  }
  if (e.act === 2 && a.kind === 'bump') {
    // The leap is an absolute speed, so a slow slime still leaps quickly (frost slows it, a little).
    out.speedMul = a.leapSpeed / Math.max(1, e.speed);
    if (e.actTime <= 0) {
      e.act = 3;
      e.actTime = a.recover;
    }
    return out;
  }
  // Recover: wobble in place, then wait out the cooldown hopping as usual.
  if (e.actTime <= 0) {
    e.act = 0;
    e.cool = (a.kind === 'boom' ? 0 : a.cooldown) * (0.75 + 0.5 * e.phase);
  }
  return out;
}

function canStart(world: World, a: SlimeAttack, dist: number): boolean {
  if (dist > a.range) return false;
  if (a.kind === 'boom') return true;
  const t = turns(world);
  if (a.kind === 'spit') return dist >= a.near && world.time >= t.nextSpit && countSpit(world) < SLIME_TURNS.globs;
  return world.time >= t.nextBump && t.bumps < SLIME_TURNS.bumps;
}

/** Whose turn it is (SLIME_TURNS): crouching or leaping slimes, counted once per tick and kept up to date as more start. */
interface Turns {
  time: number;
  bumps: number;
  nextBump: number;
  nextSpit: number;
}

const turnsOf = new WeakMap<World, Turns>();

function turns(world: World): Turns {
  let t = turnsOf.get(world);
  if (!t) {
    t = { time: -1, bumps: 0, nextBump: 0, nextSpit: 0 };
    turnsOf.set(world, t);
  }
  if (t.time !== world.time) {
    t.time = world.time;
    t.bumps = 0;
    for (const e of world.enemies) {
      const ai = e.def.ai;
      if (e.alive && (e.act === 1 || e.act === 2) && ai?.kind === 'slime' && ai.attack?.kind === 'bump') t.bumps++;
    }
  }
  return t;
}

function countSpit(world: World): number {
  let n = 0;
  for (const g of world.globs) if (g.tint === 'toxic') n++;
  return n;
}

/** The spit: one glob at the spot the hero stands on now. A hero who keeps moving is not there when it lands. */
function spit(world: World, e: Enemy, a: Extract<SlimeAttack, { kind: 'spit' }>): void {
  const p = world.player;
  const mouthX = e.x + e.dirX * e.radius * 0.6;
  const mouthY = e.y + e.dirY * e.radius * 0.6;
  launchGlob(world, {
    x0: mouthX, y0: mouthY, tx: p.x, ty: p.y, z0: 10 * e.scale, damage: e.damage * a.damage, splash: a.splash * Math.sqrt(e.scale),
    puddle: a.puddle, tint: 'toxic',
  });
}

/** The boom slime bursts: it hurts the hero within reach and is gone (no EXP: it was not killed). */
function burst(world: World, e: Enemy, a: Extract<SlimeAttack, { kind: 'boom' }>): void {
  const radius = a.radius * Math.sqrt(e.scale);
  world.addEffect({ kind: 'blast', x: e.x, y: e.y, radius, color: 'fire', life: 0.42, maxLife: 0.42 });
  world.emit({ type: 'splat', x: e.x, y: e.y, radius, tint: 'boom' });
  world.emit({ type: 'shake', strength: 0.007, duration: 200 });
  world.emit({ type: 'impact', big: false });
  const p = world.player;
  if (!p.dash && Math.hypot(p.x - e.x, p.y - e.y) < radius + p.radius * BODY) world.hurtPlayer(e.damage * a.damage);
  world.removeEnemy(e);
}

/** A glob to throw: everything but its flight, which comes from the distance. */
export interface GlobThrow {
  x0: number;
  y0: number;
  tx: number;
  ty: number;
  z0: number;
  damage: number;
  splash: number;
  puddle: MonsterPuddle | null;
  tint: SlimeTint;
  /** Seconds in the air (from the distance when left out) and the arc's height (likewise). */
  time?: number;
  height?: number;
}

/** Throws a glob. Slow enough to see and step away from: about 0.55 s close up, 1 s across the screen. */
export function launchGlob(world: World, g: GlobThrow): void {
  const dist = Math.hypot(g.tx - g.x0, g.ty - g.y0);
  world.globs.push({
    alive: true, x0: g.x0, y0: g.y0, tx: g.tx, ty: g.ty, t: 0,
    time: g.time ?? Math.min(1.05, Math.max(0.55, 0.42 + dist / 380)),
    height: g.height ?? 22 + dist * 0.2,
    z0: g.z0, damage: g.damage, splash: g.splash, puddle: g.puddle, tint: g.tint,
  });
}

/** Where a glob is: ground point and height, `t` seconds into its flight. */
export function globAt(g: Glob, t: number): { x: number; y: number; z: number; u: number } {
  const u = Math.min(1, Math.max(0, t / g.time));
  return {
    x: g.x0 + (g.tx - g.x0) * u,
    y: g.y0 + (g.ty - g.y0) * u,
    z: g.z0 * (1 - u) + 4 * g.height * u * (1 - u),
    u,
  };
}

/** One tick of every glob: fly, and splash where it lands. Called from World.step. */
export function updateGlobs(world: World): void {
  const globs = world.globs;
  if (globs.length === 0) return;
  const p = world.player;
  let write = 0;
  for (const g of globs) {
    g.t += DT;
    if (g.t < g.time) {
      globs[write++] = g;
      continue;
    }
    g.alive = false;
    world.emit({ type: 'splat', x: g.tx, y: g.ty, radius: g.splash, tint: g.tint });
    if (!p.dash && Math.hypot(p.x - g.tx, p.y - g.ty) < g.splash + p.radius * BODY) world.hurtPlayer(g.damage);
    const puddle = g.puddle;
    if (puddle) {
      world.hazards.push({
        alive: true, x: g.tx, y: g.ty, radius: puddle.radius, dps: puddle.dps, life: puddle.life, maxLife: puddle.life,
        kind: puddle.kind, slow: puddle.slow,
      });
    }
  }
  globs.length = write;
}

/** What a slime is doing, for the renderer: its attack and how far along the current step is (0..1). */
export interface SlimeAction {
  attack: SlimeAttack['kind'];
  /** 1 wind-up, 2 leap, 3 recover. */
  step: 1 | 2 | 3;
  progress: number;
}

export function slimeAction(e: Enemy): SlimeAction | null {
  const ai = e.def.ai;
  if (!ai || ai.kind !== 'slime' || !ai.attack || e.act === 0) return null;
  const a = ai.attack;
  const step = e.act as 1 | 2 | 3;
  const total = step === 1 ? (a.kind === 'boom' ? a.fuse : a.windup) : step === 2 ? (a.kind === 'bump' ? a.leapTime : 1) : a.kind === 'boom' ? 1 : a.recover;
  return { attack: a.kind, step, progress: Math.min(1, Math.max(0, 1 - e.actTime / total)) };
}

/** A boom slime about to burst: the reach to draw, and how close it is (0..1). */
export function boomFuse(e: Enemy): { radius: number; progress: number } | null {
  const ai = e.def.ai;
  if (!e.alive || !ai || ai.kind !== 'slime' || ai.attack?.kind !== 'boom' || e.act !== 1) return null;
  return { radius: ai.attack.radius * Math.sqrt(e.scale), progress: Math.min(1, 1 - e.actTime / ai.attack.fuse) };
}
