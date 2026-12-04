import type { ClassId } from '../data/classes';
import { WIN_BONUS, type DropTable, type MatChance } from '../data/drops';
import { GEAR, MATERIAL_IDS, type MaterialId } from '../data/gear';
import { rollItem, rollRarity, type GearItem } from './gear';
import type { Rng } from './rng';

/**
 * What a run pays out: coins, materials and gear, rolled once at the end from what happened
 * (docs/06-items-economy.md). The numbers come from the map's drop table (src/data/drops.ts).
 */

/** What the fight left behind, read from the run summary. */
export interface RunFacts {
  won: boolean;
  classId: ClassId;
  kills: number;
  /** Kills by monster id. */
  killsBy: Record<string, number>;
  elites: number;
  chests: number;
}

export interface RunRewards {
  coins: number;
  mats: Partial<Record<MaterialId, number>>;
  /** Gear with empty ids; the bag numbers them when it takes them in. */
  items: GearItem[];
}

export function emptyRewards(): RunRewards {
  return { coins: 0, mats: {}, items: [] };
}

/** How many times an event with this chance happens out of n tries (exact for small n, normal estimate for big n). */
function binomial(n: number, p: number, rng: Rng): number {
  if (n <= 0 || p <= 0) return 0;
  if (p >= 1) return n;
  if (n <= 60) {
    let hits = 0;
    for (let k = 0; k < n; k++) if (rng.next() < p) hits++;
    return hits;
  }
  const mean = n * p;
  const sd = Math.sqrt(n * p * (1 - p));
  // Box-Muller: a bell curve around the mean, so rare drops across thousands of kills still vary run to run.
  const u = Math.max(rng.next(), 1e-9);
  const v = rng.next();
  const z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  return Math.max(0, Math.min(n, Math.round(mean + sd * z)));
}

function addMat(out: RunRewards, id: MaterialId, n: number): void {
  if (n > 0) out.mats[id] = (out.mats[id] ?? 0) + n;
}

function rollMats(out: RunRewards, chances: MatChance, tries: number, rng: Rng, mul = 1): void {
  for (const id of MATERIAL_IDS) {
    const p = chances[id];
    if (p) addMat(out, id, binomial(tries, Math.min(1, p * mul), rng));
  }
}

/** Gear one roll on this table gives for this class, or null when the class can't wear anything in the table. */
function rollGear(table: DropTable, classId: ClassId, source: keyof DropTable['rarity'], rng: Rng): GearItem | null {
  const pool = table.items.filter((e) => {
    const classes = GEAR[e.base].classes;
    return !classes || classes.includes(classId);
  });
  if (pool.length === 0) return null;
  const total = pool.reduce((sum, e) => sum + e.weight, 0);
  let left = rng.next() * total;
  let base = pool[pool.length - 1].base;
  for (const e of pool) {
    left -= e.weight;
    if (left < 0) {
      base = e.base;
      break;
    }
  }
  return rollItem(base, table.tier, rollRarity(table.rarity[source], rng), rng);
}

/** Rolls the rewards of one finished run. A defeat pays what was earned along the way; a win pays more, plus the boss. */
export function rollRewards(run: RunFacts, table: DropTable, rng: Rng): RunRewards {
  const out = emptyRewards();
  const bonus = run.won ? WIN_BONUS : 1;

  // Coins
  out.coins = Math.floor(
    run.kills * table.coins.kill * bonus + run.elites * table.coins.elite + run.chests * table.coins.chest + (run.won ? table.coins.boss : 0),
  );

  // Materials: each kind of monster, elites, chests and the boss
  for (const [monster, count] of Object.entries(run.killsBy)) {
    rollMats(out, table.killMats.byMonster[monster] ?? table.killMats.other, count, rng, bonus);
  }
  rollMats(out, table.eliteMats, run.elites, rng);
  rollMats(out, table.chestMats, run.chests, rng);
  if (run.won) {
    for (const id of MATERIAL_IDS) {
      const range = table.bossMats[id];
      if (range) addMat(out, id, range[0] + rng.int(range[1] - range[0] + 1));
    }
  }

  // Gear: kills, elites and chests each give a chance; the boss gives sure rolls
  const rolls: (keyof DropTable['rarity'])[] = [];
  const push = (source: keyof DropTable['rarity'], n: number) => {
    for (let k = 0; k < n; k++) rolls.push(source);
  };
  push('kill', binomial(run.kills, Math.min(1, table.gear.kill * bonus), rng));
  push('elite', binomial(run.elites, table.gear.elite, rng));
  push('chest', binomial(run.chests, table.gear.chest, rng));
  if (run.won) push('boss', table.gear.bossRolls);
  for (const source of rolls) {
    const item = rollGear(table, run.classId, source, rng);
    if (item) out.items.push(item);
  }
  return out;
}

/** Adds two sets of rewards (runs played back to back before the village shows the report). */
export function mergeRewards(a: RunRewards, b: RunRewards): RunRewards {
  const mats: Partial<Record<MaterialId, number>> = { ...a.mats };
  for (const id of MATERIAL_IDS) if (b.mats[id]) mats[id] = (mats[id] ?? 0) + (b.mats[id] ?? 0);
  return { coins: a.coins + b.coins, mats, items: [...a.items, ...b.items] };
}
