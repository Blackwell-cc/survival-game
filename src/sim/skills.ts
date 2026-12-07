import type { LegendSkillBoost } from '../data/prologue';
import { MAX_FORM, MAX_SKILL_LEVEL, SKILLS, skillStats, type SkillDef, type SkillId } from '../data/skills';
import { DT } from './constants';
import type { Enemy, OwnedSkill, ProjectileKind, Strike } from './types';
import type { World } from './world';
import { castFrostOrbit, frostCooldown } from './frostOrbit';

/** Seconds to wait before an automatic skill tries again when it had nothing to aim at. */
export const RETRY = 0.2;
/** How far "aim at the nearest monster" skills look. */
const AIM_RANGE = 420;
const MULTI_SHOT_GAP = 0.2;
/** Movement skills fire on their own only when at least this many monsters are this close. */
const SURROUNDED_COUNT = 4;
const SURROUNDED_RANGE = 72;
/** Mana Shield goes up on its own only when a monster is this close. */
const SHIELD_TRIGGER_RANGE = 110;

const PROJECTILE_KIND: Partial<Record<SkillId, ProjectileKind>> = {
  magicBolt: 'bolt',
  fireball: 'fireball',
  swordWave: 'wave',
  iceLance: 'lance',
};

/** Spinning Blades: how fast the swords circle (radians per second) and how close a sword must pass to hit. */
export const ORBIT_SPEED = 3.4;
const ORBIT_HIT = 15;
/** What each landing strike looks like (sim only picks the colour; the renderer draws it). */
const STRIKE_COLOR: Partial<Record<SkillId, 'fire' | 'steel' | 'storm'>> = { meteor: 'fire', skyBlades: 'steel', thunderStorm: 'storm' };

interface Cast {
  def: SkillDef;
  level: number;
  /** At the top level: the skill's max form (MAX_FORM in src/data/skills.ts). */
  maxed: boolean;
  damage: number;
  radius: number;
  count: number;
}

/**
 * Uses one skill and returns the seconds until it may fire again, or null when it did not fire (nothing
 * to aim at, or an automatic movement skill that is waiting until the hero is surrounded).
 * `manual`: the player pressed the button, so movement skills and the shield go off right away, and
 * shots with no monster in range fly the way the hero faces.
 */
export function fireSkill(world: World, owned: OwnedSkill, manual = false): number | null {
  const p = world.player;
  const def = SKILLS[owned.id];
  const stats = skillStats(def, owned.level);
  const extra = legendExtra(world, def.id);
  const cast: Cast = {
    def,
    level: owned.level,
    maxed: owned.level >= MAX_SKILL_LEVEL,
    damage: stats.power * p.atk * (p.buffTime > 0 ? 1 + p.buffDamage : 1) * (extra?.power ?? 1),
    radius: stats.radius * p.areaMul * (extra?.radius ?? 1),
    count: stats.count + (extra?.count ?? 0),
  };
  if (def.mobility && (p.dash || (!manual && !isSurrounded(world)))) return null;
  const fired = useSkill(world, cast, manual);
  if (!fired) return null;
  world.emit({ type: 'cast', skill: def.id });
  // Frost Orbit: the wait between windows, or at its top level between two calls of its broken shards.
  return (def.kind === 'shards' ? frostCooldown(owned) : stats.cooldown) * p.cooldownMul * (extra?.cooldown ?? 1);
}

/** The prologue legend's extras for one skill (src/data/prologue.ts LEGEND_BOOST.skills), or none. */
function legendExtra(world: World, id: SkillId): LegendSkillBoost | undefined {
  return world.legend?.skills[id];
}

/** How fast the Spinning Blades circle (the legend's turn faster). */
function orbitSpeed(world: World): number {
  return ORBIT_SPEED * (world.legend?.orbitSpin ?? 1);
}

/** Returns false when there was nothing to aim at, so the skill tries again soon. */
function useSkill(world: World, cast: Cast, manual: boolean): boolean {
  switch (cast.def.kind) {
    case 'arc':
      fireArc(world, cast);
      return true;
    case 'nova':
      fireNova(world, cast);
      return true;
    case 'projectile':
      return fireProjectiles(world, cast, manual);
    case 'shards':
      return castFrostOrbit(world);
    case 'orbit':
      fireOrbit(world, cast);
      return true;
    case 'chain':
      return fireChain(world, cast);
    case 'meteor':
      return fireMeteors(world, cast);
    case 'buff':
      fireBuff(world, cast);
      return true;
    case 'dash':
      fireDash(world, cast);
      return true;
    case 'shield':
      return fireShield(world, cast, manual);
    case 'blink':
      fireBlink(world, cast);
      return true;
  }
}

function isSurrounded(world: World): boolean {
  const p = world.player;
  let count = 0;
  world.forEachEnemyNear(p.x, p.y, SURROUNDED_RANGE, (e) => {
    if (e.z < 10) count++;
  });
  return count >= SURROUNDED_COUNT;
}

function fireArc(world: World, cast: Cast): void {
  const p = world.player;
  const target = world.nearestEnemy(p.x, p.y, cast.radius * 1.6);
  const base = target ? Math.atan2(target.y - p.y, target.x - p.x) : Math.atan2(p.faceY, p.faceX);
  const spread = ((cast.def.spread ?? 90) * Math.PI) / 180;
  const stun = cast.maxed && cast.def.id === 'shieldBash' ? MAX_FORM.shieldBash.stun : 0;
  for (let k = 0; k < cast.count; k++) {
    const angle = base + (k * Math.PI * 2) / cast.count;
    world.forEachEnemyNear(p.x, p.y, cast.radius, (e) => {
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const dist = Math.hypot(dx, dy);
      const off = Math.abs(wrapAngle(Math.atan2(dy, dx) - angle));
      if (dist < e.radius + p.radius || off <= spread / 2 + e.radius / Math.max(dist, 1)) {
        world.damageEnemy(e, cast.damage, p.x, p.y, cast.def.knockback ?? 0);
        if (stun > 0) world.stunEnemy(e, stun);
      }
    });
    world.hitPropsArc(p.x, p.y, cast.radius, angle, spread);
    world.addEffect({ kind: 'arc', skill: cast.def.id, x: p.x, y: p.y, angle, spread, radius: cast.radius, life: 0.18, maxLife: 0.18 });
    // Broad Slash's max form: each swing also throws a short sword wave through the monsters ahead.
    if (cast.maxed && cast.def.id === 'broadSlash') {
      const wave = MAX_FORM.broadSlash;
      const extra = legendExtra(world, 'broadSlash');
      const speed = wave.speed * (extra?.speed ?? 1);
      world.projectiles.push({
        alive: true, kind: 'wave', x: p.x, y: p.y, prevX: p.x, prevY: p.y,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, radius: wave.radius * (extra?.radius ?? 1), damage: cast.damage * wave.power,
        pierce: 99, life: wave.life * (extra?.life ?? 1), splash: 0, knockback: 40, slow: 0, hitIds: [],
      });
    }
  }
  if (stun > 0) world.emit({ type: 'impact', big: false });
}

function fireNova(world: World, cast: Cast): void {
  const p = world.player;
  const stun = cast.def.stun ?? 0;
  world.forEachEnemyNear(p.x, p.y, cast.radius, (e) => {
    world.damageEnemy(e, cast.damage, p.x, p.y, cast.def.knockback ?? 0);
    if (stun > 0) world.stunEnemy(e, stun);
  });
  // Max forms of Whirl Slash and Ground Slam: a second, wider spin or slam a moment later, wherever the hero is by then.
  // The legend's whirl keeps spinning: more echoes, each wider, close together (a whirlwind).
  const echo = !cast.maxed ? null : cast.def.id === 'whirlSlash' ? MAX_FORM.whirlSlash : cast.def.id === 'groundSlam' ? MAX_FORM.groundSlam : null;
  if (echo) {
    const spins = cast.def.id === 'whirlSlash' ? 1 + (world.legend?.whirlSpins ?? 0) : 1;
    for (let k = 1; k <= spins; k++) {
      const delay = spins > 1 ? echo.delay * 0.75 * k : echo.delay;
      world.strikes.push({
        x: p.x, y: p.y, radius: cast.radius * (1 + (echo.radius - 1) * (k / spins)), damage: cast.damage * echo.power,
        knockback: cast.def.knockback ?? 0, timer: delay, delay, skill: cast.def.id, follow: true, ring: true, stun,
      });
    }
  }
  world.hitPropsCircle(p.x, p.y, cast.radius);
  world.addEffect({ kind: 'ring', skill: cast.def.id, x: p.x, y: p.y, radius: cast.radius, life: 0.25, maxLife: 0.25 });
  if (stun > 0) {
    world.emit({ type: 'shake', strength: 0.005, duration: 140 });
    world.emit({ type: 'impact', big: false });
  }
}

function fireProjectiles(world: World, cast: Cast, manual: boolean): boolean {
  const p = world.player;
  let angle: number;
  const target = cast.def.aim === 'facing' ? null : world.nearestEnemy(p.x, p.y, AIM_RANGE);
  if (target) {
    angle = Math.atan2(target.y - p.y, target.x - p.x);
  } else {
    if (cast.def.aim !== 'facing' && !manual) return false;
    angle = Math.atan2(p.faceY, p.faceX);
  }
  const id = cast.def.id;
  const extra = legendExtra(world, id);
  const speed = (cast.def.speed ?? 250) * (extra?.speed ?? 1);
  const maxed = cast.maxed;
  const life = ((cast.def.life ?? 1.5) + (maxed && id === 'magicBolt' ? MAX_FORM.magicBolt.life : 0)) * (extra?.life ?? 1);
  const splash = (cast.def.splash ?? 0) * world.player.areaMul;
  for (let k = 0; k < cast.count; k++) {
    const a = angle + (k - (cast.count - 1) / 2) * MULTI_SHOT_GAP;
    world.projectiles.push({
      alive: true,
      kind: PROJECTILE_KIND[cast.def.id] ?? 'bolt',
      x: p.x,
      y: p.y,
      prevX: p.x,
      prevY: p.y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      radius: cast.radius,
      damage: cast.damage,
      pierce: (cast.def.pierce ?? 0) + (maxed && id === 'magicBolt' ? MAX_FORM.magicBolt.pierce : 0),
      life,
      splash,
      knockback: cast.def.knockback ?? 0,
      slow: cast.def.slow ?? 0,
      hitIds: [],
      // Max forms: the bolt bounces, the fireball leaves a ring of fire, the lance freezes, the wave comes back.
      bounces: maxed && id === 'magicBolt' ? MAX_FORM.magicBolt.bounces : undefined,
      ring: maxed && id === 'fireball' ? { radius: splash * MAX_FORM.fireball.ringRadius, damage: cast.damage * MAX_FORM.fireball.ringPower } : undefined,
      stun: maxed && id === 'iceLance' ? MAX_FORM.iceLance.freeze : undefined,
      returnAt: maxed && id === 'swordWave' ? life * MAX_FORM.swordWave.returnAt : undefined,
    });
  }
  return true;
}

/** Where the Spinning Blades are now: their distance from the hero, how many, and the first one's angle. Null without the skill. */
export function orbitBlades(world: World): { radius: number; count: number; angle: number } | null {
  const p = world.player;
  const owned = p.skills.find((s) => SKILLS[s.id].kind === 'orbit');
  if (!owned) return null;
  const stats = skillStats(SKILLS[owned.id], owned.level);
  const extra = legendExtra(world, owned.id);
  return {
    radius: orbitRadius(world, stats.radius * p.areaMul * (extra?.radius ?? 1), owned.level),
    count: stats.count + (extra?.count ?? 0),
    angle: world.time * orbitSpeed(world),
  };
}

/** Spinning Blades' max form: the ring swings out wide and back in, once every MAX_FORM.bladeOrbit.period seconds. */
function orbitRadius(world: World, radius: number, level: number): number {
  if (level < MAX_SKILL_LEVEL) return radius;
  const { reach, period } = MAX_FORM.bladeOrbit;
  return radius * (1 + reach * (1 - Math.cos((world.time / period) * Math.PI * 2)) * 0.5);
}

/** Spinning Blades: each sword hits the monsters it is passing over (each monster once per tick). */
function fireOrbit(world: World, cast: Cast): void {
  const p = world.player;
  const base = world.time * orbitSpeed(world);
  const hit = new Set<Enemy>();
  const radius = orbitRadius(world, cast.radius, cast.level);
  // The legend's bigger swords cut a wider path.
  const reach = ORBIT_HIT * (legendExtra(world, cast.def.id)?.radius ?? 1) * (world.legend ? 1.6 : 1);
  for (let k = 0; k < cast.count; k++) {
    const a = base + (k / cast.count) * Math.PI * 2;
    const bx = p.x + Math.cos(a) * radius;
    const by = p.y + Math.sin(a) * radius;
    world.forEachEnemyNear(bx, by, reach, (e) => {
      if (e.z > 10 || hit.has(e)) return;
      hit.add(e);
      world.damageEnemy(e, cast.damage, p.x, p.y, cast.def.knockback ?? 0);
    });
    world.hitPropsCircle(bx, by, reach);
  }
}

function fireChain(world: World, cast: Cast): boolean {
  const p = world.player;
  let current = world.nearestEnemy(p.x, p.y, cast.radius);
  if (!current) return false;
  const points = [p.x, p.y];
  const hit: Enemy[] = [];
  // Max form: two more jumps, and every monster struck stands paralysed for a moment.
  const jumps = cast.count + (cast.maxed ? MAX_FORM.chainLightning.jumps : 0);
  const stun = cast.maxed ? MAX_FORM.chainLightning.stun : 0;
  for (let k = 0; k < jumps && current; k++) {
    hit.push(current);
    points.push(current.x, current.y);
    world.damageEnemy(current, cast.damage, current.x, current.y, 0);
    if (stun > 0) world.stunEnemy(current, stun);
    current = world.nearestEnemy(current.x, current.y, cast.def.chainRange ?? 100, hit);
  }
  world.addEffect({ kind: 'chain', points, life: 0.2, maxLife: 0.2 });
  return true;
}

function fireMeteors(world: World, cast: Cast): boolean {
  const p = world.player;
  const delay = cast.def.delay ?? 0.7;
  const targets = world.randomEnemiesNear(p.x, p.y, world.spawnRadius * 0.7, cast.count);
  for (const target of targets) {
    world.strikes.push({
      x: target.x,
      y: target.y,
      radius: cast.radius,
      damage: cast.damage,
      knockback: cast.def.knockback ?? 0,
      timer: delay,
      delay,
      skill: cast.def.id,
      // Max forms: the meteor breaks into fragments, each lightning bolt arcs on, falling swords stun.
      shards: cast.maxed && cast.def.id === 'meteor' ? MAX_FORM.meteor.shards : undefined,
      arcs: cast.maxed && cast.def.id === 'thunderStorm' ? MAX_FORM.thunderStorm.arcs : undefined,
      stun: cast.maxed && cast.def.id === 'skyBlades' ? MAX_FORM.skyBlades.stun : undefined,
    });
  }
  return targets.length > 0;
}

function fireBuff(world: World, cast: Cast): void {
  const p = world.player;
  p.buffTime = cast.def.duration ?? 3;
  p.buffDamage = (cast.def.buffDamage ?? 0) + 0.1 * (cast.level - 1);
  p.buffSpeed = cast.def.buffSpeed ?? 0;
  // The shout also shoves nearby monsters back, giving the warrior a moment of room. Max form: further, and it heals.
  const push = cast.maxed ? MAX_FORM.warCry.push : 1;
  world.forEachEnemyNear(p.x, p.y, cast.radius, (e) => world.pushEnemy(e, p.x, p.y, 220 * push * p.knockbackMul));
  if (cast.maxed) {
    const heal = Math.min(p.maxHp - p.hp, p.maxHp * MAX_FORM.warCry.heal);
    if (heal > 0) {
      p.hp += heal;
      world.emit({ type: 'pickup', kind: 'heart', heal });
    }
  }
  world.addEffect({ kind: 'ring', skill: cast.def.id, x: p.x, y: p.y, radius: cast.radius, life: 0.4, maxLife: 0.4 });
}

/** Charge: rush ahead where the hero faces; the world moves the hero and does the hits (World.moveDash). */
function fireDash(world: World, cast: Cast): void {
  const p = world.player;
  const distance = cast.def.distance ?? 150;
  const duration = cast.def.duration ?? 0.22;
  const speed = distance / duration;
  p.dash = {
    time: duration,
    vx: p.faceX * speed,
    vy: p.faceY * speed,
    damage: cast.damage,
    radius: cast.radius,
    knockback: cast.def.knockback ?? 0,
    hitIds: [],
    endBlast: cast.maxed
      ? { damage: cast.damage * MAX_FORM.charge.power, radius: MAX_FORM.charge.radius * p.areaMul, knockback: MAX_FORM.charge.knockback }
      : undefined,
  };
  world.addEffect({
    kind: 'dash', skill: cast.def.id, x1: p.x, y1: p.y, x2: p.x + p.faceX * distance, y2: p.y + p.faceY * distance,
    life: duration + 0.15, maxLife: duration + 0.15,
  });
}

/** Mana Shield: a bubble that soaks up damage for a few seconds. Waits until a monster is close. */
function fireShield(world: World, cast: Cast, manual: boolean): boolean {
  const p = world.player;
  if (!manual && !world.nearestEnemy(p.x, p.y, SHIELD_TRIGGER_RANGE)) return false;
  const amount = p.maxHp * (cast.def.shield ?? 0.3) * (1 + 0.2 * (cast.level - 1));
  p.shield = amount;
  p.shieldMax = amount;
  p.shieldTime = cast.def.duration ?? 5;
  // Max form: the bubble bursts when it breaks or runs out (src/sim/world.ts).
  p.shieldBurst = cast.maxed ? MAX_FORM.manaShield.power * p.atk : 0;
  world.addEffect({ kind: 'ring', skill: cast.def.id, x: p.x, y: p.y, radius: cast.radius, life: 0.35, maxLife: 0.35 });
  return true;
}

/** Blink: vanish ahead where the hero faces, leaving a frost blast behind. */
function fireBlink(world: World, cast: Cast): void {
  const p = world.player;
  const fromX = p.x;
  const fromY = p.y;
  const slow = cast.def.slow ?? 0;
  world.forEachEnemyNear(fromX, fromY, cast.radius, (e) => {
    world.damageEnemy(e, cast.damage, fromX, fromY, 0);
    e.slow = Math.max(e.slow, slow);
    e.slowTime = Math.max(e.slowTime, 2);
  });
  world.hitPropsCircle(fromX, fromY, cast.radius);
  world.addEffect({ kind: 'blast', x: fromX, y: fromY, radius: cast.radius, color: 'frost', skill: 'blink', life: 0.35, maxLife: 0.35 });
  const distance = cast.def.distance ?? 160;
  p.x = p.prevX = fromX + p.faceX * distance;
  p.y = p.prevY = fromY + p.faceY * distance;
  p.invulnerable = Math.max(p.invulnerable, 0.3);
  world.addEffect({ kind: 'ring', skill: cast.def.id, x: p.x, y: p.y, radius: 30, life: 0.25, maxLife: 0.25 });
  // Max form: the same frost blast where the hero lands.
  if (!cast.maxed) return;
  const landing = cast.damage * MAX_FORM.blink.landing;
  world.forEachEnemyNear(p.x, p.y, cast.radius, (e) => {
    world.damageEnemy(e, landing, p.x, p.y, 0);
    e.slow = Math.max(e.slow, slow);
    e.slowTime = Math.max(e.slowTime, 2);
  });
  world.hitPropsCircle(p.x, p.y, cast.radius);
  world.addEffect({ kind: 'blast', x: p.x, y: p.y, radius: cast.radius, color: 'frost', skill: 'blink', landing: true, life: 0.35, maxLife: 0.35 });
}

/** Counts meteor warnings down and lands the ones that are due. */
export function updateStrikes(world: World): void {
  const p = world.player;
  const later: Strike[] = [];
  let write = 0;
  for (const strike of world.strikes) {
    strike.timer -= DT;
    if (strike.timer > 0) {
      world.strikes[write++] = strike;
      continue;
    }
    if (strike.follow) {
      strike.x = p.x;
      strike.y = p.y;
    }
    const { x, y } = strike;
    const stun = strike.stun ?? 0;
    world.forEachEnemyNear(x, y, strike.radius, (e) => {
      world.damageEnemy(e, strike.damage, x, y, strike.knockback);
      if (stun > 0) world.stunEnemy(e, stun);
    });
    world.hitPropsCircle(x, y, strike.radius);
    if (strike.ring) {
      world.addEffect({ kind: 'ring', skill: strike.skill, x, y, radius: strike.radius, life: 0.3, maxLife: 0.3 });
      if (strike.skill === 'groundSlam') world.emit({ type: 'shake', strength: 0.004, duration: 120 });
      continue;
    }
    world.addEffect({ kind: 'blast', x, y, radius: strike.radius, color: STRIKE_COLOR[strike.skill] ?? 'fire', skill: strike.skill, life: 0.3, maxLife: 0.3 });
    world.emit({ type: 'shake', strength: strike.skill === 'thunderStorm' ? 0.002 : 0.004, duration: 120 });
    world.emit({ type: 'impact', big: false });
    if (strike.shards) meteorShards(world, strike, later);
    if (strike.arcs) stormArcs(world, strike);
  }
  world.strikes.length = write;
  world.strikes.push(...later);
}

/** Meteor's max form: fragments scatter round the impact and land a moment later. */
function meteorShards(world: World, strike: Strike, out: Strike[]): void {
  const shard = MAX_FORM.meteor;
  const turn = world.rng.next() * Math.PI * 2;
  for (let k = 0; k < (strike.shards ?? 0); k++) {
    const a = turn + (k / (strike.shards ?? 1)) * Math.PI * 2;
    const dist = strike.radius * shard.spread * (0.8 + 0.4 * world.rng.next());
    out.push({
      x: strike.x + Math.cos(a) * dist, y: strike.y + Math.sin(a) * dist, radius: strike.radius * shard.radius,
      damage: strike.damage * shard.power, knockback: strike.knockback * 0.5, timer: shard.delay, delay: shard.delay, skill: strike.skill,
    });
  }
}

/** Thunderstorm's max form: each bolt arcs on to the nearest monsters round where it struck. */
function stormArcs(world: World, strike: Strike): void {
  const arc = MAX_FORM.thunderStorm;
  const hit: Enemy[] = [];
  world.forEachEnemyNear(strike.x, strike.y, strike.radius, (e) => hit.push(e));
  for (let k = 0; k < (strike.arcs ?? 0); k++) {
    const next = world.nearestEnemy(strike.x, strike.y, strike.radius + arc.range, hit);
    if (!next) break;
    hit.push(next);
    world.damageEnemy(next, strike.damage * arc.power, strike.x, strike.y, 0);
    world.addEffect({ kind: 'chain', points: [strike.x, strike.y, next.x, next.y], life: 0.18, maxLife: 0.18 });
  }
}

function wrapAngle(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}
