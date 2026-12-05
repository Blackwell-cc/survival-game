import type { MiniBossDef } from '../data/monsters';
import { DT } from './constants';
import type { BossBrain } from './boss';
import type { SlimeTint } from './types';
import type { World } from './world';

/**
 * The stage boss every zone stage ends with (the zone-boss stages 5 and 10 keep their own bosses). A big copy of one of
 * the stage's monsters (`MonsterDef.mini` in src/data/monsters.ts). It stomps after the hero and every few seconds stops
 * to wind up one of its moves, each with a warning the player can see:
 *   slam   – a circle on the ground in front of it, then everyone inside is hit;
 *   call   – circles mark the grass, then its kin jump out of them;
 *   charge – it crouches while circles mark a lane through where the hero stands, then dashes down the lane;
 *   rain   – circles mark the ground round the hero (one right under them), then each bursts: goo, poison or spores
 *            that leave a puddle, or a volley of arrows.
 * Every stage boss has at least two moves (owner 2026-12-06: "every boss needs at least 2 skills, more patterns"). It uses
 * each of its moves once, in a shuffled order, before any repeats, and never the same move twice running.
 * Below half HP it rests less, winds up faster, dashes faster and calls and throws more. State is on `BossBrain.mini`;
 * the renderer reads `attack` and `fired` to squash and stretch it. All the numbers that are the same for every stage boss
 * are here.
 */
export type MiniAttack = 'slam' | 'call' | 'charge' | 'rain';

export interface MiniState {
  def: MiniBossDef;
  /** The move being wound up, or null while stomping. */
  attack: MiniAttack | null;
  /** Seconds since this wind-up (or rest) began, and how long the wind-up lasts. */
  cast: number;
  windup: number;
  /** True once the move went off (for a charge: once the dash starts) and until it rests. */
  fired: boolean;
  last: MiniAttack | null;
  /** Moves still to use in this round (each move once before any repeats). */
  bag: MiniAttack[];
  marks: { x: number; y: number }[];
  angry: boolean;
  /** A charge: its unit direction, how far it goes, how far it has gone, whether it is running now and whether it hit. */
  dx: number;
  dy: number;
  length: number;
  travelled: number;
  dashing: boolean;
  hit: boolean;
}

/** Index 0 = calm, 1 = furious (below half HP). */
const CHASE = [3.4, 2.2] as const;
const WINDUP: Record<MiniAttack, readonly [number, number]> = { slam: [1.0, 0.78], call: [1.2, 0.95], charge: [0.95, 0.72], rain: [1.15, 0.9] };
const REST: Record<MiniAttack, number> = { slam: 0.7, call: 0.55, charge: 0.65, rain: 0.6 };
/** How far in front of the boss the stomp lands at most. */
const SLAM_REACH = 60;
const CALL = { hp: 0.6, near: 80, far: 190, warn: 26 } as const;
/** Charge: the lane runs this far past the hero, never longer than `max`; `marks` circles show it; furious dashes are faster. */
const CHARGE = { over: 110, max: 400, marks: 5, angrySpeed: 1.25 } as const;
/** Rain: the extra circles land this far from the hero; a furious boss throws `angry` more. */
const RAIN = { near: 45, far: 150, angry: 2 } as const;
/** The monster cap leaves this much room for called monsters (like King Slime's minions). */
const HEADROOM = 40;
const SLIME_TINT: Partial<Record<string, SlimeTint>> = { toxic: 'toxic', goo: 'goo', slime: 'green' };

export function createMiniState(def: MiniBossDef): MiniState {
  return {
    def, attack: null, cast: 0, windup: 0, fired: false, last: null, bag: [], marks: [], angry: false,
    dx: 1, dy: 0, length: 0, travelled: 0, dashing: false, hit: false,
  };
}

export function miniChaseTime(s: MiniState): number {
  return CHASE[s.angry ? 1 : 0];
}

/** The moves this boss has, in the order the def lists them. */
export function miniMoves(def: MiniBossDef): MiniAttack[] {
  const moves: MiniAttack[] = [];
  if (def.slam) moves.push('slam');
  if (def.call) moves.push('call');
  if (def.charge) moves.push('charge');
  if (def.rain) moves.push('rain');
  return moves;
}

export function updateMini(world: World, brain: BossBrain, s: MiniState): void {
  const boss = brain.enemy;
  if (!s.angry && boss.hp < boss.maxHp / 2) enrage(world, brain, s);

  if (brain.state === 'chase') {
    brain.timer -= DT;
    if (brain.timer <= 0) startAttack(world, brain, s);
    return;
  }

  s.cast += DT;
  const attack = s.attack;
  if (!attack) return;
  if (s.dashing) {
    dash(world, brain, s);
    return;
  }
  if (!s.fired) {
    if (s.cast < s.windup) return;
    s.fired = true;
    s.cast = 0;
    if (attack === 'charge') s.dashing = true;
    else release(world, brain, s, attack);
    return;
  }
  if (s.cast < REST[attack]) return;
  s.attack = null;
  brain.state = 'chase';
  brain.timer = miniChaseTime(s);
}

/** The next move: from a shuffled round of all its moves, never the one it just did, and only a stomp it can reach. */
function pickMove(world: World, s: MiniState, near: boolean): MiniAttack | null {
  const moves = miniMoves(s.def);
  if (moves.length === 0) return null;
  if (s.bag.length === 0) {
    s.bag = [...moves];
    for (let i = s.bag.length - 1; i > 0; i--) {
      const j = world.rng.int(i + 1);
      [s.bag[i], s.bag[j]] = [s.bag[j], s.bag[i]];
    }
  }
  const usable = (m: MiniAttack) => (m !== 'slam' || near) && (m !== s.last || moves.length === 1);
  let index = s.bag.findIndex(usable);
  if (index < 0) {
    // Everything left in the round is a stomp it can't reach (or the move it just did): take any other move it has.
    const other = moves.find(usable);
    return other ?? null;
  }
  const [move] = s.bag.splice(index, 1);
  return move;
}

function startAttack(world: World, brain: BossBrain, s: MiniState): void {
  const boss = brain.enemy;
  const def = s.def;
  const level = s.angry ? 1 : 0;
  const p = world.player;
  const distance = Math.hypot(p.x - boss.x, p.y - boss.y);
  const attack = pickMove(world, s, !def.slam || distance <= def.slam.start);
  if (!attack) {
    // Only a stomp, and the hero is out of reach: walk closer and try again.
    brain.timer = 0.4;
    return;
  }
  s.attack = attack;
  s.last = attack;
  s.cast = 0;
  s.fired = false;
  s.dashing = false;
  s.hit = false;
  s.travelled = 0;
  s.windup = WINDUP[attack][level];
  s.marks = [];
  brain.state = 'cast';
  const warn = (x: number, y: number, radius: number) =>
    world.addEffect({ kind: 'telegraph', x, y, radius, life: s.windup, maxLife: s.windup });

  if (attack === 'slam' && def.slam) {
    const dx = p.x - boss.x;
    const dy = p.y - boss.y;
    const d = Math.hypot(dx, dy) || 1;
    const reach = Math.min(SLAM_REACH, d);
    const mark = { x: boss.x + (dx / d) * reach, y: boss.y + (dy / d) * reach };
    s.marks.push(mark);
    warn(mark.x, mark.y, def.slam.radius);
  } else if (attack === 'call' && def.call) {
    const [lo, hi] = def.call.count;
    const count = lo + world.rng.int(hi - lo + 1) + (s.angry ? 1 + world.rng.int(2) : 0);
    for (let k = 0; k < count; k++) {
      const angle = (k / count) * Math.PI * 2 + world.rng.range(0, 0.9);
      const dist = world.rng.range(CALL.near, CALL.far);
      const spot = world.clearSpot(boss.x + Math.cos(angle) * dist, boss.y + Math.sin(angle) * dist);
      s.marks.push(spot);
      warn(spot.x, spot.y, CALL.warn);
    }
  } else if (attack === 'charge') {
    // The lane runs from the boss through where the hero stands and a little past, inside the map; circles mark it.
    const d = distance || 1;
    s.dx = (p.x - boss.x) / d;
    s.dy = (p.y - boss.y) / d;
    s.length = laneLength(world, boss.x, boss.y, s.dx, s.dy, Math.min(CHARGE.max, d + CHARGE.over), boss.radius);
    const width = boss.radius + 6;
    for (let k = 1; k <= CHARGE.marks; k++) {
      const along = (s.length * k) / CHARGE.marks;
      const mark = { x: boss.x + s.dx * along, y: boss.y + s.dy * along };
      s.marks.push(mark);
      warn(mark.x, mark.y, width);
    }
  } else if (attack === 'rain' && def.rain) {
    const count = def.rain.count + (s.angry ? RAIN.angry : 0);
    for (let k = 0; k < count; k++) {
      const angle = world.rng.range(0, Math.PI * 2);
      const dist = k === 0 ? 0 : world.rng.range(RAIN.near, RAIN.far);
      const spot = world.clearSpot(p.x + Math.cos(angle) * dist, p.y + Math.sin(angle) * dist);
      s.marks.push(spot);
      warn(spot.x, spot.y, def.rain.radius);
    }
  }
}

/** How far a charge can run from x,y along dx,dy before the map's edge stops it. */
function laneLength(world: World, x: number, y: number, dx: number, dy: number, want: number, radius: number): number {
  const w = world.map.walk - radius;
  let length = want;
  if (dx > 0) length = Math.min(length, (w - x) / dx);
  if (dx < 0) length = Math.min(length, (-w - x) / dx);
  if (dy > 0) length = Math.min(length, (w - y) / dy);
  if (dy < 0) length = Math.min(length, (-w - y) / dy);
  return Math.max(0, length);
}

/** One tick of a charge: the boss runs down the lane and hurts the hero once if it catches them. */
function dash(world: World, brain: BossBrain, s: MiniState): void {
  const boss = brain.enemy;
  const charge = s.def.charge;
  if (!charge) return;
  const speed = charge.speed * (s.angry ? CHARGE.angrySpeed : 1);
  const step = Math.min(speed * DT, s.length - s.travelled);
  boss.x += s.dx * step;
  boss.y += s.dy * step;
  s.travelled += step;
  const p = world.player;
  if (!s.hit && Math.hypot(p.x - boss.x, p.y - boss.y) < boss.radius + 6 + p.radius) {
    s.hit = true;
    world.hurtPlayer(Math.round(boss.damage * charge.damage));
    world.emit({ type: 'impact', big: true });
  }
  if (s.travelled < s.length - 0.01) return;
  world.addEffect({ kind: 'blast', x: boss.x, y: boss.y, radius: boss.radius + 30, color: s.def.blast, life: 0.3, maxLife: 0.3 });
  world.emit({ type: 'shake', strength: 0.008, duration: 220 });
  s.dashing = false;
  s.cast = 0;
}

function release(world: World, brain: BossBrain, s: MiniState, attack: MiniAttack): void {
  const def = s.def;
  const boss = brain.enemy;
  const p = world.player;
  if (attack === 'slam' && def.slam) {
    const mark = s.marks[0];
    world.addEffect({ kind: 'blast', x: mark.x, y: mark.y, radius: def.slam.radius, color: def.blast, life: 0.35, maxLife: 0.35 });
    world.emit({ type: 'shake', strength: 0.01, duration: 260 });
    world.emit({ type: 'impact', big: true });
    if (Math.hypot(p.x - mark.x, p.y - mark.y) < def.slam.radius + p.radius) world.hurtPlayer(Math.round(boss.damage * def.slam.damage));
    return;
  }
  if (attack === 'rain' && def.rain) {
    const rain = def.rain;
    let hit = false;
    for (const m of s.marks) {
      world.addEffect({ kind: 'blast', x: m.x, y: m.y, radius: rain.radius, color: def.blast, life: 0.3, maxLife: 0.3 });
      const tint = rain.puddle ? SLIME_TINT[rain.puddle.kind] : undefined;
      if (tint) world.emit({ type: 'splat', x: m.x, y: m.y, radius: rain.radius, tint });
      if (rain.puddle) {
        const puddle = rain.puddle;
        world.hazards.push({
          alive: true, x: m.x, y: m.y, radius: rain.radius * 0.9, dps: puddle.dps, life: puddle.life, maxLife: puddle.life, kind: puddle.kind, slow: puddle.slow,
        });
      }
      if (!hit && Math.hypot(p.x - m.x, p.y - m.y) < rain.radius + p.radius) hit = true;
    }
    if (hit) world.hurtPlayer(Math.round(boss.damage * rain.damage));
    world.emit({ type: 'impact', big: false });
    return;
  }
  if (!def.call) return;
  const room = world.roomForMonsters(HEADROOM);
  s.marks.forEach((m, i) => {
    world.addEffect({ kind: 'blast', x: m.x, y: m.y, radius: 32, color: def.blast, life: 0.25, maxLife: 0.25 });
    if (i >= room || !def.call) return;
    const kin = world.spawnEnemy(def.call.monster, m.x, m.y);
    kin.hp = kin.maxHp = Math.max(1, Math.round(kin.maxHp * CALL.hp));
  });
  world.emit({ type: 'impact', big: false });
}

function enrage(world: World, brain: BossBrain, s: MiniState): void {
  s.angry = true;
  brain.angry = true;
  world.emit({ type: 'bossAngry' });
  world.emit({ type: 'shake', strength: 0.01, duration: 400 });
  const boss = brain.enemy;
  world.addEffect({ kind: 'blast', x: boss.x, y: boss.y, radius: 130, color: s.def.blast, life: 0.4, maxLife: 0.4 });
  // Don't wait out a long stomp: the next move comes soon after the roar.
  if (brain.state === 'chase') brain.timer = Math.min(brain.timer, 1.2);
}
