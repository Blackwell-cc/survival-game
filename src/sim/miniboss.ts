import type { MiniBossDef } from '../data/monsters';
import { DT } from './constants';
import type { BossBrain } from './boss';
import type { World } from './world';

/**
 * The stage boss every zone stage ends with (the zone-boss stages 5 and 10 keep their own bosses). A big copy of one of
 * the stage's monsters (`MonsterDef.mini` in src/data/monsters.ts). It stomps after the hero and every few seconds stops
 * to wind up one of its moves, each with a warning the player can see:
 *   slam – a circle on the ground in front of it, then everyone inside is hit;
 *   call – circles mark the grass, then its kin jump out of them.
 * Below half HP it rests less, winds up faster and calls more. State is on `BossBrain.mini`; the renderer reads
 * `attack` and `fired` to squash and stretch it. All the numbers that are the same for every stage boss are here.
 */
export type MiniAttack = 'slam' | 'call';

export interface MiniState {
  def: MiniBossDef;
  /** The move being wound up, or null while stomping. */
  attack: MiniAttack | null;
  /** Seconds since this wind-up (or rest) began, and how long the wind-up lasts. */
  cast: number;
  windup: number;
  /** True once the move went off and it is resting. */
  fired: boolean;
  last: MiniAttack | null;
  marks: { x: number; y: number }[];
  angry: boolean;
}

/** Index 0 = calm, 1 = furious (below half HP). */
const CHASE = [3.4, 2.2] as const;
const WINDUP: Record<MiniAttack, readonly [number, number]> = { slam: [1.0, 0.78], call: [1.2, 0.95] };
const REST: Record<MiniAttack, number> = { slam: 0.7, call: 0.55 };
/** How far in front of the boss the stomp lands at most. */
const SLAM_REACH = 60;
const CALL = { hp: 0.6, near: 80, far: 190, warn: 26 } as const;
/** The monster cap leaves this much room for called monsters (like King Slime's minions). */
const HEADROOM = 40;

export function createMiniState(def: MiniBossDef): MiniState {
  return { def, attack: null, cast: 0, windup: 0, fired: false, last: null, marks: [], angry: false };
}

export function miniChaseTime(s: MiniState): number {
  return CHASE[s.angry ? 1 : 0];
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
  if (!s.fired) {
    if (s.cast < s.windup) return;
    release(world, brain, s, attack);
    s.fired = true;
    s.cast = 0;
    return;
  }
  if (s.cast < REST[attack]) return;
  s.attack = null;
  brain.state = 'chase';
  brain.timer = miniChaseTime(s);
}

function startAttack(world: World, brain: BossBrain, s: MiniState): void {
  const boss = brain.enemy;
  const def = s.def;
  const level = s.angry ? 1 : 0;
  const options: MiniAttack[] = [];
  if (def.slam) options.push('slam');
  if (def.call) options.push('call');
  if (options.length === 0) {
    brain.timer = miniChaseTime(s);
    return;
  }
  // Alternate when it has both; the first one is random.
  let attack: MiniAttack = options.length === 1 ? options[0] : s.last === 'slam' ? 'call' : s.last === 'call' ? 'slam' : world.rng.chance(0.5) ? 'slam' : 'call';
  if (attack === 'slam' && def.slam && Math.hypot(world.player.x - boss.x, world.player.y - boss.y) > def.slam.start) {
    // Too far for a stomp: call instead when it can, else walk closer and try again.
    if (!def.call) {
      brain.timer = 0.4;
      return;
    }
    attack = 'call';
  }
  s.attack = attack;
  s.last = attack;
  s.cast = 0;
  s.fired = false;
  s.windup = WINDUP[attack][level];
  s.marks = [];
  brain.state = 'cast';

  if (attack === 'slam' && def.slam) {
    const p = world.player;
    const dx = p.x - boss.x;
    const dy = p.y - boss.y;
    const d = Math.hypot(dx, dy) || 1;
    const reach = Math.min(SLAM_REACH, d);
    const mark = { x: boss.x + (dx / d) * reach, y: boss.y + (dy / d) * reach };
    s.marks.push(mark);
    world.addEffect({ kind: 'telegraph', x: mark.x, y: mark.y, radius: def.slam.radius, life: s.windup, maxLife: s.windup });
  } else if (def.call) {
    const [lo, hi] = def.call.count;
    const count = lo + world.rng.int(hi - lo + 1) + (s.angry ? 1 + world.rng.int(2) : 0);
    for (let k = 0; k < count; k++) {
      const angle = (k / count) * Math.PI * 2 + world.rng.range(0, 0.9);
      const dist = world.rng.range(CALL.near, CALL.far);
      const spot = world.clearSpot(boss.x + Math.cos(angle) * dist, boss.y + Math.sin(angle) * dist);
      s.marks.push(spot);
      world.addEffect({ kind: 'telegraph', x: spot.x, y: spot.y, radius: CALL.warn, life: s.windup, maxLife: s.windup });
    }
  }
}

function release(world: World, brain: BossBrain, s: MiniState, attack: MiniAttack): void {
  const def = s.def;
  const boss = brain.enemy;
  if (attack === 'slam' && def.slam) {
    const mark = s.marks[0];
    world.addEffect({ kind: 'blast', x: mark.x, y: mark.y, radius: def.slam.radius, color: def.blast, life: 0.35, maxLife: 0.35 });
    world.emit({ type: 'shake', strength: 0.01, duration: 260 });
    world.emit({ type: 'impact', big: true });
    const p = world.player;
    if (Math.hypot(p.x - mark.x, p.y - mark.y) < def.slam.radius + p.radius) world.hurtPlayer(Math.round(boss.damage * def.slam.damage));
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
