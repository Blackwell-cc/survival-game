import type { ClassId } from '../data/classes';
import { WIN_BONUS, type ClearMat, type DropTable, type MatChance } from '../data/drops';
import { dropTableFor } from '../data/drops';
import { GEAR, MATERIAL_IDS, RARITY_IDS, type GearBaseId, type MaterialId, type RarityId } from '../data/gear';
import type { SetId } from '../data/sets';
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

/**
 * How many times an event with this chance happens out of n tries: exact for small n; for big n a Poisson count
 * while the expected number is small (rare drops like enhance stones), else a bell curve round the mean.
 */
function binomial(n: number, p: number, rng: Rng): number {
  if (n <= 0 || p <= 0) return 0;
  if (p >= 1) return n;
  if (n <= 60) {
    let hits = 0;
    for (let k = 0; k < n; k++) if (rng.next() < p) hits++;
    return hits;
  }
  const mean = n * p;
  if (mean < 30) {
    // Knuth: multiply uniform numbers until the product drops below e^-mean.
    const limit = Math.exp(-mean);
    let k = 0;
    let product = rng.next();
    while (product > limit && k < n) {
      k++;
      product *= rng.next();
    }
    return k;
  }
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

/** Can a character of this class wear this piece? */
function canWear(base: GearBaseId, classId: ClassId): boolean {
  const classes = GEAR[base].classes;
  return !classes || classes.includes(classId);
}

/** Gear one pool roll on this table gives for this class, or null when the class can't wear anything in the pool. */
function rollGear(table: DropTable, classId: ClassId, source: keyof DropTable['rarity'], rng: Rng): GearItem | null {
  return rollFrom(table.items, table.tier, table.rarity[source], classId, rng);
}

/** One item picked by weight among the pieces this class can wear, in a rarity drawn from the weights. */
function rollFrom(items: readonly { base: GearBaseId; weight: number }[], tier: number, rarity: Partial<Record<RarityId, number>>, classId: ClassId, rng: Rng): GearItem | null {
  const pool = items.filter((e) => canWear(e.base, classId));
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
  return rollItem(base, tier, rollRarity(rarity, rng), rng);
}

/** Rolls the rewards of one finished run. A defeat pays what was earned along the way; a win pays more, plus the boss. */
/**
 * Zone stages run longer and spawn far more monsters than the drop tables were tuned for (each table's `typical`
 * win). Their per-kill material and gear chances are scaled down by this much, so a win pays about what docs/06
 * plans (enhance stones stay scarce) instead of two or three times more. 1 for a stage no bigger than the table's own.
 */
export function killScale(table: DropTable, typicalWin?: DropTable['typical']): number {
  if (!typicalWin) return 1;
  const tuned = Object.values(table.typical.killsBy).reduce((sum, n) => sum + n, 0);
  const stage = Object.values(typicalWin.killsBy).reduce((sum, n) => sum + n, 0);
  return stage > tuned && tuned > 0 ? tuned / stage : 1;
}

/** `scale` is killScale for the stage that was played (1 for the old single maps). */
export function rollRewards(run: RunFacts, table: DropTable, rng: Rng, scale = 1): RunRewards {
  const out = emptyRewards();
  const bonus = run.won ? WIN_BONUS : 1;

  // Coins
  out.coins = Math.floor(
    run.kills * table.coins.kill * bonus + run.elites * table.coins.elite + run.chests * table.coins.chest + (run.won ? table.coins.boss : 0),
  );

  // Materials: each kind of monster, elites, chests and the boss
  for (const [monster, count] of Object.entries(run.killsBy)) {
    rollMats(out, table.killMats.byMonster[monster] ?? table.killMats.other, count, rng, bonus * scale);
  }
  rollMats(out, table.eliteMats, run.elites, rng);
  rollMats(out, table.chestMats, run.chests, rng);
  if (run.won) {
    for (const id of MATERIAL_IDS) {
      const range = table.bossMats[id];
      // A clear bonus can have a chance (enhance stones are never sure).
      if (range && (range[2] === undefined || rng.next() < range[2])) addMat(out, id, range[0] + rng.int(range[1] - range[0] + 1));
    }
  }

  // Pool gear (Common and Good): kills, elites and chests each give a chance; a cleared stage gives sure rolls
  const rolls: (keyof DropTable['rarity'])[] = [];
  const push = (source: keyof DropTable['rarity'], n: number) => {
    for (let k = 0; k < n; k++) rolls.push(source);
  };
  push('kill', binomial(run.kills, Math.min(1, table.gear.kill * bonus * scale), rng));
  push('elite', binomial(run.elites, table.gear.elite, rng));
  push('chest', binomial(run.chests, table.gear.chest, rng));
  if (run.won) push('boss', table.gear.bossRolls);
  for (const source of rolls) {
    const item = rollGear(table, run.classId, source, rng);
    if (item) out.items.push(item);
  }
  // Rare, Epic and Legendary pieces: each has its own small chance when the stage is cleared, only for pieces the class can wear.
  if (run.won) {
    for (const drop of table.rares) {
      if (!canWear(drop.base, run.classId)) continue;
      if (rng.next() < drop.chance) out.items.push(rollItem(drop.base, table.tier, drop.rarity, rng));
    }
  }
  return out;
}

/** Adds two sets of rewards (runs played back to back before the village shows the report). */
export function mergeRewards(a: RunRewards, b: RunRewards): RunRewards {
  const mats: Partial<Record<MaterialId, number>> = { ...a.mats };
  for (const id of MATERIAL_IDS) if (b.mats[id]) mats[id] = (mats[id] ?? 0) + (b.mats[id] ?? 0);
  return { coins: a.coins + b.coins, mats, items: [...a.items, ...b.items] };
}

// ---------------------------------------------------------------- what a stage drops, for the stage info

/** One line of a stage's drop list. */
export interface DropEntry {
  kind: 'coin' | 'mat' | 'gear';
  /** The material or gear id; 'coin' for coins. */
  id: MaterialId | GearBaseId | 'coin';
  /** Chance of getting at least one in a typical win (0..1); coins are always 1. */
  chance: number;
  /** Coins and materials: about how many a typical win gives, [defeat-ish low, win]. */
  amount?: readonly [number, number];
  /** Gear: the rarities it can come in, lowest first. */
  rarities?: RarityId[];
  /** Gear: the chance (0..1) of at least one in a typical win, for each rarity it can come in. */
  byRarity?: Partial<Record<RarityId, number>>;
  /** From the stage's rare list (Rare, Epic, Legendary), not the Common/Good pool. */
  rare?: true;
  /** The stage's own piece (drops only here). */
  exclusive?: true;
  set?: SetId;
}

export interface DropList {
  stageId: string;
  tier: number;
  /** A boss stage: winning gives the reward chest. */
  bossChest: boolean;
  /** Pool gear (Common/Good) first, then the rares from the commonest up, rarest last; coins and materials follow. */
  entries: DropEntry[];
}

/** 1 - e^-x: the chance of at least one when about x are expected. */
const atLeastOne = (expected: number): number => 1 - Math.exp(-expected);
/** Five decimals, so a 0.05% chance survives rounding (the lists show 0.05%, never 0%). */
const rate = (p: number): number => Math.round(p * 100000) / 100000;

/** What a clear bonus gives on average and how likely it is at all. */
function clearOf(range: ClearMat | undefined): { chance: number; avg: number } {
  if (!range) return { chance: 0, avg: 0 };
  return { chance: range[2] ?? 1, avg: (range[0] + range[1]) / 2 };
}

/**
 * The list of what a stage drops with a rate on each line (owner 2026-12-05: shown before the stage, with
 * the stage's own rare standing out). The rates are for a typical win (DropTable.typical); a character's class
 * hides the pieces it can't wear. The real drops are rolled by rollRewards from the run itself, from the same table.
 */
export function dropTable(stageId: string, classId?: ClassId, typicalWin?: DropTable['typical']): DropList {
  const table = dropTableFor(stageId);
  // A zone stage works out what a typical win looks like from its own spawn curve (typicalOf in src/data/zones.ts).
  const typical = typicalWin ?? table.typical;
  const kills = Object.values(typical.killsBy).reduce((sum, n) => sum + n, 0);
  const scale = killScale(table, typicalWin);
  const entries: DropEntry[] = [];

  // Coins: a short run to a full win.
  const winCoins = Math.floor(kills * table.coins.kill * WIN_BONUS + typical.elites * table.coins.elite + typical.chests * table.coins.chest + table.coins.boss);
  const lossCoins = Math.floor((kills / 3) * table.coins.kill + table.coins.elite + table.coins.chest);
  entries.push({ kind: 'coin', id: 'coin', chance: 1, amount: [lossCoins, winCoins] });

  // Materials
  for (const id of MATERIAL_IDS) {
    let expected = 0;
    for (const [monster, n] of Object.entries(typical.killsBy)) expected += n * (table.killMats.byMonster[monster]?.[id] ?? table.killMats.other[id] ?? 0) * WIN_BONUS * scale;
    expected += typical.elites * (table.eliteMats[id] ?? 0) + typical.chests * (table.chestMats[id] ?? 0);
    const range = table.bossMats[id];
    const clear = clearOf(range);
    if (expected <= 0 && !range) continue;
    const typicalCount = Math.round(expected + clear.avg * clear.chance);
    const chance = 1 - (1 - clear.chance) * Math.exp(-expected);
    entries.push({ kind: 'mat', id, chance: rate(chance), amount: [clear.chance >= 1 && range ? range[0] : 0, Math.max(1, typicalCount)] });
  }

  // Pool gear (Common/Good): the number of rolls a typical win makes, split by each piece's share of the pool and by rarity.
  const rolls = {
    kill: kills * table.gear.kill * WIN_BONUS * scale,
    elite: typical.elites * table.gear.elite,
    chest: typical.chests * table.gear.chest,
    boss: table.gear.bossRolls,
  };
  const pool = table.items.filter((e) => !classId || canWear(e.base, classId));
  const total = pool.reduce((sum, e) => sum + e.weight, 0);
  const rarityRolls: Partial<Record<RarityId, number>> = {};
  for (const source of ['kill', 'elite', 'chest', 'boss'] as const) {
    const weights = table.rarity[source];
    const sum = RARITY_IDS.reduce((acc, r) => acc + (weights[r] ?? 0), 0) || 1;
    for (const r of RARITY_IDS) if (weights[r]) rarityRolls[r] = (rarityRolls[r] ?? 0) + (rolls[source] * (weights[r] ?? 0)) / sum;
  }
  const gear: DropEntry[] = pool.map((e) => {
    const byRarity: Partial<Record<RarityId, number>> = {};
    let expected = 0;
    for (const r of RARITY_IDS) {
      const x = ((rarityRolls[r] ?? 0) * e.weight) / Math.max(1, total);
      if (x <= 0) continue;
      byRarity[r] = rate(atLeastOne(x));
      expected += x;
    }
    return { kind: 'gear', id: e.base, chance: rate(atLeastOne(expected)), rarities: RARITY_IDS.filter((r) => byRarity[r]), byRarity, set: GEAR[e.base].set };
  });
  gear.sort((a, b) => Number(!!b.set) - Number(!!a.set) || b.chance - a.chance);

  // The rares: each has its own chance, the same for every class that can wear it. Commonest first, the rarest last.
  const rares: DropEntry[] = table.rares
    .filter((r) => !classId || canWear(r.base, classId))
    .map((r) => ({
      kind: 'gear' as const,
      id: r.base,
      chance: rate(r.chance),
      rarities: [r.rarity],
      byRarity: { [r.rarity]: rate(r.chance) },
      rare: true as const,
      exclusive: r.exclusive,
      set: GEAR[r.base].set,
    }))
    .sort((a, b) => RARITY_IDS.indexOf(a.rarities[0]) - RARITY_IDS.indexOf(b.rarities[0]) || b.chance - a.chance);
  return { stageId, tier: table.tier, bossChest: table.boss, entries: [...gear, ...rares, ...entries] };
}
