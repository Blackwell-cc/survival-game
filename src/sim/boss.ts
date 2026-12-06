import { alphaChaseTime, createAlphaState, updateAlpha, type AlphaState } from './alpha';
import { chiefChaseTime, createChiefState, updateChief, type ChiefState } from './chief';
import { bossHit } from './bossKit';
import { DT } from './constants';
import { createMiniState, miniChaseTime, updateMini, type MiniState } from './miniboss';
import { createQueenState, queenChaseTime, updateQueen, type QueenState } from './queen';
import { launchGlob } from './slime';
import type { Enemy } from './types';
import type { World } from './world';

/**
 * Bosses. King Slime (map 1) has two moves and takes them in turn (owner 2026-12-06: every boss needs at least two): the
 * jump – he marks where the hero stands, crouches, jumps there and slams down, splitting off small slimes and leaving a pool of
 * sticky goo that slows; and the barrage – he stops, swells and spits a spray of goo globs high into the air that rain down
 * round the hero, each landing spot marked (src/sim/slime.ts globs). Below half HP he chases less, the barrage throws more,
 * and every slam also throws a little goo.
 * Mushroom Queen (map 2, src/sim/queen.ts): walks, then stops to cast one of three telegraphed attacks.
 * Bandit Chief (meadow stage 10, src/sim/chief.ts): stomps, then stops to slam his club or call his gang.
 * Wolf Alpha (mushroom stage 5, src/sim/alpha.ts): prowls, then crouches to charge down a marked lane or howls to call the pack.
 * Stage bosses (every other zone stage, src/sim/miniboss.ts): stomp, then stop to slam a marked circle or call their kin.
 * `state` is 'chase' while the boss walks by the normal rules; any other state means the boss moves itself.
 */
export type BossState = 'chase' | 'windup' | 'jump' | 'cast' | 'spit';

export interface BossBrain {
  enemy: Enemy;
  state: BossState;
  timer: number;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  /** Mushroom Queen: below half HP she is faster and meaner (the renderer tints her). King Slime just chases more often. */
  angry: boolean;
  /** Mushroom Queen only: what she is casting, her spore orbs and so on. Null for King Slime. */
  queen: QueenState | null;
  /** Bandit Chief only: his attack state (the renderer reads `fired` to show the club up or down). Null for the others. */
  chief: ChiefState | null;
  /** Wolf Alpha only: his charge and howl state (the renderer reads it to pick the pose). Null for the others. */
  alpha: AlphaState | null;
  /** Stage bosses only: their slam and call state (the renderer reads it to squash the sprite). Null for the others. */
  mini: MiniState | null;
  /** King Slime: his next move (he takes the jump and the barrage in turn). */
  kingNext: 'jump' | 'spit';
}

const CHASE_TIME = 3.8;
const CHASE_TIME_ANGRY = 2.6;
const WINDUP_TIME = 0.8;
const JUMP_TIME = 0.75;
const JUMP_HEIGHT = 140;
const SLAM_RADIUS = 96;
const SLAM_DAMAGE = 26;
const MINIONS = 5;
const MINION_HEADROOM = 40;
/** The goo pool a slam leaves: share of the slam radius, how much it slows, seconds. */
const SLAM_GOO = { size: 0.6, slow: 0.3, life: 2.2 } as const;
/** Goo rain below half HP: globs per slam, how far round the hero they land, splash, damage share of a slam, puddle. */
const RAIN = { count: 4, spread: 150, splash: 28, damage: 0.35, puddle: { radius: 24, dps: 0, life: 2.4, slow: 0.35, kind: 'slime' } } as const;
/** The barrage: how long he swells before spitting, globs (calm, furious), how far round the hero they land, damage share of a slam. */
const BARRAGE = { windup: 0.7, rest: 0.5, count: [6, 9], spread: 170, splash: 32, damage: 0.5 } as const;

export function createBossBrain(enemy: Enemy): BossBrain {
  const queen = enemy.def.id === 'mushroomQueen' ? createQueenState() : null;
  const chief = enemy.def.id === 'banditChief' ? createChiefState() : null;
  const alpha = enemy.def.id === 'wolfAlpha' ? createAlphaState() : null;
  const mini = enemy.def.mini ? createMiniState(enemy.def.mini) : null;
  const timer = queen ? queenChaseTime(queen) : chief ? chiefChaseTime(chief) : alpha ? alphaChaseTime(alpha) : mini ? miniChaseTime(mini) : CHASE_TIME;
  return { enemy, state: 'chase', timer, fromX: 0, fromY: 0, toX: 0, toY: 0, angry: false, queen, chief, alpha, mini, kingNext: 'jump' };
}

export function updateBoss(world: World, brain: BossBrain): void {
  const boss = brain.enemy;
  if (!boss.alive) {
    // Nothing of hers lingers after the win: orbs in flight and a half-cast spore warning would hang frozen on screen.
    if (brain.queen) {
      brain.queen.orbs.length = 0;
      brain.queen.attack = null;
      brain.queen.follow = null;
    }
    return;
  }
  if (brain.queen) {
    updateQueen(world, brain, brain.queen);
    return;
  }
  if (brain.chief) {
    updateChief(world, brain, brain.chief);
    return;
  }
  if (brain.alpha) {
    updateAlpha(world, brain, brain.alpha);
    return;
  }
  if (brain.mini) {
    updateMini(world, brain, brain.mini);
    return;
  }
  brain.timer -= DT;

  if (brain.state === 'chase') {
    if (brain.timer > 0) return;
    if (brain.kingNext === 'spit') {
      // The barrage: he stops and swells, then spits.
      brain.kingNext = 'jump';
      brain.state = 'spit';
      brain.timer = BARRAGE.windup;
      brain.fromX = 0;
      return;
    }
    brain.kingNext = 'spit';
    brain.state = 'windup';
    brain.timer = WINDUP_TIME;
    brain.toX = world.player.x;
    brain.toY = world.player.y;
    const warning = WINDUP_TIME + JUMP_TIME;
    world.addEffect({ kind: 'telegraph', x: brain.toX, y: brain.toY, radius: SLAM_RADIUS, life: warning, maxLife: warning });
  } else if (brain.state === 'spit') {
    if (brain.timer > 0) return;
    if (brain.fromX === 0) {
      // fromX marks that the globs are out; he rests a moment before chasing again.
      brain.fromX = 1;
      barrage(world, boss);
      brain.timer = BARRAGE.rest;
      return;
    }
    brain.state = 'chase';
    brain.timer = boss.hp < boss.maxHp / 2 ? CHASE_TIME_ANGRY : CHASE_TIME;
  } else if (brain.state === 'windup') {
    if (brain.timer > 0) return;
    brain.state = 'jump';
    brain.timer = JUMP_TIME;
    brain.fromX = boss.x;
    brain.fromY = boss.y;
  } else {
    const t = Math.min(1, 1 - brain.timer / JUMP_TIME);
    boss.x = brain.fromX + (brain.toX - brain.fromX) * t;
    boss.y = brain.fromY + (brain.toY - brain.fromY) * t;
    boss.z = Math.sin(t * Math.PI) * JUMP_HEIGHT;
    if (brain.timer > 0) return;
    boss.z = 0;
    slam(world, boss);
    brain.state = 'chase';
    brain.timer = boss.hp < boss.maxHp / 2 ? CHASE_TIME_ANGRY : CHASE_TIME;
  }
}

function slam(world: World, boss: Enemy): void {
  world.addEffect({ kind: 'blast', x: boss.x, y: boss.y, radius: SLAM_RADIUS, color: 'slime', life: 0.35, maxLife: 0.35 });
  world.emit({ type: 'shake', strength: 0.012, duration: 300 });
  world.emit({ type: 'impact', big: true });
  const p = world.player;
  if (Math.hypot(p.x - boss.x, p.y - boss.y) < SLAM_RADIUS + p.radius) world.hurtPlayer(bossHit(boss, SLAM_DAMAGE));
  world.emit({ type: 'splat', x: boss.x, y: boss.y, radius: SLAM_RADIUS, tint: 'green' });
  const goo = SLAM_RADIUS * SLAM_GOO.size;
  world.hazards.push({ alive: true, x: boss.x, y: boss.y, radius: goo, dps: 0, life: SLAM_GOO.life, maxLife: SLAM_GOO.life, kind: 'slime', slow: SLAM_GOO.slow });
  if (boss.hp < boss.maxHp / 2) gooRain(world, boss);
  // Minions respect the monster cap (with a little headroom), so long boss fights don't pile up slimes.
  const count = Math.min(MINIONS, world.roomForMonsters(MINION_HEADROOM));
  for (let i = 0; i < count; i++) {
    const angle = (i / MINIONS) * Math.PI * 2 + world.rng.range(0, 0.6);
    world.spawnEnemy('slimeGreen', boss.x + Math.cos(angle) * 70, boss.y + Math.sin(angle) * 70);
  }
}

/** The barrage: a spray of goo globs lands round the hero, one right where the hero stands; more below half HP. */
function barrage(world: World, boss: Enemy): void {
  const p = world.player;
  const count = BARRAGE.count[boss.hp < boss.maxHp / 2 ? 1 : 0];
  world.emit({ type: 'impact', big: false });
  for (let i = 0; i < count; i++) {
    const angle = world.rng.range(0, Math.PI * 2);
    const dist = i === 0 ? 0 : world.rng.range(40, BARRAGE.spread);
    const spot = world.clearSpot(p.x + Math.cos(angle) * dist, p.y + Math.sin(angle) * dist);
    launchGlob(world, {
      x0: boss.x, y0: boss.y, tx: spot.x, ty: spot.y, z0: 60, damage: bossHit(boss, SLAM_DAMAGE * BARRAGE.damage), splash: BARRAGE.splash,
      puddle: RAIN.puddle, tint: 'green', time: 0.9 + i * 0.1, height: 190,
    });
  }
}

/** Below half HP: goo thrown high from the slam lands round the hero, one glob right where the hero stands. */
function gooRain(world: World, boss: Enemy): void {
  const p = world.player;
  for (let i = 0; i < RAIN.count; i++) {
    const angle = world.rng.range(0, Math.PI * 2);
    const dist = i === 0 ? 0 : world.rng.range(40, RAIN.spread);
    const spot = world.clearSpot(p.x + Math.cos(angle) * dist, p.y + Math.sin(angle) * dist);
    launchGlob(world, {
      x0: boss.x, y0: boss.y, tx: spot.x, ty: spot.y, z0: 60, damage: bossHit(boss, SLAM_DAMAGE * RAIN.damage), splash: RAIN.splash,
      puddle: RAIN.puddle, tint: 'green', time: 0.95 + i * 0.12, height: 170,
    });
  }
}
