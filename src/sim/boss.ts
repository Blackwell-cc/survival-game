import { DT } from './constants';
import type { Enemy } from './types';
import type { World } from './world';

/**
 * King Slime: chases for a few seconds, marks where the hero stands, crouches, jumps there and
 * slams down, splitting off small slimes. It chases more often below half HP.
 */
export type BossState = 'chase' | 'windup' | 'jump';

export interface BossBrain {
  enemy: Enemy;
  state: BossState;
  timer: number;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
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

export function createBossBrain(enemy: Enemy): BossBrain {
  return { enemy, state: 'chase', timer: CHASE_TIME, fromX: 0, fromY: 0, toX: 0, toY: 0 };
}

export function updateBoss(world: World, brain: BossBrain): void {
  const boss = brain.enemy;
  if (!boss.alive) return;
  brain.timer -= DT;

  if (brain.state === 'chase') {
    if (brain.timer > 0) return;
    brain.state = 'windup';
    brain.timer = WINDUP_TIME;
    brain.toX = world.player.x;
    brain.toY = world.player.y;
    const warning = WINDUP_TIME + JUMP_TIME;
    world.addEffect({ kind: 'telegraph', x: brain.toX, y: brain.toY, radius: SLAM_RADIUS, life: warning, maxLife: warning });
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
  if (Math.hypot(p.x - boss.x, p.y - boss.y) < SLAM_RADIUS + p.radius) world.hurtPlayer(SLAM_DAMAGE);
  // Minions respect the monster cap (with a little headroom), so long boss fights don't pile up slimes.
  const count = Math.min(MINIONS, world.roomForMonsters(MINION_HEADROOM));
  for (let i = 0; i < count; i++) {
    const angle = (i / MINIONS) * Math.PI * 2 + world.rng.range(0, 0.6);
    world.spawnEnemy('slimeGreen', boss.x + Math.cos(angle) * 70, boss.y + Math.sin(angle) * 70);
  }
}
