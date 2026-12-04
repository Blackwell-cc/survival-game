import { SKILLS, skillStats, type SkillDef, type SkillId } from '../data/skills';
import { DT } from './constants';
import type { Enemy, OwnedSkill, ProjectileKind } from './types';
import type { World } from './world';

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
/** Bosses shrug off most of a stun. */
const BOSS_STUN_SHARE = 0.3;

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
  const cast: Cast = {
    def,
    level: owned.level,
    damage: stats.power * p.atk * (p.buffTime > 0 ? 1 + p.buffDamage : 1),
    radius: stats.radius * p.areaMul,
    count: stats.count,
  };
  if (def.mobility && (p.dash || (!manual && !isSurrounded(world)))) return null;
  const fired = useSkill(world, cast, manual);
  if (!fired) return null;
  if (def.kind !== 'aura') world.emit({ type: 'cast', skill: def.id });
  return stats.cooldown * p.cooldownMul;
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
    case 'aura':
      fireAura(world, cast);
      return true;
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
  for (let k = 0; k < cast.count; k++) {
    const angle = base + (k * Math.PI * 2) / cast.count;
    world.forEachEnemyNear(p.x, p.y, cast.radius, (e) => {
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const dist = Math.hypot(dx, dy);
      const off = Math.abs(wrapAngle(Math.atan2(dy, dx) - angle));
      if (dist < e.radius + p.radius || off <= spread / 2 + e.radius / Math.max(dist, 1)) {
        world.damageEnemy(e, cast.damage, p.x, p.y, cast.def.knockback ?? 0);
      }
    });
    world.hitPropsArc(p.x, p.y, cast.radius, angle, spread);
    world.addEffect({ kind: 'arc', skill: cast.def.id, x: p.x, y: p.y, angle, spread, radius: cast.radius, life: 0.18, maxLife: 0.18 });
  }
}

function fireNova(world: World, cast: Cast): void {
  const p = world.player;
  const stun = cast.def.stun ?? 0;
  world.forEachEnemyNear(p.x, p.y, cast.radius, (e) => {
    world.damageEnemy(e, cast.damage, p.x, p.y, cast.def.knockback ?? 0);
    if (stun > 0) e.stunTime = Math.max(e.stunTime, stun * (e.def.boss ? BOSS_STUN_SHARE : 1));
  });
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
  const speed = cast.def.speed ?? 250;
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
      pierce: cast.def.pierce ?? 0,
      life: cast.def.life ?? 1.5,
      splash: (cast.def.splash ?? 0) * world.player.areaMul,
      knockback: cast.def.knockback ?? 0,
      slow: cast.def.slow ?? 0,
      hitIds: [],
    });
  }
  return true;
}

function fireAura(world: World, cast: Cast): void {
  const p = world.player;
  const slow = cast.def.slow ?? 0;
  world.forEachEnemyNear(p.x, p.y, cast.radius, (e) => {
    world.damageEnemy(e, cast.damage, p.x, p.y, 0);
    e.slow = Math.max(e.slow, slow);
    e.slowTime = Math.max(e.slowTime, 0.6);
  });
  world.hitPropsCircle(p.x, p.y, cast.radius);
}

/** Where the Spinning Blades are now: their distance from the hero, how many, and the first one's angle. Null without the skill. */
export function orbitBlades(world: World): { radius: number; count: number; angle: number } | null {
  const p = world.player;
  const owned = p.skills.find((s) => SKILLS[s.id].kind === 'orbit');
  if (!owned) return null;
  const stats = skillStats(SKILLS[owned.id], owned.level);
  return { radius: stats.radius * p.areaMul, count: stats.count, angle: world.time * ORBIT_SPEED };
}

/** Spinning Blades: each sword hits the monsters it is passing over (each monster once per tick). */
function fireOrbit(world: World, cast: Cast): void {
  const p = world.player;
  const base = world.time * ORBIT_SPEED;
  const hit = new Set<Enemy>();
  for (let k = 0; k < cast.count; k++) {
    const a = base + (k / cast.count) * Math.PI * 2;
    const bx = p.x + Math.cos(a) * cast.radius;
    const by = p.y + Math.sin(a) * cast.radius;
    world.forEachEnemyNear(bx, by, ORBIT_HIT, (e) => {
      if (e.z > 10 || hit.has(e)) return;
      hit.add(e);
      world.damageEnemy(e, cast.damage, p.x, p.y, cast.def.knockback ?? 0);
    });
    world.hitPropsCircle(bx, by, ORBIT_HIT);
  }
}

function fireChain(world: World, cast: Cast): boolean {
  const p = world.player;
  let current = world.nearestEnemy(p.x, p.y, cast.radius);
  if (!current) return false;
  const points = [p.x, p.y];
  const hit: Enemy[] = [];
  for (let k = 0; k < cast.count && current; k++) {
    hit.push(current);
    points.push(current.x, current.y);
    world.damageEnemy(current, cast.damage, current.x, current.y, 0);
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
    });
  }
  return targets.length > 0;
}

function fireBuff(world: World, cast: Cast): void {
  const p = world.player;
  p.buffTime = cast.def.duration ?? 3;
  p.buffDamage = (cast.def.buffDamage ?? 0) + 0.1 * (cast.level - 1);
  p.buffSpeed = cast.def.buffSpeed ?? 0;
  // The shout also shoves nearby monsters back, giving the warrior a moment of room.
  world.forEachEnemyNear(p.x, p.y, cast.radius, (e) => world.pushEnemy(e, p.x, p.y, 220 * p.knockbackMul));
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
}

/** Counts meteor warnings down and lands the ones that are due. */
export function updateStrikes(world: World): void {
  let write = 0;
  for (const strike of world.strikes) {
    strike.timer -= DT;
    if (strike.timer > 0) {
      world.strikes[write++] = strike;
      continue;
    }
    world.forEachEnemyNear(strike.x, strike.y, strike.radius, (e) =>
      world.damageEnemy(e, strike.damage, strike.x, strike.y, strike.knockback),
    );
    world.hitPropsCircle(strike.x, strike.y, strike.radius);
    world.addEffect({ kind: 'blast', x: strike.x, y: strike.y, radius: strike.radius, color: STRIKE_COLOR[strike.skill] ?? 'fire', skill: strike.skill, life: 0.3, maxLife: 0.3 });
    world.emit({ type: 'shake', strength: strike.skill === 'thunderStorm' ? 0.002 : 0.004, duration: 120 });
    world.emit({ type: 'impact', big: false });
  }
  world.strikes.length = write;
}

function wrapAngle(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}
