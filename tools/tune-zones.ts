/**
 * Finds, for each zone stage, the numbers (ZONE_TUNING in src/data/zones.ts) that make the balance bot win about as often as the
 * target for that stage (targetFor in tools/bot-lib.ts) with a character at the stage's recommended level and NO gear (GEAR=none).
 * It only suggests numbers: paste the printed lines into ZONE_TUNING and check the result with tools/sim-zones.ts. Same build and run
 * steps as tools/sim-zones.ts:
 *   node <dir>/tune-zones.js [runs=40] [filter=all] [classId=warrior]
 * A stage is won by reaching its boss and then beating it, so two knobs are searched, each against its own goal:
 *   density d (0.12 .. 3): every spawn rate and every ring event's count is multiplied by d (a raid's bandits come 1/d as far
 *     apart). Goal: the share of runs that reach the boss.
 *   bossHpMul b (0.1 .. 12): the boss's HP. Goal: the share of runs that reached the boss and then won.
 * On an escort or defend stage the wagon's or farm's HP h (1 .. 2.5) comes first when the stage is too hard as built: the monsters
 * that spawn round it do not depend on density, so a long drive needs a sturdier wagon.
 * The two goals multiply to the stage's target. A normal stage's boss is meant to be beaten by 93% of those who reach it; the zone
 * bosses (stages 5 and 10) by about half. Only when even d = 0.25 is too hard is `toughness` t (0.2 .. 1) lowered: how much of
 * the stage's growth in monster HP and touch damage it keeps.
 */
import { ZONES, ZONE_TUNING } from '../src/data/zones';
import { applyEnvSteps, isClassId, kitFor, play, targetFor } from './bot-lib';

const [, , runsArg = '40', filterArg = 'all', classArg = 'warrior'] = process.argv;
const runs = Math.max(8, Number(runsArg) || 40);
const classId = isClassId(classArg) ? classArg : 'warrior';
const wanted = filterArg.split(',').filter(Boolean);

/** Seeds the runs use; SEED_BASE=7919 makes a second pass with other seeds (a tuned value fits the seeds it was tuned on). */
const SEED_BASE = Number(process.env.SEED_BASE ?? 104729) || 104729;
const D_MIN = 0.12;
const D_MAX = 3;
const T_MIN = 0.05;
const B_MIN = 0.1;
const B_MAX = 12;
/** A wagon or farm may be made this many times sturdier than the spec's first guess (and never more than 3 times a plain one in all). */
const H_MAX = 2.5;
const H_TOTAL_MAX = 3;

/**
 * How long the fight with a stage's boss should take a hero who wins, in seconds (the bot fights while the Red Zone's leftovers are
 * still on the field, so it takes longer than a player aiming at the boss). Only the stage bosses of the other stages are timed this way;
 * the zone bosses (5 and 10) are tuned by how often the fight is won.
 */
const FIGHT_SECONDS: Record<string, readonly number[]> = {
  meadow: [50, 55, 60, 65, 0, 70, 75, 80, 85, 0],
  mushroom: [80, 85, 90, 95, 0, 100, 100, 105, 110, 0],
};

/** Of the runs that reach the boss, how many should win. */
function bossWinShare(index: number): number {
  return index === 5 ? 0.5 : index === 10 ? 0.42 : 0.93;
}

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
      objective?: { kind: string; every?: number; hp?: number };
    };
    const baseRates = def.spawnRate.map(([, r]) => r);
    const baseCounts = def.events.map((ev) => ev.count ?? (ev.kind === 'elite' ? 1 : 0));
    const baseBoss = def.bossHpMul ?? 1;
    const baseHp = def.monsterHpMul ?? 1;
    const baseDmg = def.monsterDmgMul ?? 1;
    const baseEvery = def.objective?.kind === 'raid' ? def.objective.every : undefined;
    const baseObjHp = def.objective && def.objective.kind !== 'raid' ? def.objective.hp : undefined;
    const hMax = Math.max(1, Math.min(H_MAX, H_TOTAL_MAX / (ZONE_TUNING[stage.id]?.objectiveHp ?? 1)));
    const target = targetFor(stage);
    const winShare = bossWinShare(stage.index);
    const reachGoal = Math.min(0.99, target / winShare);

    const measure = (d: number, t: number, b: number, h: number): { reach: number; winGivenReach: number; win: number; fight: number } => {
      def.spawnRate.forEach((key, i) => (key[1] = baseRates[i] * d));
      def.events.forEach((ev, i) => {
        if (ev.kind === 'ring') ev.count = Math.max(3, Math.round(baseCounts[i] * d));
        else if (ev.kind === 'elite') ev.count = Math.max(1, Math.round(baseCounts[i] * Math.min(1, d)));
      });
      def.bossHpMul = baseBoss * b;
      if (baseEvery !== undefined && def.objective) def.objective.every = baseEvery / d;
      if (baseObjHp !== undefined && def.objective) def.objective.hp = baseObjHp * h;
      def.monsterHpMul = 1 + (baseHp - 1) * t;
      def.monsterDmgMul = 1 + (baseDmg - 1) * t;
      let reached = 0;
      let wins = 0;
      let fightTotal = 0;
      for (let seed = 1; seed <= runs; seed++) {
        const r = play({ stage: stage.def, seed: seed * SEED_BASE, classId, charLevel: stage.recommendedLevel, gear: kitFor(stage, classId) });
        if (r.bossReachedAt >= 0) reached++;
        if (r.won) {
          wins++;
          fightTotal += Math.max(0, r.time - r.bossReachedAt - 2);
        }
      }
      return { reach: reached / runs, winGivenReach: reached ? wins / reached : 0, win: wins / runs, fight: wins ? fightTotal / wins : 9999 };
    };
    /** Bisect on the knob's log until `at` is near `goal`; `rising`: the value grows with the knob (else it falls). */
    const search = (lo0: number, hi0: number, at: (v: number) => number, goal: number, iters: number, rising = false) => {
      let lo = Math.log(lo0);
      let hi = Math.log(hi0);
      let best = { v: Math.exp((lo + hi) / 2), w: 0, gap: Infinity };
      for (let it = 0; it < iters; it++) {
        const mid = (lo + hi) / 2;
        const v = Math.exp(mid);
        const w = at(v);
        const gap = Math.abs(w - goal);
        if (gap < best.gap) best = { v, w, gap };
        if (gap <= 0.04) break;
        if (w > goal === rising) hi = mid;
        else lo = mid;
      }
      return best;
    };

    let d = 1;
    let t = 1;
    let b = 1;
    let h = 1;
    const reach = (dd = d, tt = t, hh = h, bb = b) => measure(dd, tt, bb, hh).reach;
    // 1. Spawn density until enough runs reach the boss. A stage that is too hard as built first loses density down to half, then (the
    // steps below, in order) gets a sturdier wagon or farm and less of the growth in monster toughness; only after the toughness is
    // nearly gone does the density fall below half.
    const easy = reach(1, 1, 1, 1);
    if (easy >= reachGoal - 0.01) {
      d = search(1, D_MAX, (v) => reach(v, 1, 1, 1), reachGoal, 8).v;
    } else {
      const steps = [{ t: 1, h: 1 }, ...[1, 0.7, 0.5, 0.35, 0.2, 0.05].map((tt) => ({ t: tt, h: baseObjHp !== undefined ? hMax : 1 }))];
      const step = steps.find((st) => reach(0.5, st.t, st.h, 1) >= reachGoal - 0.04);
      if (step) {
        t = step.t;
        h = step.h;
        d = search(0.5, 1.3, (v) => reach(v, t, h, 1), reachGoal, 7).v;
        // A wagon that did not need the extra HP keeps its own.
        if (h > 1 && reach(d, t, 1, 1) >= reachGoal - 0.04) h = 1;
      } else {
        t = T_MIN;
        h = baseObjHp !== undefined ? hMax : 1;
        d = search(D_MIN, 0.5, (v) => reach(v, t, h, 1), reachGoal, 7).v;
      }
    }
    // 2. The boss's HP, so that the share of those who reach the boss and win matches; then density once more (the hero meets the boss in another state).
    const bossGoal = () => Math.min(0.99, target / Math.max(0.2, reach()));
    const fightGoal = FIGHT_SECONDS[stage.zone]?.[stage.index - 1] ?? 0;
    if (d > D_MIN && t === 1 && fightGoal === 0) d = search(d / 1.7, Math.min(D_MAX, d * 1.7), (v) => reach(v, t, h, b), reachGoal, 5).v;
    if (fightGoal > 0) {
      // A stage boss: its HP makes the fight last about as long as the goal, as long as the fight is still won.
      b = search(B_MIN, B_MAX, (v) => Math.min(3, measure(d, t, v, h).fight / fightGoal), 1, 8, true).v;
      if (measure(d, t, b, h).winGivenReach < bossGoal() - 0.06) b = search(B_MIN, b, (v) => measure(d, t, v, h).winGivenReach, bossGoal(), 6).v;
    } else {
      b = search(B_MIN, B_MAX, (v) => measure(d, t, v, h).winGivenReach, bossGoal(), 8).v;
    }
    const final = measure(d, t, b, h);
    const now = ZONE_TUNING[stage.id] ?? { scale: 1 };
    const parts = [`scale: ${(now.scale * d).toFixed(2)}`];
    const toughOut = (now.toughness ?? 1) * t;
    const bossOut = (now.bossHpMul ?? 1) * b;
    const hpOut = (now.objectiveHp ?? 1) * h;
    if (Math.abs(toughOut - 1) > 0.005) parts.push(`toughness: ${toughOut.toFixed(2)}`);
    if (Math.abs(bossOut - 1) > 0.005) parts.push(`bossHpMul: ${bossOut.toFixed(2)}`);
    if (Math.abs(hpOut - 1) > 0.005) parts.push(`objectiveHp: ${hpOut.toFixed(2)}`);
    console.log(`'${stage.id}': { ${parts.join(', ')} }, // ${stage.theme} lv ${stage.recommendedLevel}: win ${Math.round(final.win * 100)}% (target ${Math.round(target * 100)}%), reach ${Math.round(final.reach * 100)}%`);

    // Put it back for the next stage.
    def.spawnRate.forEach((key, i) => (key[1] = baseRates[i]));
    def.events.forEach((ev, i) => {
      if (ev.kind === 'ring' || ev.kind === 'elite') ev.count = baseCounts[i];
    });
    def.bossHpMul = def.bossHpMul === undefined && baseBoss === 1 ? undefined : baseBoss;
    if (baseEvery !== undefined && def.objective) def.objective.every = baseEvery;
    if (baseObjHp !== undefined && def.objective) def.objective.hp = baseObjHp;
    def.monsterHpMul = baseHp;
    def.monsterDmgMul = baseDmg;
  }
}
