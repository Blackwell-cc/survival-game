import { MAX_SKILL_LEVEL, SKILLS, skillStats, type SkillDef } from '../data/skills';
import { DT } from './constants';
import type { Enemy, OwnedSkill } from './types';
import type { World } from './world';

/**
 * Frost Orbit, the mage's `frostRing` (owner 2026-12-05, docs/02 "เอฟเฟกต์สกิลแบบเกมมืออาชีพ"): ice shards circle the
 * hero like bullets. A shard that touches a monster hurts it, slows it and breaks in a small burst; every `recall` seconds
 * the broken ones are called back all at once, with a flash of cold light.
 *
 * Below the top level it comes and goes (owner 2026-12-06: "always on felt like cheating"): casting it calls the whole
 * set for `duration` seconds (a little longer each level), then the shards that are left break apart and the skill waits
 * out the rest of its cooldown. At the top level it never stops: that is what makes the top level worth reaching.
 *
 * Lv1 3 shards · Lv2 4 · Lv3 6 bigger crystals · Lv4 7 · Lv5 (top) an inner ring of 8 lances that also freeze what they
 * hit, plus an outer ring of 10 crystals turning the other way. Pure sim: src/render/frostOrbitFx.ts draws it from
 * `world.frost` and the frost effects.
 *
 * The prologue's Hero of Legend (world.legend, owner 2026-12-06: "much wider, spinning much faster, like a spinning
 * saw"): both rings are `frostReach` times wider and turn `frostSpin` times faster, and the shards never break: each one
 * cuts every monster it passes, and the same monster again after `frostRehit` seconds.
 */

/** Inner ring turn speed in radians per second, and the outer ring's (the other way round). */
export const FROST_SPEED = 2.6;
export const FROST_OUTER_SPEED = -1.9;
/** The outer ring's distance from the hero as a share of the inner ring's. */
export const FROST_OUTER_RADIUS = 1.32;
/** How close a shard's centre must come to a monster's edge to hit it: small shards (Lv1–2), crystals (Lv3+), lances (top). */
const REACH = { small: 7, big: 9, lance: 11 };
const SLOW_TIME = 1.2;
const KNOCKBACK = 25;
/** A breaking shard bursts: monsters within the skill's `splash` of it take this share of the hit (and the slow). */
const SPLASH_SHARE = 0.5;
/** Top level: an inner lance hits this much harder than a crystal. */
const LANCE_POWER = 1.3;
/** Bosses shrug off most of a freeze. */
const BOSS_FREEZE_SHARE = 0.3;
/** Each skill level after the first makes the window this much longer (Lv1 4 s, Lv4 about 5 s). */
const WINDOW_STEP = 0.08;
/** Crates and barrels in a shard's path break; checked every this many ticks, which is plenty at orbit speed. */
const PROP_EVERY = 6;
/** How long the renderer plays the summon flash and a shard breaking. */
const SUMMON_LIFE = 0.55;
const SHATTER_LIFE = 0.4;

export interface FrostShard {
  /** 0 the inner ring, 1 the outer ring (top level only). */
  ring: 0 | 1;
  /** Its place on its ring. */
  slot: number;
  alive: boolean;
}

export interface FrostOrbit {
  /** The skill level the shards were laid out for. */
  level: number;
  /** The legend's saw: when each monster was last cut (world seconds). */
  cutAt?: WeakMap<Enemy, number>;
  /** The legend's saw: cuts so far, so only every third shows a burst. */
  cuts?: number;
  angle: number;
  outerAngle: number;
  shards: FrostShard[];
  ticks: number;
  /** Below the top level: seconds left in this window (0 = the shards are gone until the next cast). */
  active: number;
  /** Below the top level, during a window: seconds until the broken shards are called back. */
  recall: number;
}

export interface FrostLayout {
  level: number;
  maxed: boolean;
  radius: number;
  count: number;
  outerRadius: number;
  outerCount: number;
  /** How many times the normal speed the rings turn (the legend's saw; 1 otherwise). */
  spin: number;
  /** The legend's saw: shards never break; a monster can be cut again after this many seconds (0 = shards break). */
  rehit: number;
}

/** The hero's Frost Orbit, if they have it. */
export function frostSkill(world: World): OwnedSkill | undefined {
  return world.player.skills.find((s) => SKILLS[s.id].kind === 'shards');
}

export function frostLayout(world: World, owned: OwnedSkill): FrostLayout {
  const def = SKILLS[owned.id];
  const stats = skillStats(def, owned.level);
  const maxed = owned.level >= MAX_SKILL_LEVEL;
  const legend = world.legend;
  const radius = stats.radius * world.player.areaMul * (legend?.frostReach ?? 1);
  return {
    level: owned.level,
    maxed,
    radius,
    count: stats.count,
    outerRadius: radius * FROST_OUTER_RADIUS,
    outerCount: maxed ? (def.outerCount ?? 0) : 0,
    spin: legend?.frostSpin ?? 1,
    rehit: legend?.frostRehit ?? 0,
  };
}

/** Seconds between two calls of the broken shards (before the hero's cooldown bonus), shorter each level. */
function recallSeconds(def: SkillDef, level: number): number {
  return (def.recall ?? 1) * (1 - 0.05 * (level - 1));
}

/** How long one window lasts below the top level. */
function windowSeconds(def: SkillDef, level: number): number {
  return (def.duration ?? 4) * (1 + WINDOW_STEP * (level - 1));
}

/**
 * The skill's cooldown after a cast, before the hero's cooldown bonus: the time between two windows below the top level,
 * and at the top level the time between two calls of the broken shards.
 */
export function frostCooldown(owned: OwnedSkill): number {
  const def = SKILLS[owned.id];
  return owned.level >= MAX_SKILL_LEVEL ? recallSeconds(def, owned.level) : skillStats(def, owned.level).cooldown;
}

/**
 * Where a shard is on the ground round the hero at hx,hy, `ahead` seconds after the last tick (0..DT, for drawing
 * between ticks), and the angle of its place on the ring.
 */
export function shardPoint(
  orbit: FrostOrbit,
  layout: FrostLayout,
  shard: FrostShard,
  hx: number,
  hy: number,
  ahead = 0,
): { x: number; y: number; angle: number } {
  const outer = shard.ring === 1;
  const count = outer ? layout.outerCount : layout.count;
  const base = outer ? orbit.outerAngle + FROST_OUTER_SPEED * layout.spin * ahead : orbit.angle + FROST_SPEED * layout.spin * ahead;
  const angle = base + (shard.slot / Math.max(1, count)) * Math.PI * 2;
  const r = outer ? layout.outerRadius : layout.radius;
  return { x: hx + Math.cos(angle) * r, y: hy + Math.sin(angle) * r, angle };
}

function makeShards(layout: FrostLayout, alive: boolean): FrostShard[] {
  const shards: FrostShard[] = [];
  for (let k = 0; k < layout.count; k++) shards.push({ ring: 0, slot: k, alive });
  for (let k = 0; k < layout.outerCount; k++) shards.push({ ring: 1, slot: k, alive });
  return shards;
}

/**
 * The orbit for the hero's current skill level. A new or levelled-up set is laid out again: whole (with the summon flash)
 * at the top level or in the middle of a window, else empty until the next cast.
 */
function orbitFor(world: World, owned: OwnedSkill): FrostOrbit {
  const old = world.frost;
  if (old && old.level === owned.level) return old;
  const layout = frostLayout(world, owned);
  const active = layout.maxed ? 0 : (old?.active ?? 0);
  const on = layout.maxed || active > 0;
  const orbit: FrostOrbit = {
    level: owned.level,
    angle: old?.angle ?? 0,
    outerAngle: old?.outerAngle ?? 0,
    shards: makeShards(layout, on),
    ticks: 0,
    active,
    recall: old?.recall ?? 0,
  };
  world.frost = orbit;
  if (on) summonEffect(world, 1);
  return orbit;
}

/** Every tick: turn the rings, run the window, and break each shard that touches a monster on it. */
export function updateFrostOrbit(world: World): void {
  const owned = frostSkill(world);
  if (!owned) {
    world.frost = null;
    return;
  }
  const p = world.player;
  const orbit = orbitFor(world, owned);
  const layout = frostLayout(world, owned);
  const def = SKILLS[owned.id];
  orbit.angle += FROST_SPEED * layout.spin * DT;
  orbit.outerAngle += FROST_OUTER_SPEED * layout.spin * DT;
  orbit.ticks++;
  if (!layout.maxed && orbit.active > 0) {
    orbit.active -= DT;
    if (orbit.active <= 0) {
      endWindow(world, orbit, layout);
      return;
    }
    orbit.recall -= DT;
    if (orbit.recall <= 0) {
      callBack(world, orbit);
      orbit.recall = recallSeconds(def, owned.level) * p.cooldownMul;
    }
  }
  const damage = skillStats(def, owned.level).power * p.atk * (p.buffTime > 0 ? 1 + p.buffDamage : 1);
  const props = orbit.ticks % PROP_EVERY === 0;
  const splash = (def.splash ?? 0) * p.areaMul * (layout.level >= 3 ? 1.2 : 1);
  if (layout.rehit > 0) {
    sawCuts(world, orbit, layout, damage, def);
    return;
  }
  for (const shard of orbit.shards) {
    if (!shard.alive) continue;
    const at = shardPoint(orbit, layout, shard, p.x, p.y);
    const lance = layout.maxed && shard.ring === 0;
    const reach = lance ? REACH.lance : layout.level >= 3 ? REACH.big : REACH.small;
    if (props) world.hitPropsCircle(at.x, at.y, reach);
    let target = null as Enemy | null;
    world.forEachEnemyNear(at.x, at.y, reach, (e) => {
      if (!target && e.z <= 10) target = e;
    });
    if (!target) continue;
    shard.alive = false;
    const hit = lance ? damage * LANCE_POWER : damage;
    world.damageEnemy(target, hit, p.x, p.y, KNOCKBACK);
    chill(target, def.slow ?? 0);
    if (splash > 0) {
      const struck = target;
      world.forEachEnemyNear(at.x, at.y, splash, (e) => {
        if (e === struck || e.z > 10) return;
        world.damageEnemy(e, hit * SPLASH_SHARE, at.x, at.y, KNOCKBACK);
        chill(e, def.slow ?? 0);
      });
    }
    if (lance && def.freeze && target.alive) {
      const time = def.freeze * (target.def.boss ? BOSS_FREEZE_SHARE : 1);
      target.stunTime = Math.max(target.stunTime, time);
      world.addEffect({ kind: 'frostFreeze', x: target.x, y: target.y, scale: target.scale, life: time, maxLife: time });
    }
    world.addEffect({ kind: 'frostShatter', x: at.x, y: at.y, big: layout.level >= 3, life: SHATTER_LIFE, maxLife: SHATTER_LIFE });
  }
}

/** The legend's saw: every whole shard cuts each monster it passes (each monster at most every `rehit` seconds); none break. */
function sawCuts(world: World, orbit: FrostOrbit, layout: FrostLayout, damage: number, def: SkillDef): void {
  const p = world.player;
  const cutAt = (orbit.cutAt ??= new WeakMap<Enemy, number>());
  for (const shard of orbit.shards) {
    if (!shard.alive) continue;
    const at = shardPoint(orbit, layout, shard, p.x, p.y);
    const lance = layout.maxed && shard.ring === 0;
    const reach = (lance ? REACH.lance : REACH.big) * 1.5;
    world.forEachEnemyNear(at.x, at.y, reach, (e) => {
      if (e.z > 10 || !e.alive) return;
      const last = cutAt.get(e);
      if (last !== undefined && world.time - last < layout.rehit) return;
      cutAt.set(e, world.time);
      world.damageEnemy(e, lance ? damage * LANCE_POWER : damage, p.x, p.y, KNOCKBACK);
      chill(e, def.slow ?? 0);
      if (lance && def.freeze && e.alive) {
        const time = def.freeze * (e.def.boss ? BOSS_FREEZE_SHARE : 1);
        e.stunTime = Math.max(e.stunTime, time);
      }
      orbit.cuts = (orbit.cuts ?? 0) + 1;
      if (orbit.cuts % 3 === 0) world.addEffect({ kind: 'frostShatter', x: e.x, y: e.y, big: true, life: SHATTER_LIFE, maxLife: SHATTER_LIFE });
    });
  }
}

function chill(e: Enemy, slow: number): void {
  e.slow = Math.max(e.slow, slow);
  e.slowTime = Math.max(e.slowTime, SLOW_TIME);
}

/** The window is over: the shards that are left break apart where they are. */
function endWindow(world: World, orbit: FrostOrbit, layout: FrostLayout): void {
  orbit.active = 0;
  const p = world.player;
  for (const shard of orbit.shards) {
    if (!shard.alive) continue;
    shard.alive = false;
    const at = shardPoint(orbit, layout, shard, p.x, p.y);
    world.addEffect({ kind: 'frostShatter', x: at.x, y: at.y, big: layout.level >= 3, life: SHATTER_LIFE, maxLife: SHATTER_LIFE });
  }
}

function summonEffect(world: World, share: number): void {
  world.addEffect({ kind: 'frostSummon', x: world.player.x, y: world.player.y, share, life: SUMMON_LIFE, maxLife: SUMMON_LIFE });
}

/** Brings every broken shard back at once, with the summon flash. False when every shard was still whole. */
function callBack(world: World, orbit: FrostOrbit): boolean {
  let called = 0;
  for (const shard of orbit.shards) {
    if (shard.alive) continue;
    shard.alive = true;
    called++;
  }
  if (!called) return false;
  summonEffect(world, called / orbit.shards.length);
  return true;
}

/**
 * The skill goes off. Below the top level: a new window starts with the whole set. At the top level: the broken shards
 * are called back; false when none were broken, so the skill looks again shortly and calls the next broken one back at
 * once (its cooldown is the shortest time between two calls).
 */
export function castFrostOrbit(world: World): boolean {
  const owned = frostSkill(world);
  if (!owned) return false;
  const orbit = orbitFor(world, owned);
  if (owned.level >= MAX_SKILL_LEVEL) return callBack(world, orbit);
  const def = SKILLS[owned.id];
  orbit.active = windowSeconds(def, owned.level);
  orbit.recall = recallSeconds(def, owned.level) * world.player.cooldownMul;
  for (const shard of orbit.shards) shard.alive = true;
  summonEffect(world, 1);
  return true;
}
