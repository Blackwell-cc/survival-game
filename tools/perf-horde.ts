/**
 * How long one sim tick takes with a big horde on the field: the hero (immortal, bot-steered) plays a zone stage with the monster
 * cap and the spawn rate pushed up until the field holds about `cap` monsters, then the ticks are timed.
 * Build and run like tools/sim-zones.ts:
 *   node <dir>/perf-horde.js [cap=400] [stage=meadow-10] [seconds=60]
 * Prints the median and the 95th-percentile tick in milliseconds while the field is full, and the number of monsters.
 * (The sim runs at 30 ticks a second, so a 33 ms budget is the whole frame; the screen is drawn on top of this.)
 */
import { zoneStageById } from '../src/data/zones';
import { World } from '../src/sim/world';
import { guardTarget, steer } from './bot-lib';

const [, , capArg = '400', stageArg = 'meadow-10', secondsArg = '60'] = process.argv;
const cap = Math.max(50, Number(capArg) || 400);
const seconds = Math.max(20, Number(secondsArg) || 60);
const zs = zoneStageById(stageArg);
if (!zs) throw new Error(`no stage ${stageArg}`);

const stage = { ...zs.def, maxMonsters: cap, spawnRate: [[0, 60], [600, 60]] as [number, number][], swarms: [], events: [] };
const world = new World({ stage, seed: 4242, spawnRadius: 600, classId: 'warrior', charLevel: zs.recommendedLevel });
world.godMode = true;
world.autoCast = true;

const times: number[] = [];
const counts: number[] = [];
for (let i = 0; i < seconds * 30; i++) {
  if (world.phase === 'choosing') {
    world.choose(0);
    continue;
  }
  if (world.phase !== 'playing') break;
  if (i % 3 === 0) {
    steer(world);
    guardTarget(world);
  }
  const t0 = performance.now();
  world.step();
  const dt = performance.now() - t0;
  if (world.enemyCount >= cap * 0.9) {
    times.push(dt);
    counts.push(world.enemyCount);
  }
}
times.sort((a, b) => a - b);
const pick = (q: number) => times[Math.min(times.length - 1, Math.floor(times.length * q))] ?? NaN;
const avgCount = counts.reduce((a, c) => a + c, 0) / Math.max(1, counts.length);
console.log(`${stageArg} cap ${cap}: ticks with a full field ${times.length}, monsters ~${Math.round(avgCount)}, tick median ${pick(0.5).toFixed(2)} ms, p95 ${pick(0.95).toFixed(2)} ms, max ${pick(1).toFixed(2)} ms`);
