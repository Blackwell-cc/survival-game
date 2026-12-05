/**
 * Checks that nothing stands on an escort road, its gate or a defended farm (src/sim/mapgen.ts clear zones), on many seeds:
 *   1. Walks along every road in 10 px steps with a body as wide as the wagon and asks the real obstacle index whether it
 *      touches anything (it must not), and the same around the gate and the farm.
 *   2. Lists the scenery (trees, rocks, flowers, tufts) whose foot is on the road, the gate's paving or the farm's ring.
 *   3. Reports what the clearing took out compared with the same map without zones, and which landmark pieces it left out.
 *   4. Plays the wagon with raiders that cannot hurt it (every monster a raider, no damage) to see that it still reaches the
 *      end in time even when crowds hold it up: it must never get stuck.
 *
 * Build it into a folder outside the project, then run it (needs {"type":"module"} in a package.json beside it):
 *   node node_modules/vite/bin/vite.js build --ssr tools/check-clear.ts --outDir <dir> --emptyOutDir
 *   node <dir>/check-clear.js [seeds=40] [stages=meadow-3,meadow-4,meadow-8,mushroom-3,mushroom-4,mushroom-8]
 */
import { DECOR } from '../src/data/maps';
import { World } from '../src/sim/world';
import { TUNE } from '../src/sim/objectives';
import { ObstacleIndex, ROAD_CLEAR_HALF, buildMap, objectiveClearZones } from '../src/sim/mapgen';
import { resolveStage } from './bot-lib';

const [, , seedsArg = '40', stagesArg = 'meadow-3,meadow-4,meadow-8,mushroom-3,mushroom-4,mushroom-8'] = process.argv;
const seeds = Math.max(1, Number(seedsArg) || 40);
const WAGON = 46;
const FARM = 40;

/** Scenery whose foot is within reach of a point that must be free (a coarse check against the same probes). */
function sceneryOn(decor: readonly { kind: keyof typeof DECOR; x: number; y: number }[], probes: readonly { x: number; y: number; r: number }[]): number {
  let n = 0;
  for (const d of decor) {
    if (Math.abs(d.x) > 4700 || Math.abs(d.y) > 4700) continue;
    const block = DECOR[d.kind].block;
    const wide = block ? Math.max(block.rx, block.ry) : 14;
    if (probes.some((p) => Math.hypot(p.x - d.x, p.y - d.y) < Math.min(p.r, 40) * 0.5 + wide * 0.3)) n++;
  }
  return n;
}

console.log('| stage | seeds | road length | obstacles on road/gate/farm (before → now) | scenery on road/gate/farm (before → now) | landmark pieces left out | wagon arrives (blocked, no damage) |');
console.log('|---|---|---|---|---|---|---|');

for (const stageId of stagesArg.split(',').filter(Boolean)) {
  const { stage } = resolveStage(stageId);
  const objective = stage.objective;
  if (!objective || (objective.kind !== 'escort' && objective.kind !== 'defend')) {
    console.log(`| ${stageId} | - | no escort or defend objective | | | | |`);
    continue;
  }
  const zones = objectiveClearZones(objective);
  // Points that must be free: along the road for the wagon's whole body, round the gate and the farm.
  const probes: { x: number; y: number; r: number }[] = [];
  let length = 0;
  if (objective.kind === 'escort') {
    const p = objective.path;
    for (let i = 1; i < p.length; i++) {
      const dx = p[i][0] - p[i - 1][0];
      const dy = p[i][1] - p[i - 1][1];
      const len = Math.hypot(dx, dy);
      length += len;
      for (let d = 0; d <= len; d += 10) probes.push({ x: p[i - 1][0] + (dx / len) * d, y: p[i - 1][1] + (dy / len) * d, r: ROAD_CLEAR_HALF - 6 });
    }
    // The paving and the gate's footprint.
    const [ex, ey] = p[p.length - 1];
    for (let a = 0; a < Math.PI * 2; a += 0.3) for (const f of [0.3, 0.6, 0.9]) probes.push({ x: ex + Math.cos(a) * 95 * f, y: ey - 22 + Math.sin(a) * 40 * f, r: 12 });
    probes.push({ x: ex, y: ey, r: 90 }, { x: ex, y: ey - 26, r: 70 });
  } else {
    const [fx, fy] = objective.at;
    for (let a = 0; a < Math.PI * 2; a += 0.3) probes.push({ x: fx + Math.cos(a) * 62, y: fy + 14 + Math.sin(a) * 50, r: 12 });
    probes.push({ x: fx, y: fy, r: FARM + 20 }, { x: fx, y: fy + 14, r: 64 });
  }

  let hitObstacles = 0;
  let hitScenery = 0;
  let hitObstaclesBefore = 0;
  let hitSceneryBefore = 0;
  const dropped = new Map<string, number>();
  for (let seed = 1; seed <= seeds; seed++) {
    const withZones = buildMap(stage.map, seed * 7919, zones);
    const without = buildMap(stage.map, seed * 7919);
    const index = new ObstacleIndex(withZones.obstacles, withZones.half);
    for (const probe of probes) if (index.blocked(probe.x, probe.y, probe.r)) hitObstacles++;
    const indexBefore = new ObstacleIndex(without.obstacles, without.half);
    for (const probe of probes) if (indexBefore.blocked(probe.x, probe.y, probe.r)) hitObstaclesBefore++;
    // Scenery whose foot is on the road or the gate's or farm's ground: a coarse check against the same probes.
    hitScenery += sceneryOn(withZones.decor, probes);
    hitSceneryBefore += sceneryOn(without.decor, probes);
    // Landmark pieces that fell inside a zone are the ones the clearing left out of the fixed landmarks.
    for (const l of stage.map.landmarks) {
      for (const piece of l.pieces) {
        const x = l.x + piece.dx;
        const y = l.y + piece.dy;
        const present = withZones.decor.some((d) => d.kind === piece.kind && d.x === x && d.y === y);
        if (!present) dropped.set(`${l.id}:${piece.kind}`, (dropped.get(`${l.id}:${piece.kind}`) ?? 0) + 1);
      }
    }
  }

  // The wagon with raiders that do no damage: it is only slowed, never stopped.
  let arrived = 'n/a';
  if (objective.kind === 'escort') {
    const saved = { strike: TUNE.strike, share: TUNE.wagonShare };
    TUNE.strike = 0;
    TUNE.wagonShare = 1;
    let ok = 0;
    const runs = 3;
    let slowest = 0;
    for (let seed = 1; seed <= runs; seed++) {
      const world = new World({ stage, seed: seed * 7919, spawnRadius: 600, classId: 'warrior', charLevel: 1 });
      world.autoCast = true;
      const limit = (objective.seconds / TUNE.blockedSpeed) * 60 + 600;
      let steps = 0;
      for (; steps < limit && world.objective?.result === 'running' && (world.phase === 'playing' || world.phase === 'choosing'); steps++) {
        if (world.phase === 'choosing') {
          world.choose(0);
          continue;
        }
        world.player.hp = world.player.maxHp;
        world.step();
        world.drainEvents();
      }
      if (world.objective?.result === 'won' || world.objective?.progress === 1) ok++;
      slowest = Math.max(slowest, Math.round(steps / 60));
    }
    TUNE.strike = saved.strike;
    TUNE.wagonShare = saved.share;
    arrived = `${ok}/${runs} (slowest ${slowest}s of ${objective.seconds}s)`;
  }

  console.log(
    `| ${stageId} | ${seeds} | ${Math.round(length)} px | ${hitObstaclesBefore} → ${hitObstacles} | ${hitSceneryBefore} → ${hitScenery} | ${
      dropped.size ? [...dropped].map(([k, v]) => `${k}×${v}`).join(', ') : 'none'
    } | ${arrived} |`,
  );
}
