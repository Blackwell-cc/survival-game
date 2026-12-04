/**
 * In-run items, chests and breakable crates (docs/03-stages-monsters.md "หีบสมบัติ" and "ลังไม้และถังไม้",
 * docs/06-items-economy.md "ยาในรอบ"). Every number here is a draft for the prototype: tune it here, not in code.
 * Distances are in world pixels; the world's spawn radius is the distance just outside the visible screen.
 */

/** Things that can lie on the ground besides EXP gems and hearts. */
export type ItemId = 'potion' | 'bigGem' | 'magnet' | 'bomb' | 'bread';

export const ITEM_IDS: readonly ItemId[] = ['potion', 'bigGem', 'magnet', 'bomb', 'bread'];

export function itemNameKey(id: ItemId): string {
  return `item.${id}`;
}

/** The potion slot on the skill bar (Q or tap). */
export const POTION = {
  /** Bottles at the start of every run (no potion shop yet). */
  start: 1,
  max: 3,
  /** Seconds before the next bottle can be used. */
  cooldown: 15,
  /** Share of max HP one bottle restores. */
  heal: 0.35,
};

/** Bread from crates restores this share of max HP. */
export const BREAD_HEAL = 0.1;

export type ChestKind = 'wood' | 'gold';

export const CHEST = {
  /** First wooden chest appears this many seconds into the run, then one every `woodEvery` seconds. */
  firstWood: 60,
  woodEvery: 90,
  /** A new wooden chest is skipped while this many are still waiting on the field. */
  maxWood: 2,
  /** Wooden chests appear this far from the hero, as multiples of the spawn radius (just off screen). */
  woodDistance: [1.05, 1.4] as const,
  /** Items inside each kind of chest. Elites drop the gold one. */
  items: { wood: 1, gold: 2 } as Record<ChestKind, number>,
  /** The hero opens a chest by touching it: hero radius plus this. */
  reach: 18,
};

/** What a chest holds, by weight (they add up to 100 so they read as percentages). */
export const CHEST_LOOT: readonly { item: ItemId; weight: number }[] = [
  { item: 'potion', weight: 40 },
  { item: 'bigGem', weight: 25 },
  { item: 'magnet', weight: 20 },
  { item: 'bomb', weight: 15 },
];

/** The big EXP gem is worth this share of the EXP the hero needs for the next level. */
export const BIG_GEM_LEVELS = 1;

export type CrateKind = 'crate' | 'barrel';

export const CRATE = {
  /** Crates and barrels around the start. */
  start: 7,
  /** Where the starting ones go, as multiples of the spawn radius. */
  startDistance: [0.3, 1.3] as const,
  /** A new one appears every this many seconds while fewer than `max` are near the hero. */
  every: 12,
  max: 10,
  /** New ones appear just off screen. */
  newDistance: [1.05, 1.35] as const,
  /** Ones left farther behind than this (times the spawn radius) are cleared away. */
  forgetDistance: 3,
  /** Body size for hits. */
  radius: 14,
  /** EXP in the gem a broken crate drops. */
  gemXp: 6,
};

/** What breaks out of a crate or barrel, by weight. `null` = nothing. */
export const CRATE_LOOT: readonly { item: 'gem' | 'bread' | null; weight: number }[] = [
  { item: 'gem', weight: 70 },
  { item: 'bread', weight: 10 },
  { item: null, weight: 20 },
];

/**
 * The bomb hits every monster on screen. Normal monsters are wiped out; elites and the boss lose this
 * share of their max HP instead.
 */
export const BOMB = { elite: 0.3, boss: 0.08 };

/** Text that floats over the hero when the item is picked up. */
export function itemGotKey(id: ItemId): string {
  return `item.${id}.got`;
}
