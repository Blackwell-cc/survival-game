/**
 * Finds, for each zone stage, the numbers (ZONE_TUNING in src/data/zones.ts) that make the balance bot win about as often as the
 * target for that stage (targetFor in tools/bot-lib.ts) with a character at the stage's recommended level wearing the stage's own
 * loadout (primaryLoadout: nothing on the first meadow stages, the meadow's plain set on the last one and the first mushroom stages,
 * the zone's own gear after that). It only suggests numbers: paste the printed lines into ZONE_TUNING and check the result with
 * tools/sim-zones.ts (GEAR=none, plain and special). Same build and run steps as tools/sim-zones.ts:
 *   node <dir>/tune-zones.js [runs=16] [filter=all] [classId=warrior]
 * The horde's size is set by hand (HORDE in src/data/zones.ts); three knobs are searched, each against its own goal:
 *   might m (0.04 .. 3): how hard each monster is (touch damage times m, HP times the square root of m). Goal: the share of runs that
 *     reach the boss.
 *   bossHpMul b (0.1 .. 12), only with BOSS=search: the boss's HP, as a multiplier on top of BOSS_HP in src/data/zones.ts. Goal: the share
 *     of runs that reached the boss and then won. By default (since round 8) the boss keeps BOSS_HP and might alone is searched
 *     against the stage's whole win target.
 *   raidEvery e (1 .. 8): on a bandit raid stage, how far apart the raid's groups come (the crates they carry off decide a raid stage
 *     however weak the horde is), searched first.
 *   objectiveHp h (1 .. 2.5): on an escort or defend stage, when even a gentle horde cannot be survived with the wagon's or farm's own
 *     HP, a sturdier one (the monsters that spawn round it do not depend on might).
 * The two goals multiply to the stage's target. A normal stage's boss is meant to be beaten by 93% of those who reach it; the zone
 * bosses (stages 5 and 10) by about half.
 */
import { ZONES, ZONE_TUNING } from '../src/data/zones';
import { applyEnvSteps, isClassId, loadoutStats, play, primaryLoadout, targetFor } from './bot-lib';

const [, , runsArg = '16', filterArg = 'all', classArg = 'warrior'] = process.argv;
const runs = Math.max(8, Number(runsArg) || 40);
const classId = isClassId(classArg) ? classArg : 'warrior';
const wanted = filterArg.split(',').filter(Boolean);

/** Seeds the runs use; SEED_BASE=7919 makes a second pass with other seeds (a tuned value fits the seeds it was tuned on). */
const SEED_BASE = Number(process.env.SEED_BASE ?? 104729) || 104729;
/** The range of the might search, relative to what ZONE_TUNING has now (MMIN=0.4 MMAX=2.5 narrows it for a second pass). */
const M_MIN = Number(process.env.MMIN ?? 0.04) || 0.04;
const M_MAX = Number(process.env.MMAX ?? 3) || 3;
const B_MIN = 0.1;
const B_MAX = 12;
const E_MAX = 8;
/**
 * Round 8 (owner 2026-12-06, "bosses die far too easily"): each boss's HP is BOSS_HP in src/data/zones.ts, set by hand from the
 * fight's length and kept apart from the horde. So the tuner leaves the boss alone and searches might alone against the stage's
 * win target; BOSS=search brings back the old search of bossHpMul as well.
 */
const SEARCH_BOSS = process.env.BOSS === 'search';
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
      bossHpMul?: number;
      monsterHpMul?: number;
      monsterDmgMul?: number;
      objective?: { kind: string; hp?: number; every?: number };
    };
    const baseBoss = def.bossHpMul ?? 1;
    const baseHp = def.monsterHpMul ?? 1;
    const baseDmg = def.monsterDmgMul ?? 1;
    const baseObjHp = def.objective && def.objective.kind !== 'raid' ? def.objective.hp : undefined;
    const baseEvery = def.objective?.kind === 'raid' ? def.objective.every : undefined;
    const hMax = Math.max(1, Math.min(H_MAX, H_TOTAL_MAX / (ZONE_TUNING[stage.id]?.objectiveHp ?? 1)));
    const target = targetFor(stage);
    const winShare = bossWinShare(stage.index);
    const reachGoal = Math.min(0.99, target / winShare);
    const gear = loadoutStats(stage, classId, primaryLoadout(stage));

    const measure = (m: number, b: number, h: number, e = 1): { reach: number; winGivenReach: number; win: number; fight: number } => {
      def.bossHpMul = baseBoss * b;
      if (baseObjHp !== undefined && def.objective) def.objective.hp = baseObjHp * h;
      if (baseEvery !== undefined && def.objective) def.objective.every = baseEvery * e;
      def.monsterHpMul = baseHp * Math.sqrt(m);
      def.monsterDmgMul = baseDmg * m;
      let reached = 0;
      let wins = 0;
      let fightTotal = 0;
      for (let seed = 1; seed <= runs; seed++) {
        const r = play({ stage: stage.def, seed: seed * SEED_BASE, classId, charLevel: stage.recommendedLevel, gear });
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
        if (gap <= 0.06) break;
        if (w > goal === rising) hi = mid;
        else lo = mid;
      }
      return best;
    };

    let m = 1;
    let b = 1;
    let h = 1;
    let e = 1;
    const reach = (mm = m, hh = h, bb = b) => measure(mm, bb, hh, e).reach;
    const fullMeasure = (mm: number, bb: number, hh: number) => measure(mm, bb, hh, e);
    // 1. Might until enough runs reach the boss. A wagon or farm that cannot live through even a gentle horde gets its extra HP first.
    if (baseObjHp !== undefined && reach(0.25, 1, 1) < reachGoal - 0.04) h = hMax;
    if (baseEvery !== undefined && reach(0.25, 1, 1) < reachGoal - 0.04) e = search(1, E_MAX, (v) => ((e = v), reach(0.25, 1, 1)), reachGoal, 5, true).v;
    if (!SEARCH_BOSS) {
      m = search(M_MIN, M_MAX, (v) => fullMeasure(v, 1, h).win, target, 7).v;
      // A wagon that did not need the extra HP keeps its own.
      if (h > 1 && fullMeasure(m, 1, 1).win >= target - 0.06) h = 1;
    } else {
      m = search(M_MIN, M_MAX, (v) => reach(v, h, 1), reachGoal, 6).v;
      // A wagon that did not need the extra HP keeps its own.
      if (h > 1 && reach(m, 1, 1) >= reachGoal - 0.04) h = 1;
      // 2. The boss's HP, so that the share of those who reach the boss and win matches; then might once more (the hero meets the boss in another state).
      const bossGoal = () => Math.min(0.99, target / Math.max(0.2, reach()));
      const fightGoal = FIGHT_SECONDS[stage.zone]?.[stage.index - 1] ?? 0;
      if (fightGoal === 0) m = search(m / 1.6, Math.min(M_MAX, m * 1.6), (v) => reach(v, h, b), reachGoal, 3).v;
      if (fightGoal > 0) {
        // A stage boss: its HP makes the fight last about as long as the goal, as long as the fight is still won.
        b = search(B_MIN, B_MAX, (v) => Math.min(3, fullMeasure(m, v, h).fight / fightGoal), 1, 5, true).v;
        if (fullMeasure(m, b, h).winGivenReach < bossGoal() - 0.06) b = search(B_MIN, b, (v) => fullMeasure(m, v, h).winGivenReach, bossGoal(), 4).v;
      } else {
        b = search(B_MIN, B_MAX, (v) => fullMeasure(m, v, h).winGivenReach, bossGoal(), 5).v;
      }
    }
    let final = fullMeasure(m, b, h);
    // 3. A boss that is too easy (or too hard) whatever its HP leaves the win rate off: then might is searched on the win rate itself.
    if (SEARCH_BOSS && Math.abs(final.win - target) > 0.1) {
      m = search(Math.max(M_MIN, m / 4), Math.min(M_MAX, m * 4), (v) => fullMeasure(v, b, h).win, target, 5).v;
      final = fullMeasure(m, b, h);
    }
    const now = ZONE_TUNING[stage.id] ?? { scale: 1 };
    const parts = [`scale: ${now.scale}`];
    const mightOut = (now.might ?? 1) * m;
    const bossOut = (now.bossHpMul ?? 1) * b;
    const hpOut = (now.objectiveHp ?? 1) * h;
    if (Math.abs(mightOut - 1) > 0.005) parts.push(`might: ${mightOut.toFixed(2)}`);
    if (now.toughness !== undefined) parts.push(`toughness: ${now.toughness}`);
    if (Math.abs(bossOut - 1) > 0.005) parts.push(`bossHpMul: ${bossOut.toFixed(2)}`);
    if (Math.abs(hpOut - 1) > 0.005) parts.push(`objectiveHp: ${hpOut.toFixed(2)}`);
    const everyOut = (now.raidEvery ?? 1) * e;
    if (Math.abs(everyOut - 1) > 0.005) parts.push(`raidEvery: ${everyOut.toFixed(2)}`);
    console.log(`'${stage.id}': { ${parts.join(', ')} }, // ${stage.theme} lv ${stage.recommendedLevel} ${primaryLoadout(stage)}: win ${Math.round(final.win * 100)}% (target ${Math.round(target * 100)}%), reach ${Math.round(final.reach * 100)}%`);

    // Put it back for the next stage.
    def.bossHpMul = def.bossHpMul === undefined && baseBoss === 1 ? undefined : baseBoss;
    if (baseObjHp !== undefined && def.objective) def.objective.hp = baseObjHp;
    if (baseEvery !== undefined && def.objective) def.objective.every = baseEvery;
    def.monsterHpMul = baseHp;
    def.monsterDmgMul = baseDmg;
  }
}
