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
/**
 * The rare healing leaf a monster drops restores this share of max HP (owner 2026-12-06: the ground tag shows the
 * share, so it is a share now instead of a flat 30 HP, which also kept it useful for high-HP heroes).
 */
export const LEAF_HEAL = 0.2;

export type ChestKind = 'wood' | 'gold';

export const CHEST = {
  /**
   * First wooden chest appears this many seconds into the run, then one every `woodEvery` seconds
   * (owner 2026-12-05: fewer chests; was 60 and 90). A 9-minute run gets about three.
   */
  firstWood: 120,
  woodEvery: 150,
  /** A new wooden chest is skipped while this many are still waiting on the field. They appear at landmarks. */
  maxWood: 2,
  /** Items inside each kind of chest. Elites drop the gold one. */
  items: { wood: 1, gold: 2 } as Record<ChestKind, number>,
  /** The hero opens a chest by touching it: hero radius plus this. */
  reach: 18,
  /** The common "pile of EXP gems" result: this many gems, each worth this share of the EXP to the next level. */
  gemPile: { count: 6, share: 0.06 },
};

/** `gems`: a small pile of EXP gems instead of an item. */
export type ChestLoot = ItemId | 'gems';

/**
 * What a chest holds, by weight (each table adds up to 100 so they read as percentages). The better the
 * item, the rarer it is (owner 2026-12-05): gem pile < potion < magnet < big gem < bomb. The gold chest
 * from elites rolls on a better table.
 */
export const CHEST_LOOT: Record<ChestKind, readonly { item: ChestLoot; weight: number }[]> = {
  wood: [
    { item: 'gems', weight: 40 },
    { item: 'potion', weight: 30 },
    { item: 'magnet', weight: 15 },
    { item: 'bigGem', weight: 10 },
    { item: 'bomb', weight: 5 },
  ],
  gold: [
    { item: 'potion', weight: 35 },
    { item: 'magnet', weight: 25 },
    { item: 'bigGem', weight: 25 },
    { item: 'bomb', weight: 15 },
  ],
};

/** The big EXP gem is worth this share of the EXP the hero needs for the next level. */
export const BIG_GEM_LEVELS = 1;

export type CrateKind = 'crate' | 'barrel';

export const CRATE = {
  /**
   * Crates and barrels scattered over the map at the start (the camp landmark adds its own). Owner
   * 2026-12-05: harder to find; about one per million px², so less than one per screen on average.
   */
  start: 70,
  /** None of the scattered ones start closer to the hero than this. */
  startAway: 300,
  /** A new one appears somewhere out of sight every this many seconds, while fewer than `max` stand. */
  every: 8,
  max: 90,
  /** Body size for hits. */
  radius: 14,
  /** EXP in the gem a broken crate drops. */
  gemXp: 6,
};

/** What breaks out of a crate or barrel, by weight. `null` = nothing. */
export const CRATE_LOOT: readonly { item: 'gem' | 'bread' | null; weight: number }[] = [
  { item: 'gem', weight: 60 },
  { item: 'bread', weight: 8 },
  { item: null, weight: 32 },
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
