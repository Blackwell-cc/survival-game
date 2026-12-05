/**
 * Plays every stage of the world-map zones with the balance bot (tools/bot-lib.ts): the hero is at the stage's recommended
 * level wearing the gear picked by the GEAR environment variable (none, the default; plain; special: see Loadout in tools/bot-lib.ts) and one potion, takes
 * cards by a simple priority, and each stage runs several times with different seeds.
 * Prints a table of win rates for docs/03-stages-monsters.md, to compare with the targets there.
 *
 * Build it into a folder outside the project, then run it (needs {"type":"module"} in a package.json beside it):
 *   node node_modules/vite/bin/vite.js build --ssr tools/sim-zones.ts --outDir <dir> --emptyOutDir
 *   node <dir>/sim-zones.js [runs=6] [filter=all] [classId=warrior]
 * `filter` is `all`, a zone id (`meadow`, `mushroom`), or a comma list of stage ids (`meadow-5,mushroom-5`).
 * LEVEL=+2 or LEVEL=-1 plays every stage that many levels above or below its recommended level.
 */
import { ZONES } from '../src/data/zones';
import { applyEnvSteps, gearFor, isClassId, isLoadout, play, primaryLoadout, targetFor, type Result } from './bot-lib';

const [, , runsArg = '6', filterArg = 'all', classArg = 'warrior'] = process.argv;
const runs = Math.max(1, Number(runsArg) || 6);
const classId = isClassId(classArg) ? classArg : 'warrior';
const wanted = filterArg.split(',').filter(Boolean);
const levelShift = Number(process.env.LEVEL ?? 0) || 0;

const rows: string[] = [];
const gearMode = process.env.GEAR ?? 'none';
rows.push('| stage | name | theme | lv | win | avg time | end lv | boss fight | min HP | boss left on loss | target | monsters avg/peak |');
rows.push('|---|---|---|---|---|---|---|---|---|---|---|---|');
const json: Record<string, number> = {};
for (const zone of ZONES) {
  for (const stage of zone.stages) {
    const pick = filterArg === 'all' || wanted.includes(zone.id) || wanted.includes(stage.id);
    if (!pick) continue;
    applyEnvSteps(stage);
    const level = Math.max(1, stage.recommendedLevel + levelShift);
    const results: Result[] = [];
    for (let seed = 1; seed <= runs; seed++) results.push(play({ stage: stage.def, seed: seed * 7919, classId, charLevel: level, gear: gearFor(stage, classId) }));
    const wins = results.filter((r) => r.won).length;
    const avg = (f: (r: Result) => number) => results.reduce((a, r) => a + f(r), 0) / results.length;
    const losses = results.filter((r) => !r.won);
    const bossLeft = losses.filter((r) => r.bossReachedAt >= 0);
    const target = targetFor(stage, isLoadout(gearMode) ? gearMode : primaryLoadout(stage));
    const fights = results.filter((r) => r.won && r.bossReachedAt >= 0);
    const fight = fights.length ? Math.round(fights.reduce((a, r) => a + (r.time - r.bossReachedAt), 0) / fights.length) + 's' : '-';
    json[stage.id] = wins / runs;
    rows.push(
      `| ${stage.id} | ${stage.nameKey.replace('zstage.', '')} | ${stage.theme} | ${level} | ${wins}/${runs} (${Math.round((100 * wins) / runs)}%) | ${Math.round(avg((r) => r.time))}s | ${avg((r) => r.level).toFixed(1)} | ${fight} | ${avg((r) => r.minHpRatio).toFixed(2)} | ${bossLeft.length ? Math.round((100 * bossLeft.reduce((a, r) => a + r.bossHpRatio, 0)) / bossLeft.length) + '%' : '-'} | ${Math.round(target * 100)}% | ${Math.round(avg((r) => r.avgMonsters))}/${Math.round(avg((r) => r.peakMonsters))} |`,
    );
    console.log(rows[rows.length - 1]);
  }
}
console.log('\n' + rows.join('\n'));
console.log(JSON.stringify(json));
