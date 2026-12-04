import type { ClassId } from '../data/classes';
import {
  ENHANCE,
  ENHANCE_MAIN_PER_PLUS,
  GEAR,
  MAX_PLUS,
  RARITIES,
  RARITY_IDS,
  STAT_CAPS,
  STAT_IDS,
  SUB_STATS,
  isGearBaseId,
  tierDef,
  type EnhanceStep,
  type FullStats,
  type GearBaseId,
  type RarityId,
  type StatId,
  type Stats,
} from '../data/gear';
import { SETS, SET_IDS, type SetBonus, type SetDef, type SetId } from '../data/sets';
import type { Rng } from './rng';

/**
 * Gear as plain data and rules (docs/06-items-economy.md). No Phaser and no storage, so a server can
 * roll and check items later. One piece of gear is a GearItem; its stats are worked out from it on demand.
 */

export interface SubStat {
  stat: StatId;
  value: number;
}

export interface GearItem {
  /** Unique within a character's bag. */
  id: string;
  base: GearBaseId;
  /** Which map's gear it is (TIERS in src/data/gear.ts). */
  tier: number;
  rarity: RarityId;
  /** Enhancement level, 0..MAX_PLUS. */
  plus: number;
  /** The random extra stats, fixed when the item drops. */
  subs: SubStat[];
}

export function emptyStats(): FullStats {
  return { hp: 0, atk: 0, def: 0, speed: 0, crit: 0, cdr: 0, magnet: 0 };
}

/** Rounds a stat the way the game shows it, so what the tooltip says is what the run uses. */
function roundStat(stat: StatId, value: number): number {
  switch (stat) {
    case 'hp':
    case 'def':
    case 'speed':
      return Math.round(value);
    case 'atk':
      return Math.round(value * 10) / 10;
    default:
      return Math.round(value * 1000) / 1000;
  }
}

/** Main stats of an item after tier, rarity and enhancement. */
export function mainStats(item: GearItem): Stats {
  const base = GEAR[item.base];
  const mul = tierDef(item.tier).mainMul * RARITIES[item.rarity].mainMul * (1 + ENHANCE_MAIN_PER_PLUS * item.plus);
  const out: Stats = {};
  for (const stat of STAT_IDS) {
    const v = base.main[stat];
    if (v) out[stat] = roundStat(stat, v * mul);
  }
  return out;
}

/** Everything the item gives: main stats plus its rolled extras. */
export function itemStats(item: GearItem): FullStats {
  const out = emptyStats();
  for (const [stat, value] of Object.entries(mainStats(item)) as [StatId, number][]) out[stat] += value;
  for (const sub of item.subs) out[sub.stat] += sub.value;
  for (const stat of STAT_IDS) out[stat] = roundStat(stat, out[stat]);
  return out;
}

// ---------------------------------------------------------------- sets

export interface SetProgress {
  set: SetDef;
  /** How many different pieces of the set are in the list. */
  count: number;
  /** Which pieces are in the list. */
  have: Set<GearBaseId>;
  bonuses: (SetBonus & { active: boolean })[];
}

/** How far each set the given (worn) items get; only sets with at least one piece. A piece twice (never worn twice) counts once. */
export function setProgress(items: readonly GearItem[]): SetProgress[] {
  const out: SetProgress[] = [];
  for (const id of SET_IDS) {
    const set = SETS[id];
    const have = new Set<GearBaseId>(items.map((i) => i.base).filter((b) => set.pieces.includes(b)));
    if (have.size === 0) continue;
    out.push({ set, count: have.size, have, bonuses: set.bonuses.map((b) => ({ ...b, active: have.size >= b.pieces })) });
  }
  return out;
}

export function setPiecesWorn(items: readonly GearItem[], id: SetId): number {
  return setProgress(items).find((p) => p.set.id === id)?.count ?? 0;
}

/** The stats every active set bonus adds (bonuses stack: the 3-piece one comes on top of the 2-piece one). */
export function setBonusStats(items: readonly GearItem[]): FullStats {
  const out = emptyStats();
  for (const progress of setProgress(items)) {
    for (const bonus of progress.bonuses) {
      if (!bonus.active) continue;
      for (const stat of STAT_IDS) out[stat] += bonus.stats[stat] ?? 0;
    }
  }
  return out;
}

/** Sum of several items' stats plus their set bonuses, with the caps applied. */
export function sumStats(items: readonly GearItem[]): FullStats {
  const out = setBonusStats(items);
  for (const item of items) {
    const s = itemStats(item);
    for (const stat of STAT_IDS) out[stat] += s[stat];
  }
  for (const stat of STAT_IDS) {
    const cap = STAT_CAPS[stat];
    out[stat] = roundStat(stat, cap === undefined ? out[stat] : Math.min(cap, out[stat]));
  }
  return out;
}

export type WearProblem = 'class' | 'level';

/** null when the character can wear the item; otherwise why not. */
export function wearProblem(item: GearItem, classId: ClassId, charLevel: number): WearProblem | null {
  const classes = GEAR[item.base].classes;
  if (classes && !classes.includes(classId)) return 'class';
  if (charLevel < tierDef(item.tier).reqLevel) return 'level';
  return null;
}

export function reqLevel(item: GearItem): number {
  return tierDef(item.tier).reqLevel;
}

/** Merchant price: grows with rarity and tier, and a little with each + (the coins put into it come back in part). */
export function sellValue(item: GearItem): number {
  const base = GEAR[item.base].sell * RARITIES[item.rarity].sell * tierDef(item.tier).costMul;
  return Math.max(1, Math.round(base * (1 + 0.3 * item.plus)));
}

// ---------------------------------------------------------------- rolling

function pickWeighted<T>(entries: readonly { item: T; weight: number }[], rng: Rng): T {
  const total = entries.reduce((sum, e) => sum + e.weight, 0);
  let left = rng.next() * total;
  for (const e of entries) {
    left -= e.weight;
    if (left < 0) return e.item;
  }
  return entries[entries.length - 1].item;
}

export function rollRarity(weights: Partial<Record<RarityId, number>>, rng: Rng): RarityId {
  const entries = RARITY_IDS.filter((id) => (weights[id] ?? 0) > 0).map((id) => ({ item: id, weight: weights[id] ?? 0 }));
  return entries.length > 0 ? pickWeighted(entries, rng) : 'common';
}

/** A new item with its extras rolled. The id is left empty: the bag gives it one when it takes the item in. */
export function rollItem(base: GearBaseId, tier: number, rarity: RarityId, rng: Rng): GearItem {
  const def = GEAR[base];
  const mul = tierDef(tier).mainMul;
  const subs: SubStat[] = [];
  // An extra never repeats a main stat or another extra.
  const pool = SUB_STATS.filter((s) => def.main[s.stat] === undefined);
  for (let k = 0; k < RARITIES[rarity].subs && pool.length > 0; k++) {
    const entry = pickWeighted(
      pool.map((s) => ({ item: s, weight: s.weight })),
      rng,
    );
    pool.splice(pool.indexOf(entry), 1);
    subs.push({ stat: entry.stat, value: Math.max(roundStat(entry.stat, 0.001), roundStat(entry.stat, rng.range(entry.min, entry.max) * mul)) });
  }
  return { id: '', base, tier, rarity, plus: 0, subs };
}

// ---------------------------------------------------------------- enhancement

/** What going from `item.plus` to the next + asks for; null at the top. */
export function enhanceStep(item: GearItem): (EnhanceStep & { coinsDue: number; target: number }) | null {
  if (item.plus >= MAX_PLUS) return null;
  const step = ENHANCE[item.plus];
  return { ...step, coinsDue: Math.round(step.coins * tierDef(item.tier).costMul), target: item.plus + 1 };
}

/** Cleans an item read from storage; null when it can't be used. */
export function cleanItem(value: unknown): GearItem | null {
  if (typeof value !== 'object' || value === null) return null;
  const v = value as Record<string, unknown>;
  if (typeof v.id !== 'string' || !isGearBaseId(v.base)) return null;
  const rarity = RARITY_IDS.find((id) => id === v.rarity);
  if (!rarity) return null;
  const subs: SubStat[] = [];
  if (Array.isArray(v.subs)) {
    for (const s of v.subs) {
      const sub = s as Record<string, unknown>;
      const stat = STAT_IDS.find((id) => id === sub?.stat);
      const amount = Number(sub?.value);
      if (stat && Number.isFinite(amount) && amount > 0) subs.push({ stat, value: amount });
    }
  }
  return {
    id: v.id,
    base: v.base,
    tier: Math.max(1, Math.min(5, Math.floor(Number(v.tier)) || 1)),
    rarity,
    plus: Math.max(0, Math.min(MAX_PLUS, Math.floor(Number(v.plus)) || 0)),
    subs: subs.slice(0, 3),
  };
}
