import { SKILLS, skillStats, type SkillDef, type SkillId } from '../data/skills';
import { DT } from './constants';
import type { Enemy, OwnedSkill, ProjectileKind } from './types';
import type { World } from './world';

/** Seconds to wait before trying again when a skill has nothing to aim at. */
const RETRY = 0.2;
/** How far "aim at the nearest monster" skills look. */
const AIM_RANGE = 420;
const MULTI_SHOT_GAP = 0.2;

const PROJECTILE_KIND: Partial<Record<SkillId, ProjectileKind>> = {
  stoneThrow: 'stone',
  fireball: 'fireball',
  swordWave: 'wave',
};

interface Cast {
  def: SkillDef;
  level: number;
  damage: number;
  radius: number;
  count: number;
}

/** Uses one skill and returns the seconds until it may fire again. */
export function fireSkill(world: World, owned: OwnedSkill): number {
  const p = world.player;
  const def = SKILLS[owned.id];
  const stats = skillStats(def, owned.level);
  const cast: Cast = {
    def,
    level: owned.level,
    damage: stats.damage * p.damageMul * (p.buffTime > 0 ? 1 + p.buffDamage : 1),
    radius: stats.radius * p.areaMul,
    count: stats.count,
  };
  const cooldown = stats.cooldown * p.cooldownMul;
  const fired = useSkill(world, cast);
  if (!fired) return RETRY;
  if (def.kind !== 'aura') world.emit({ type: 'cast', skill: def.id });
  return cooldown;
}

/** Returns false when there was nothing to aim at, so the skill tries again soon. */
function useSkill(world: World, cast: Cast): boolean {
  switch (cast.def.kind) {
    case 'arc':
      fireArc(world, cast);
      return true;
    case 'nova':
      fireNova(world, cast);
      return true;
    case 'projectile':
      return fireProjectiles(world, cast);
    case 'aura':
      fireAura(world, cast);
      return true;
    case 'chain':
      return fireChain(world, cast);
    case 'meteor':
      return fireMeteors(world, cast);
    case 'buff':
      fireBuff(world, cast);
      return true;
  }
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
    world.addEffect({ kind: 'arc', skill: cast.def.id, x: p.x, y: p.y, angle, spread, radius: cast.radius, life: 0.18, maxLife: 0.18 });
  }
}

function fireNova(world: World, cast: Cast): void {
  const p = world.player;
  world.forEachEnemyNear(p.x, p.y, cast.radius, (e) => world.damageEnemy(e, cast.damage, p.x, p.y, cast.def.knockback ?? 0));
  world.addEffect({ kind: 'ring', skill: cast.def.id, x: p.x, y: p.y, radius: cast.radius, life: 0.25, maxLife: 0.25 });
}

function fireProjectiles(world: World, cast: Cast): boolean {
  const p = world.player;
  let angle: number;
  if (cast.def.aim === 'facing') {
    angle = Math.atan2(p.faceY, p.faceX);
  } else {
    const target = world.nearestEnemy(p.x, p.y, AIM_RANGE);
    if (!target) return false;
    angle = Math.atan2(target.y - p.y, target.x - p.x);
  }
  const speed = cast.def.speed ?? 250;
  for (let k = 0; k < cast.count; k++) {
    const a = angle + (k - (cast.count - 1) / 2) * MULTI_SHOT_GAP;
    world.projectiles.push({
      alive: true,
      kind: PROJECTILE_KIND[cast.def.id] ?? 'stone',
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
    e.slowTime = 0.6;
  });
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
  world.forEachEnemyNear(p.x, p.y, cast.radius, (e) => world.pushEnemy(e, p.x, p.y, 220));
  world.addEffect({ kind: 'ring', skill: cast.def.id, x: p.x, y: p.y, radius: cast.radius, life: 0.4, maxLife: 0.4 });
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
    world.addEffect({ kind: 'blast', x: strike.x, y: strike.y, radius: strike.radius, color: 'fire', life: 0.3, maxLife: 0.3 });
    world.emit({ type: 'shake', strength: 0.004, duration: 120 });
    world.emit({ type: 'impact', big: false });
  }
  world.strikes.length = write;
}

function wrapAngle(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}
