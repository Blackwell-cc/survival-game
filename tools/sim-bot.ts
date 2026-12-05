/**
 * Balance bot: plays whole runs of src/sim with no screen, to compare how hard the maps are (the brain is in tools/bot-lib.ts).
 * It kites (runs away from crowds, spore orbs, wolf lanes, arrows and warning circles), grabs nearby gems, drinks a potion
 * when hurt, and picks level-up cards with a simple priority. It is not a good player, so read the numbers against each
 * other, not as a promise. For every zone stage at once, use tools/sim-zones.ts.
 *
 * Build it into a folder outside the project, then run it (needs {"type":"module"} in a package.json beside it):
 *   node node_modules/vite/bin/vite.js build --ssr tools/sim-bot.ts --outDir <dir> --emptyOutDir
 *   node <dir>/sim-bot.js <mapId or zoneStageId> [charLevel] [runs=20] [classId=warrior]
 * A zone stage id (`meadow-7`) plays that stage's own spec, wearing a typical kit for it (GEAR=none for none),
 * and charLevel defaults to the stage's recommended level.
 */
import { MONSTERS } from '../src/data/monsters';
import { gearFor, isClassId, play, resolveStage, type Result } from './bot-lib';

const [, , mapArg = 'slimeField', levelArg = '', runsArg = '20', classArg = 'warrior'] = process.argv;
const classId = isClassId(classArg) ? classArg : 'warrior';
const runs = Math.max(1, Number(runsArg) || 20);
const { stage, recommendedLevel, zoneStage } = resolveStage(mapArg);
const charLevel = Math.max(1, Number(levelArg) || recommendedLevel || 1);

/**
 * TUNE="bat.damage=6,mushroom.hp=48,stage.hpPerMinute=0.09" tries other numbers without editing the data files
 * (monster fields, or `stage.` fields of the chosen map or zone stage).
 */
for (const pair of (process.env.TUNE ?? '').split(',').filter(Boolean)) {
  const [path, value] = pair.split('=');
  const [owner, field] = path.split('.');
  const target = (owner === 'stage' ? stage : MONSTERS[owner as keyof typeof MONSTERS]) as unknown as Record<string, number>;
  target[field] = Number(value);
}

/** Hit points lost, by what was closest to the hero when it happened (set DEBUG=1 to print it). */
const lostTo: Record<string, number> = {};

const results: Result[] = [];
process.on('exit', () => {
  if (process.env.DEBUG) console.log('hp lost to', JSON.stringify(Object.fromEntries(Object.entries(lostTo).map(([k, v]) => [k, Math.round(v / runs)]))), '(per run)');
});
for (let seed = 1; seed <= runs; seed++) {
  const first = seed === 1;
  results.push(
    play({
      stage,
      seed: seed * 7919,
      classId,
      charLevel,
      gear: zoneStage ? gearFor(zoneStage, classId) : undefined,
      onStep: (world, hpBefore, i) => {
        if (process.env.DEBUG && world.player.hp < hpBefore) {
          let who = world.arrows.length > 0 ? 'arrow' : 'hazard';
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
        /* seed 7919 is the first run; TRACE=1 prints its progress every 20 seconds */
        if (process.env.TRACE && first && i % 600 === 0) {
          const alive = world.enemies.filter((e) => e.alive).length;
          console.log(`t=${world.time.toFixed(0)} hp=${Math.round(world.player.hp)}/${world.player.maxHp} lv=${world.player.level} kills=${world.kills} alive=${alive} skills=${world.player.skills.length}`);
        }
      },
    }),
  );
}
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
    lostToObjective: losses.filter((r) => r.failedBy === 'objective').length,
  }),
);
