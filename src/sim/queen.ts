import { DT } from './constants';
import type { BossBrain } from './boss';
import { bossHit } from './bossKit';
import type { Effect, Enemy } from './types';
import type { World } from './world';

/**
 * Mushroom Queen (boss of map 2). She walks slowly at the hero, then every few seconds stops and casts one of
 * three attacks, each with a wind-up the player can see:
 *   spores  – spokes light up round her, then a ring of spore orbs flies out along them (weave between the spokes);
 *   summon  – circles mark the ground, then mushroom sprouts burst out of them;
 *   patches – circles (one follows the hero) mark where poison mushrooms will pop, hurting anyone on top and
 *             leaving a poison patch behind.
 * Below half HP she is furious: she rests less, winds up faster, throws more of everything and rings twice.
 * All numbers are here; tune them here.
 */
export type QueenAttack = 'spores' | 'summon' | 'patches';

export interface SporeOrb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
}

export interface QueenState {
  /** The attack being cast, or null while walking. */
  attack: QueenAttack | null;
  /** Attacks left in this cycle (every attack once, in random order, before any repeats). */
  next: QueenAttack[];
  last: QueenAttack | null;
  /** Seconds since this wind-up (or rest) began, and how long the wind-up lasts. */
  cast: number;
  windup: number;
  /** True once the attack has gone off and she is resting. */
  fired: boolean;
  /** Spores: angle of the first spoke, how many, and how many rings are still to come. */
  spokeAngle: number;
  spokes: number;
  waves: number;
  /** Where summoned sprouts or poison mushrooms will appear. The first poison mark follows the hero. */
  marks: { x: number; y: number }[];
  /** The ground warning that follows the hero (patches), so its position can be moved. */
  follow: Effect | null;
  orbs: SporeOrb[];
  angry: boolean;
}

/** Index 0 = calm, 1 = furious (below half HP). */
const CHASE = [3.4, 1.9] as const;
const WINDUP: Record<QueenAttack, readonly [number, number]> = { spores: [1.05, 0.8], summon: [1.15, 0.85], patches: [1.35, 1.0] };
const REST: Record<QueenAttack, number> = { spores: 0.5, summon: 0.6, patches: 0.5 };
/** Chance she goes straight into another attack when furious. */
const CHAIN = 0.35;

const ORB = { count: [14, 16], speed: [150, 180], radius: 10, damage: 18, life: 4.4, gap: 0.85 } as const;
const SUMMON = { count: [4, 6], minionHp: 0.45, near: 110, far: 230, warn: 30 } as const;
/** Sprouts may go this far over the monster cap. */
const SUMMON_HEADROOM = 30;
const PATCH = { count: [4, 6], radius: 56, damage: 28, dps: 9, life: 4.5, spread: [70, 240] } as const;

const ORDER: readonly QueenAttack[] = ['spores', 'patches', 'summon'];

export function createQueenState(): QueenState {
  return {
    attack: null, next: [], last: null, cast: 0, windup: 0, fired: false,
    spokeAngle: 0, spokes: 0, waves: 0, marks: [], follow: null, orbs: [], angry: false,
  };
}

export function queenChaseTime(q: QueenState): number {
  return CHASE[q.angry ? 1 : 0];
}

export function updateQueen(world: World, brain: BossBrain, q: QueenState): void {
  const boss = brain.enemy;
  if (!q.angry && boss.hp < boss.maxHp / 2) enrage(world, brain, q);
  moveOrbs(world, q, boss);

  if (brain.state === 'chase') {
    brain.timer -= DT;
    if (brain.timer <= 0) startCast(world, brain, q);
    return;
  }

  q.cast += DT;
  const attack = q.attack;
  if (!attack) return;
  if (!q.fired) {
    if (attack === 'patches') followHero(world, q);
    if (q.cast < q.windup) return;
    release(world, boss, q, attack);
    q.fired = true;
    q.cast = 0;
    return;
  }
  if (attack === 'spores' && q.waves > 0) {
    // A furious queen rings twice: the second ring's spokes light up between the first ring's.
    q.waves--;
    q.fired = false;
    q.windup = ORB.gap;
    q.spokeAngle += Math.PI / q.spokes;
    q.cast = 0;
    return;
  }
  if (q.cast < REST[attack]) return;
  q.attack = null;
  brain.state = 'chase';
  brain.timer = q.angry && world.rng.chance(CHAIN) ? 0.45 : queenChaseTime(q);
}

function startCast(world: World, brain: BossBrain, q: QueenState): void {
  if (q.next.length === 0) {
    q.next = world.rng.shuffle([...ORDER]);
    // The same attack never comes twice in a row, even across two cycles.
    if (q.next[0] === q.last) q.next.push(q.next.shift() as QueenAttack);
  }
  const attack = q.next.shift() as QueenAttack;
  const boss = brain.enemy;
  const level = q.angry ? 1 : 0;
  q.attack = attack;
  q.last = attack;
  q.cast = 0;
  q.fired = false;
  q.windup = WINDUP[attack][level];
  q.follow = null;
  brain.state = 'cast';

  if (attack === 'spores') {
    q.spokes = ORB.count[level];
    q.spokeAngle = world.rng.range(0, Math.PI * 2);
    q.waves = q.angry ? 1 : 0;
  } else if (attack === 'summon') {
    q.marks = [];
    const count = SUMMON.count[level];
    for (let k = 0; k < count; k++) {
      const angle = (k / count) * Math.PI * 2 + world.rng.range(0, 0.9);
      const dist = world.rng.range(SUMMON.near, SUMMON.far);
      q.marks.push(world.clearSpot(boss.x + Math.cos(angle) * dist, boss.y + Math.sin(angle) * dist));
      world.addEffect({ kind: 'telegraph', x: q.marks[k].x, y: q.marks[k].y, radius: SUMMON.warn, life: q.windup, maxLife: q.windup });
    }
  } else {
    q.marks = [];
    const p = world.player;
    const count = PATCH.count[level];
    for (let k = 0; k < count; k++) {
      let x = p.x;
      let y = p.y;
      if (k > 0) {
        const angle = world.rng.range(0, Math.PI * 2);
        const dist = world.rng.range(PATCH.spread[0], PATCH.spread[1]);
        ({ x, y } = world.clearSpot(p.x + Math.cos(angle) * dist, p.y + Math.sin(angle) * dist));
      }
      q.marks.push({ x, y });
      const fx: Effect = { kind: 'telegraph', x, y, radius: PATCH.radius, life: q.windup, maxLife: q.windup };
      world.addEffect(fx);
      if (k === 0) q.follow = fx;
    }
  }
}

/** The first poison mark trails the hero until the last third of the wind-up, then holds still so it can be dodged. */
function followHero(world: World, q: QueenState): void {
  const fx = q.follow;
  if (!fx || fx.kind !== 'telegraph' || q.cast > q.windup * 0.66) return;
  const p = world.player;
  fx.x = q.marks[0].x = p.x;
  fx.y = q.marks[0].y = p.y;
}

function release(world: World, boss: Enemy, q: QueenState, attack: QueenAttack): void {
  if (attack === 'spores') {
    const level = q.angry ? 1 : 0;
    const speed = ORB.speed[level];
    for (let k = 0; k < q.spokes; k++) {
      const angle = q.spokeAngle + (k / q.spokes) * Math.PI * 2;
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      q.orbs.push({ x: boss.x + c * boss.radius * 0.7, y: boss.y + s * boss.radius * 0.7, vx: c * speed, vy: s * speed, age: 0 });
    }
    world.emit({ type: 'impact', big: false });
  } else if (attack === 'summon') {
    // Like every other boss, her sprouts respect the stage's monster cap (with a little headroom).
    for (const m of q.marks.slice(0, world.roomForMonsters(SUMMON_HEADROOM))) {
      const minion = world.spawnEnemy('mushroom', m.x, m.y);
      minion.hp = minion.maxHp = Math.max(1, Math.round(minion.maxHp * SUMMON.minionHp));
      world.addEffect({ kind: 'blast', x: m.x, y: m.y, radius: 36, color: 'slime', life: 0.25, maxLife: 0.25 });
    }
    world.emit({ type: 'impact', big: false });
  } else {
    const p = world.player;
    for (const m of q.marks) {
      world.addEffect({ kind: 'blast', x: m.x, y: m.y, radius: PATCH.radius, color: 'slime', life: 0.3, maxLife: 0.3 });
      world.hazards.push({ alive: true, x: m.x, y: m.y, radius: PATCH.radius, dps: bossHit(boss, PATCH.dps), life: PATCH.life, maxLife: PATCH.life, kind: 'poison' });
      if (Math.hypot(p.x - m.x, p.y - m.y) < PATCH.radius + p.radius) world.hurtPlayer(bossHit(boss, PATCH.damage));
    }
    world.emit({ type: 'shake', strength: 0.008, duration: 220 });
    world.emit({ type: 'impact', big: false });
  }
  q.follow = null;
}

function moveOrbs(world: World, q: QueenState, boss: Enemy): void {
  const p = world.player;
  let write = 0;
  for (const orb of q.orbs) {
    orb.x += orb.vx * DT;
    orb.y += orb.vy * DT;
    orb.age += DT;
    if (orb.age > ORB.life) continue;
    // An orb bursts on the hero; while the hero is safe (just hit, or dashing) it flies on through.
    if (Math.hypot(p.x - orb.x, p.y - orb.y) < ORB.radius + p.radius && p.invulnerable <= 0 && !p.dash) {
      world.hurtPlayer(bossHit(boss, ORB.damage));
      continue;
    }
    q.orbs[write++] = orb;
  }
  q.orbs.length = write;
}

function enrage(world: World, brain: BossBrain, q: QueenState): void {
  q.angry = true;
  brain.angry = true;
  world.emit({ type: 'bossAngry' });
  world.emit({ type: 'shake', strength: 0.012, duration: 450 });
  const boss = brain.enemy;
  world.addEffect({ kind: 'blast', x: boss.x, y: boss.y, radius: 150, color: 'slime', life: 0.4, maxLife: 0.4 });
  // Don't wait out a long walk: the next attack comes soon after the roar.
  if (brain.state === 'chase') brain.timer = Math.min(brain.timer, 1.2);
}
