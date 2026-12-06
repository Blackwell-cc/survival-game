import { DT } from './constants';
import type { BossBrain } from './boss';
import { bossHit, laneLength } from './bossKit';
import type { World } from './world';

/**
 * The Wolf Alpha (boss of mushroom stage 5, art/prompts/24-boss-wolf-alpha.md): the pack's big leader. He prowls after the
 * hero and every few seconds does one of two things, each with a wind-up the player can see:
 *   charge – crouches (the howl sheet's first frame) while warning circles line up along the lane to where the hero stands,
 *            then dashes down the lane and hurts whatever he runs into;
 *   howl   – sits up and howls (the sheet's second frame): circles mark the grass, then pack wolves jump out of them.
 * Below half HP he is furious: he rests less, winds up faster, dashes faster and calls more wolves.
 * All numbers are here; tune them here. State is on `BossBrain.alpha`; the renderer reads `alphaPose` to pick the sheet.
 */
export type AlphaAttack = 'charge' | 'howl';
type Phase = 'windup' | 'dash' | 'rest';

export interface AlphaState {
  /** The attack in progress, or null while prowling. */
  attack: AlphaAttack | null;
  phase: Phase;
  /** Seconds since this phase began, and how long the wind-up lasts. */
  cast: number;
  windup: number;
  /** A charge: where the dash starts and its unit direction, how far it goes and how far it has gone. */
  dx: number;
  dy: number;
  length: number;
  travelled: number;
  hit: boolean;
  last: AlphaAttack | null;
  /** Where the called wolves will appear. */
  marks: { x: number; y: number }[];
  angry: boolean;
}

/** Index 0 = calm, 1 = furious (below half HP). */
const CHASE = [3.0, 1.9] as const;
const WINDUP: Record<AlphaAttack, readonly [number, number]> = { charge: [0.95, 0.7], howl: [1.3, 1.0] };
const REST: Record<AlphaAttack, number> = { charge: 0.7, howl: 0.6 };
const CHARGE = { speed: [440, 560], over: 120, max: 460, damage: 24, hitRadius: 46, lane: 5 } as const;
const HOWL = { count: [3, 5], wolfHp: 0.7, near: 90, far: 210, warn: 28 } as const;
/** The monster cap leaves this much room for called wolves (like King Slime's minions). */
const HEADROOM = 40;

export function createAlphaState(): AlphaState {
  return { attack: null, phase: 'rest', cast: 0, windup: 0, dx: 1, dy: 0, length: 0, travelled: 0, hit: false, last: null, marks: [], angry: false };
}

export function alphaChaseTime(a: AlphaState): number {
  return CHASE[a.angry ? 1 : 0];
}

/** Which sheet and frame the renderer shows: running (the move sheet), crouched or howling (the howl sheet's frames 0 and 1). */
export function alphaPose(a: AlphaState): 'run' | 'crouch' | 'howl' {
  if (!a.attack) return 'run';
  if (a.attack === 'charge') return a.phase === 'windup' ? 'crouch' : 'run';
  return a.phase === 'windup' ? 'crouch' : 'howl';
}

export function updateAlpha(world: World, brain: BossBrain, a: AlphaState): void {
  const boss = brain.enemy;
  if (!a.angry && boss.hp < boss.maxHp / 2) enrage(world, brain, a);

  if (brain.state === 'chase') {
    brain.timer -= DT;
    if (brain.timer <= 0) startAttack(world, brain, a);
    return;
  }

  a.cast += DT;
  const attack = a.attack;
  if (!attack) return;
  if (a.phase === 'windup') {
    if (a.cast < a.windup) return;
    a.cast = 0;
    if (attack === 'howl') {
      release(world, a);
      a.phase = 'rest';
    } else {
      a.phase = 'dash';
    }
    return;
  }
  if (a.phase === 'dash') {
    dash(world, brain, a);
    return;
  }
  if (a.cast < REST[attack]) return;
  a.attack = null;
  brain.state = 'chase';
  brain.timer = alphaChaseTime(a);
}

function startAttack(world: World, brain: BossBrain, a: AlphaState): void {
  const boss = brain.enemy;
  const level = a.angry ? 1 : 0;
  // Never the same attack three times running: after a charge comes a howl, then it is anyone's guess.
  const attack: AlphaAttack = a.last === 'charge' ? 'howl' : a.last === 'howl' ? 'charge' : world.rng.chance(0.6) ? 'charge' : 'howl';
  a.attack = attack;
  a.last = attack;
  a.phase = 'windup';
  a.cast = 0;
  a.windup = WINDUP[attack][level];
  a.marks = [];
  a.hit = false;
  a.travelled = 0;
  brain.state = 'cast';

  if (attack === 'charge') {
    // The lane runs from him through where the hero stands and a little past; circles on the grass mark it.
    const p = world.player;
    const dx = p.x - boss.x;
    const dy = p.y - boss.y;
    const d = Math.hypot(dx, dy) || 1;
    a.dx = dx / d;
    a.dy = dy / d;
    // Stopped by the map's edge, so he never runs out of the field (where the hero can't reach him).
    a.length = laneLength(world, boss.x, boss.y, a.dx, a.dy, Math.min(CHARGE.max, d + CHARGE.over), boss.radius);
    for (let k = 1; k <= CHARGE.lane; k++) {
      const along = (a.length * k) / CHARGE.lane;
      const mark = { x: boss.x + a.dx * along, y: boss.y + a.dy * along };
      a.marks.push(mark);
      world.addEffect({ kind: 'telegraph', x: mark.x, y: mark.y, radius: CHARGE.hitRadius, life: a.windup, maxLife: a.windup });
    }
    return;
  }
  const count = HOWL.count[level];
  for (let k = 0; k < count; k++) {
    const angle = (k / count) * Math.PI * 2 + world.rng.range(0, 0.9);
    const dist = world.rng.range(HOWL.near, HOWL.far);
    const spot = world.clearSpot(boss.x + Math.cos(angle) * dist, boss.y + Math.sin(angle) * dist);
    a.marks.push(spot);
    world.addEffect({ kind: 'telegraph', x: spot.x, y: spot.y, radius: HOWL.warn, life: a.windup, maxLife: a.windup });
  }
}

/** One tick of the dash: he runs down the lane and hurts the hero once if he catches them. */
function dash(world: World, brain: BossBrain, a: AlphaState): void {
  const boss = brain.enemy;
  const speed = CHARGE.speed[a.angry ? 1 : 0];
  const step = Math.min(speed * DT, a.length - a.travelled);
  boss.x += a.dx * step;
  boss.y += a.dy * step;
  a.travelled += step;
  const p = world.player;
  if (!a.hit && Math.hypot(p.x - boss.x, p.y - boss.y) < CHARGE.hitRadius + p.radius) {
    a.hit = true;
    world.hurtPlayer(bossHit(boss, CHARGE.damage));
    world.emit({ type: 'impact', big: true });
  }
  if (a.travelled < a.length - 0.01) return;
  world.addEffect({ kind: 'blast', x: boss.x, y: boss.y, radius: 70, color: 'steel', life: 0.3, maxLife: 0.3 });
  world.emit({ type: 'shake', strength: 0.01, duration: 250 });
  a.phase = 'rest';
  a.cast = 0;
}

function release(world: World, a: AlphaState): void {
  const room = world.roomForMonsters(HEADROOM);
  a.marks.forEach((m, i) => {
    world.addEffect({ kind: 'blast', x: m.x, y: m.y, radius: 34, color: 'steel', life: 0.25, maxLife: 0.25 });
    if (i >= room) return;
    const wolf = world.spawnEnemy('wolf', m.x, m.y);
    wolf.hp = wolf.maxHp = Math.max(1, Math.round(wolf.maxHp * HOWL.wolfHp));
  });
  world.emit({ type: 'impact', big: false });
}

function enrage(world: World, brain: BossBrain, a: AlphaState): void {
  a.angry = true;
  brain.angry = true;
  world.emit({ type: 'bossAngry' });
  world.emit({ type: 'shake', strength: 0.012, duration: 450 });
  const boss = brain.enemy;
  world.addEffect({ kind: 'blast', x: boss.x, y: boss.y, radius: 150, color: 'steel', life: 0.4, maxLife: 0.4 });
  // Don't wait out a long prowl: the next attack comes soon after the roar.
  if (brain.state === 'chase') brain.timer = Math.min(brain.timer, 1.2);
}
