/**
 * Finds, for each zone stage, how much to scale its spawn rate (and, on boss stages, the boss's HP) so the balance bot wins
 * about as often as the goal for that kind of stage. It only suggests numbers: put them into the stage specs in
 * src/data/zones.ts (`scale`, `bossHpMul`, `toughness`) and check the result with tools/sim-zones.ts. Same build and run
 * steps as tools/sim-zones.ts:
 *   node <dir>/tune-zones.js [runs=14] [filter=all] [classId=warrior]
 * Two knobs are searched, the first one first:
 *   density d (0.5 .. 2.5): every spawn rate and every ring event's count is multiplied by d, on a raid stage the bandit raids
 *     come 1/d as far apart, and on a boss stage the boss's HP is multiplied by d too.
 *   toughness t (0.3 .. 1), only when even d = 0.5 is too hard: how much of the stage's growth in monster HP and touch damage
 *     (the per-stage step of src/data/zones.ts) is kept; 1 = as built, 0 = as strong as stage 1's monsters.
 * The goals below are the targets of docs/03-stages-monsters.md plus a few points of margin.
 */
import { ZONES } from '../src/data/zones';
import { applyEnvSteps, isClassId, kitFor, play } from './bot-lib';

const [, , runsArg = '14', filterArg = 'all', classArg = 'warrior'] = process.argv;
const runs = Math.max(4, Number(runsArg) || 14);
const classId = isClassId(classArg) ? classArg : 'warrior';
const wanted = filterArg.split(',').filter(Boolean);

const GOAL: Record<string, number> = { survive: 0.9, wolves: 0.9, escort: 0.78, defend: 0.78, raid: 0.78, boss: 0.6, bigBoss: 0.6 };
const D_MIN = 0.5;
const D_MAX = 2.5;
const T_MIN = 0.3;

for (const zone of ZONES) {
  for (const stage of zone.stages) {
    if (!(filterArg === 'all' || wanted.includes(zone.id) || wanted.includes(stage.id))) continue;
    applyEnvSteps(stage);
    const def = stage.def as unknown as {
      spawnRate: [number, number][];
      bossHpMul?: number;
      monsterHpMul?: number;
      monsterDmgMul?: number;
      events: { kind: string; count?: number }[];
      objective?: { kind: string; every?: number };
    };
    const baseRates = def.spawnRate.map(([, r]) => r);
    const baseCounts = def.events.map((ev) => ev.count ?? 0);
    const baseBoss = def.bossHpMul;
    const baseHp = def.monsterHpMul ?? 1;
    const baseDmg = def.monsterDmgMul ?? 1;
    const baseEvery = def.objective?.kind === 'raid' ? def.objective.every : undefined;
    const isBoss = stage.boss !== null;
    const goal = GOAL[stage.theme] ?? 0.78;
    const win = (d: number, t: number): number => {
      def.spawnRate.forEach((key, i) => (key[1] = baseRates[i] * d));
      def.events.forEach((ev, i) => {
        if (ev.kind === 'ring') ev.count = Math.max(3, Math.round(baseCounts[i] * d));
      });
      if (isBoss) def.bossHpMul = (baseBoss ?? 1) * d;
      if (baseEvery !== undefined && def.objective) def.objective.every = baseEvery / d;
      def.monsterHpMul = 1 + (baseHp - 1) * t;
      def.monsterDmgMul = 1 + (baseDmg - 1) * t;
      let wins = 0;
      for (let seed = 1; seed <= runs; seed++) if (play({ stage: stage.def, seed: seed * 104729, classId, charLevel: stage.recommendedLevel, gear: kitFor(stage, classId) }).won) wins++;
      return wins / runs;
    };
    /** Win rate falls as the knob grows: bisect on its log. */
    const search = (lo0: number, hi0: number, at: (v: number) => number, iters: number) => {
      let lo = Math.log(lo0);
      let hi = Math.log(hi0);
      let best = { v: 1, w: 0, gap: Infinity };
      for (let it = 0; it < iters; it++) {
        const mid = (lo + hi) / 2;
        const v = Math.exp(mid);
        const w = at(v);
        const gap = Math.abs(w - goal);
        if (gap < best.gap) best = { v, w, gap };
        if (gap <= 0.04) break;
        if (w > goal) lo = mid;
        else hi = mid;
      }
      return best;
    };
    // The knob is capped: a stage that is too easy even at D_MAX stays at D_MAX; one too hard at D_MIN gets softer monsters.
    let d = 1;
    let t = 1;
    let w = win(1, 1);
    if (w > goal + 0.05) {
      const r = search(1, D_MAX, (v) => win(v, 1), 6);
      d = r.v;
      w = r.w;
    } else if (w < goal - 0.05) {
      const atMin = win(D_MIN, 1);
      if (atMin >= goal - 0.05) {
        const r = search(D_MIN, 1, (v) => win(v, 1), 6);
        d = r.v;
        w = r.w;
      } else {
        d = D_MIN;
        const r = search(T_MIN, 1, (v) => win(D_MIN, v), 6);
        t = r.v;
        w = r.w;
      }
    }
    console.log(`${stage.id} (${stage.theme}, lv ${stage.recommendedLevel}): scale ${d.toFixed(2)} toughness ${t.toFixed(2)} -> ${Math.round(w * 100)}% (goal ${Math.round(goal * 100)}%)`);
    // Put it back for the next stage.
    def.spawnRate.forEach((key, i) => (key[1] = baseRates[i]));
    def.events.forEach((ev, i) => {
      if (ev.kind === 'ring') ev.count = baseCounts[i];
    });
    def.bossHpMul = baseBoss;
    if (baseEvery !== undefined && def.objective) def.objective.every = baseEvery;
    def.monsterHpMul = baseHp;
    def.monsterDmgMul = baseDmg;
  }
}
