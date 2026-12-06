import { DT } from './constants';
import type { BossBrain } from './boss';
import { bossHit } from './bossKit';
import type { World } from './world';

/**
 * The Bandit Chief (boss of meadow stage 10, art/prompts/19-zone1-bandits-caravan.md). A big goofy brute who stomps
 * after the hero and every few seconds stops to do one of two things, each with a wind-up the player can see:
 *   slam – raises the club (the first sheet frame), a warning circle shows in front of him, then the club comes down
 *          (the second frame) and everyone inside the circle is hit;
 *   call – shouts for his gang, circles mark the grass, then bandits jump out of them.
 * Below half HP he is furious: he rests less, winds up faster and calls more bandits.
 * All numbers are here; tune them here. State is on `BossBrain.chief`; the renderer reads `fired` to pick the frame.
 */
export type ChiefAttack = 'slam' | 'call';

export interface ChiefState {
  /** The attack being wound up, or null while stomping. */
  attack: ChiefAttack | null;
  /** Seconds since this wind-up (or rest) began, and how long the wind-up lasts. */
  cast: number;
  windup: number;
  /** True once the attack has gone off and he is resting (the club is down). */
  fired: boolean;
  last: ChiefAttack | null;
  /** Where the slam lands, or where the called bandits will appear. */
  marks: { x: number; y: number }[];
  angry: boolean;
}

/** Index 0 = calm, 1 = furious (below half HP). */
const CHASE = [3.2, 2.0] as const;
const WINDUP: Record<ChiefAttack, readonly [number, number]> = { slam: [1.05, 0.8], call: [1.25, 0.95] };
const REST: Record<ChiefAttack, number> = { slam: 0.7, call: 0.5 };
const SLAM = { radius: 104, reach: 70, damage: 30, /** He only raises the club when the hero is this close; otherwise he keeps stomping. */ start: 230 } as const;
const CALL = { count: [3, 5], banditHp: 0.6, near: 90, far: 200, warn: 28 } as const;
/** The monster cap leaves this much room for called bandits (like King Slime's minions). */
const HEADROOM = 40;

export function createChiefState(): ChiefState {
  return { attack: null, cast: 0, windup: 0, fired: false, last: null, marks: [], angry: false };
}

export function chiefChaseTime(c: ChiefState): number {
  return CHASE[c.angry ? 1 : 0];
}

export function updateChief(world: World, brain: BossBrain, c: ChiefState): void {
  const boss = brain.enemy;
  if (!c.angry && boss.hp < boss.maxHp / 2) enrage(world, brain, c);

  if (brain.state === 'chase') {
    brain.timer -= DT;
    if (brain.timer <= 0) startAttack(world, brain, c);
    return;
  }

  c.cast += DT;
  const attack = c.attack;
  if (!attack) return;
  if (!c.fired) {
    if (c.cast < c.windup) return;
    release(world, brain, c, attack);
    c.fired = true;
    c.cast = 0;
    return;
  }
  if (c.cast < REST[attack]) return;
  c.attack = null;
  brain.state = 'chase';
  brain.timer = chiefChaseTime(c);
}

function startAttack(world: World, brain: BossBrain, c: ChiefState): void {
  const boss = brain.enemy;
  const level = c.angry ? 1 : 0;
  // Never the same attack three times running: after a slam comes a call, then it is anyone's guess.
  const attack: ChiefAttack = c.last === 'slam' ? 'call' : c.last === 'call' ? 'slam' : world.rng.chance(0.6) ? 'slam' : 'call';
  if (attack === 'slam' && Math.hypot(world.player.x - boss.x, world.player.y - boss.y) > SLAM.start) {
    // Too far for a club: walk closer first, then try again.
    brain.timer = 0.4;
    return;
  }
  c.attack = attack;
  c.last = attack;
  c.cast = 0;
  c.fired = false;
  c.windup = WINDUP[attack][level];
  c.marks = [];
  brain.state = 'cast';

  if (attack === 'slam') {
    // The club lands in front of him, towards the hero.
    const p = world.player;
    const dx = p.x - boss.x;
    const dy = p.y - boss.y;
    const d = Math.hypot(dx, dy) || 1;
    const reach = Math.min(SLAM.reach, d);
    const mark = { x: boss.x + (dx / d) * reach, y: boss.y + (dy / d) * reach };
    c.marks.push(mark);
    world.addEffect({ kind: 'telegraph', x: mark.x, y: mark.y, radius: SLAM.radius, life: c.windup, maxLife: c.windup });
  } else {
    const count = CALL.count[level];
    for (let k = 0; k < count; k++) {
      const angle = (k / count) * Math.PI * 2 + world.rng.range(0, 0.9);
      const dist = world.rng.range(CALL.near, CALL.far);
      const spot = world.clearSpot(boss.x + Math.cos(angle) * dist, boss.y + Math.sin(angle) * dist);
      c.marks.push(spot);
      world.addEffect({ kind: 'telegraph', x: spot.x, y: spot.y, radius: CALL.warn, life: c.windup, maxLife: c.windup });
    }
  }
}

function release(world: World, brain: BossBrain, c: ChiefState, attack: ChiefAttack): void {
  if (attack === 'slam') {
    const mark = c.marks[0];
    world.addEffect({ kind: 'blast', x: mark.x, y: mark.y, radius: SLAM.radius, color: 'steel', life: 0.35, maxLife: 0.35 });
    world.emit({ type: 'shake', strength: 0.012, duration: 300 });
    world.emit({ type: 'impact', big: true });
    const p = world.player;
    if (Math.hypot(p.x - mark.x, p.y - mark.y) < SLAM.radius + p.radius) world.hurtPlayer(bossHit(brain.enemy, SLAM.damage));
    return;
  }
  const room = world.roomForMonsters(HEADROOM);
  c.marks.forEach((m, i) => {
    world.addEffect({ kind: 'blast', x: m.x, y: m.y, radius: 34, color: 'steel', life: 0.25, maxLife: 0.25 });
    if (i >= room) return;
    // Every third man of the called gang is an archer.
    const bandit = world.spawnEnemy(i % 3 === 2 ? 'banditArcher' : 'bandit', m.x, m.y);
    bandit.hp = bandit.maxHp = Math.max(1, Math.round(bandit.maxHp * CALL.banditHp));
  });
  world.emit({ type: 'impact', big: false });
}

function enrage(world: World, brain: BossBrain, c: ChiefState): void {
  c.angry = true;
  brain.angry = true;
  world.emit({ type: 'bossAngry' });
  world.emit({ type: 'shake', strength: 0.012, duration: 450 });
  const boss = brain.enemy;
  world.addEffect({ kind: 'blast', x: boss.x, y: boss.y, radius: 150, color: 'steel', life: 0.4, maxLife: 0.4 });
  // Don't wait out a long stomp: the next attack comes soon after the roar.
  if (brain.state === 'chase') brain.timer = Math.min(brain.timer, 1.2);
}
