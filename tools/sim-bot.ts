/**
 * Balance bot: plays whole runs of src/sim with no screen, to compare how hard the maps are.
 * It kites (runs away from crowds, spore orbs and warning circles), grabs nearby gems, and takes the first skill
 * card it is offered. It is not a good player, so read the numbers against each other, not as a promise.
 *
 * Build it into a folder outside the project, then run it (needs {"type":"module"} in a package.json beside it):
 *   node node_modules/vite/bin/vite.js build --ssr tools/sim-bot.ts --outDir <dir> --emptyOutDir
 *   node <dir>/sim-bot.js <mapId> <charLevel> [runs=20] [classId=warrior]
 */
import { isClassId } from '../src/data/classes';
import { MONSTERS } from '../src/data/monsters';
import { stageById } from '../src/data/stages';
import { World } from '../src/sim/world';

const [, , mapArg = 'slimeField', levelArg = '1', runsArg = '20', classArg = 'warrior'] = process.argv;
const classId = isClassId(classArg) ? classArg : 'warrior';
const runs = Math.max(1, Number(runsArg) || 20);
const charLevel = Math.max(1, Number(levelArg) || 1);
const STEP_LIMIT = 60 * 60 * 20;

/**
 * TUNE="bat.damage=6,mushroom.hp=48,stage.hpPerMinute=0.09" tries other numbers without editing the data files
 * (monster fields, or `stage.` fields of the chosen map).
 */
for (const pair of (process.env.TUNE ?? '').split(',').filter(Boolean)) {
  const [path, value] = pair.split('=');
  const [owner, field] = path.split('.');
  const target = (owner === 'stage' ? stageById(mapArg) : MONSTERS[owner as keyof typeof MONSTERS]) as unknown as Record<string, number>;
  target[field] = Number(value);
}

interface Result {
  won: boolean;
  time: number;
  level: number;
  kills: number;
  bossHpRatio: number;
  bossReachedAt: number;
  minHpRatio: number;
  bossLeft: number;
}

/**
 * Steering: run from warning circles, poison, spore clouds and spore orbs; keep a little room round monsters
 * (less round slow ones, which the hero has to walk up to to hit); otherwise walk toward the crowd, strafing once
 * close, and pick up gems when nothing is near.
 */
function steer(world: World): void {
  const p = world.player;
  let ax = 0;
  let ay = 0;
  for (const fx of world.effects) {
    if (fx.kind !== 'telegraph') continue;
    const dx = p.x - fx.x;
    const dy = p.y - fx.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < fx.radius + 60) {
      ax += (dx / d) * 4;
      ay += (dy / d) * 4;
    }
  }
  for (const h of world.hazards) {
    if (h.kind === 'spore' || h.dps > 0) {
      const dx = p.x - h.x;
      const dy = p.y - h.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < h.radius + 30) {
        ax += (dx / d) * 2;
        ay += (dy / d) * 2;
      }
    }
  }
  for (const orb of world.boss?.queen?.orbs ?? []) {
    const dx = p.x - orb.x;
    const dy = p.y - orb.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < 80) {
      ax += (dx / d) * 4;
      ay += (dy / d) * 4;
    }
  }
  let nearest = Infinity;
  let nearestSlow = false;
  let nx = 0;
  let ny = 0;
  let cx = 0;
  let cy = 0;
  let count = 0;
  for (const e of world.enemies) {
    if (!e.alive || e.z > 10) continue;
    const dx = e.x - p.x;
    const dy = e.y - p.y;
    const d = Math.hypot(dx, dy) || 1;
    const touch = e.radius + p.radius + (e.def.boss ? 90 : e.speed < 60 ? 16 : 34);
    if (d < touch) {
      ax -= (dx / d) * (1 + (touch - d) / 20);
      ay -= (dy / d) * (1 + (touch - d) / 20);
    }
    if (d < 420) {
      cx += dx;
      cy += dy;
      count++;
    }
    if (d < nearest) {
      nearest = d;
      nearestSlow = e.speed < 60;
      nx = dx / d;
      ny = dy / d;
    }
  }
  if (Math.hypot(ax, ay) < 0.5 && count > 0) {
    if (nearest > (nearestSlow ? 80 : 130)) {
      ax += cx / count / 200;
      ay += cy / count / 200;
    } else {
      ax += -ny;
      ay += nx;
    }
  }
  if (Math.hypot(ax, ay) < 0.2) {
    let best = 400;
    for (const g of world.pickups) {
      const d = Math.hypot(g.x - p.x, g.y - p.y);
      if (d < best) {
        best = d;
        ax = (g.x - p.x) / d;
        ay = (g.y - p.y) / d;
      }
    }
  }
  const walk = world.map.walk;
  if (Math.abs(p.x) > walk * 0.8) ax -= Math.sign(p.x) * 2;
  if (Math.abs(p.y) > walk * 0.8) ay -= Math.sign(p.y) * 2;
  if (Math.hypot(ax, ay) < 0.2) {
    ax = -p.faceY || 0.3;
    ay = p.faceX || 0.3;
  }
  const len = Math.hypot(ax, ay) || 1;
  world.input.x = ax / len;
  world.input.y = ay / len;
}

/** Hit points lost, by what was closest to the hero when it happened (set DEBUG=1 to print it). */
const lostTo: Record<string, number> = {};

function play(seed: number): Result {
  /* seed 7919 is the first run; TRACE=1 prints its progress every 10 seconds */
  const world = new World({ stage: stageById(mapArg), seed, spawnRadius: 600, classId, charLevel });
  world.autoCast = true;
  let minHp = 1;
  let bossReachedAt = -1;
  let bossHp = 1;
  for (let i = 0; i < STEP_LIMIT && (world.phase === 'playing' || world.phase === 'choosing'); i++) {
    if (world.phase === 'choosing') {
      const skill = world.choices.findIndex((c) => c.kind === 'skill');
      world.choose(skill >= 0 ? skill : 0);
      continue;
    }
    if (i % 3 === 0) steer(world);
    const hpBefore = world.player.hp;
    world.step();
    if (process.env.DEBUG && world.player.hp < hpBefore) {
      let who = 'hazard';
      let best = 90;
      for (const e of world.enemies) {
        const d = Math.hypot(e.x - world.player.x, e.y - world.player.y);
        if (e.alive && d < best) {
          best = d;
          who = e.def.id;
        }
      }
      lostTo[who] = (lostTo[who] ?? 0) + (hpBefore - world.player.hp);
    }
    minHp = Math.min(minHp, world.player.hp / world.player.maxHp);
    if (process.env.TRACE && i % 600 === 0 && seed === 7919) {
      const alive = world.enemies.filter((e) => e.alive).length;
      console.log(`t=${world.time.toFixed(0)} hp=${Math.round(world.player.hp)}/${world.player.maxHp} lv=${world.player.level} kills=${world.kills} alive=${alive} skills=${world.player.skills.length}`);
    }
    if (world.boss && bossReachedAt < 0) bossReachedAt = world.time;
    if (world.boss) bossHp = Math.max(0, world.boss.enemy.hp / world.boss.enemy.maxHp);
  }
  const s = world.summary();
  return { won: s.won, time: s.time, level: s.level, kills: s.kills, bossHpRatio: bossHp, bossReachedAt, minHpRatio: minHp, bossLeft: bossHp };
}

const results: Result[] = [];
process.on('exit', () => {
  if (process.env.DEBUG) console.log('hp lost to', JSON.stringify(Object.fromEntries(Object.entries(lostTo).map(([k, v]) => [k, Math.round(v / runs)]))), '(per run)');
});
for (let seed = 1; seed <= runs; seed++) results.push(play(seed * 7919));
const avg = (f: (r: Result) => number) => results.reduce((a, r) => a + f(r), 0) / results.length;
const wins = results.filter((r) => r.won).length;
const reachedBoss = results.filter((r) => r.bossReachedAt >= 0).length;
const losses = results.filter((r) => !r.won);
console.log(
  JSON.stringify({
    map: mapArg,
    charLevel,
    runs,
    wins,
    reachedBoss,
    avgLevel: +avg((r) => r.level).toFixed(1),
    avgKills: Math.round(avg((r) => r.kills)),
    avgMinHp: +avg((r) => r.minHpRatio).toFixed(2),
    avgLossTime: losses.length ? Math.round(losses.reduce((a, r) => a + r.time, 0) / losses.length) : null,
    avgBossLeftOnLoss: losses.length ? +(losses.reduce((a, r) => a + r.bossHpRatio, 0) / losses.length).toFixed(2) : null,
  }),
);
