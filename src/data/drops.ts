import type { GearBaseId, MaterialId, RarityId } from './gear';

/**
 * What a finished run pays out, per map (docs/06-items-economy.md "ความหายาก", "ตีบวก"). The game rolls it
 * once at the end of the run from a summary (kills per monster, elites, chests, boss), so the fight code
 * is never touched. Adding a map = adding one table here, keyed by the stage id; a map without a table
 * pays like the Slime Field. Every number is a draft.
 */

/** Chance (0..1) per event, per material. */
export type MatChance = Partial<Record<MaterialId, number>>;

export interface DropTable {
  /** Tier of the gear this map drops (TIERS in src/data/gear.ts). */
  tier: number;
  /** Coins per kill, per elite killed, per chest opened, and for beating the boss. */
  coins: { kill: number; elite: number; chest: number; boss: number };
  /** Material chance per kill, by monster id; `other` covers monsters that are not listed. */
  killMats: { byMonster: Record<string, MatChance>; other: MatChance };
  eliteMats: MatChance;
  chestMats: MatChance;
  /** Guaranteed on beating the boss: [min, max] of each material. */
  bossMats: Partial<Record<MaterialId, readonly [number, number]>>;
  /** Chance of a gear roll per kill, per elite, per chest. The boss gives `bossRolls` sure rolls. */
  gear: { kill: number; elite: number; chest: number; bossRolls: number };
  /** Rarity weights of a roll, by where it came from. */
  rarity: Record<'kill' | 'elite' | 'chest' | 'boss', Partial<Record<RarityId, number>>>;
  /** Which gear can drop and how often (weights). Only pieces the character's class can wear are picked. */
  items: readonly { base: GearBaseId; weight: number }[];
  /**
   * The stage's own rare (owner 2026-12-05): drops here and nowhere else, only when the stage is cleared.
   * One roll per win: `chance` to get a piece (picked by weight among those the class can wear) in a rarity
   * from `rarity`.
   */
  exclusive?: { items: readonly { base: GearBaseId; weight: number }[]; chance: number; rarity: Partial<Record<RarityId, number>> };
  /** A boss stage: winning also gives the reward chest on the clear screen. */
  boss: boolean;
  /**
   * What a typical win looks like (kills per monster, elites, chests). Only used to work out the rates the
   * stage info shows (dropTable in src/sim/loot.ts); the real drops come from the run itself.
   */
  typical: { killsBy: Record<string, number>; elites: number; chests: number };
}

/** Winning pays more: kills, jellies and stones count this many times (the boss rewards come on top). */
export const WIN_BONUS = 1.4;

const STARTER_ITEMS: DropTable['items'] = [
  { base: 'swordIron', weight: 3 },
  { base: 'greatswordIron', weight: 2 },
  { base: 'wandOak', weight: 3 },
  { base: 'staffOak', weight: 2 },
  { base: 'shieldWood', weight: 4 },
  { base: 'spellbook', weight: 4 },
  { base: 'helmIron', weight: 3 },
  { base: 'hatCloth', weight: 3 },
  { base: 'headbandLeather', weight: 2 },
  { base: 'armorIron', weight: 3 },
  { base: 'robeCloth', weight: 3 },
  { base: 'tunicLeather', weight: 2 },
  { base: 'greavesIron', weight: 3 },
  { base: 'pantsCloth', weight: 2 },
  { base: 'bootsIron', weight: 3 },
  { base: 'bootsLeather', weight: 2 },
  { base: 'ringRuby', weight: 3 },
  { base: 'ringSapphire', weight: 3 },
];

/**
 * Slime Field (tier 1). Assumes about 3,000 kills in a win and 1,000 in a defeat at the 5-minute mark
 * (the spawn curve in src/data/stages.ts), which pays roughly: win 330 coins, 35 green and 25 purple
 * jellies, 6 stones, 1–2 crown shards, 5–6 gear pieces; defeat 60 coins, 10 jellies, 1–2 stones, 1 piece.
 */
const SLIME_FIELD_DROPS: DropTable = {
  tier: 1,
  coins: { kill: 0.035, elite: 14, chest: 9, boss: 120 },
  killMats: {
    byMonster: {
      slimeGreen: { jellyGreen: 0.012, enhanceStone: 0.0007 },
      slimePoison: { jellyPurple: 0.02, enhanceStone: 0.0007 },
    },
    other: { enhanceStone: 0.0007 },
  },
  eliteMats: { enhanceStone: 0.4 },
  chestMats: { enhanceStone: 0.15 },
  bossMats: { enhanceStone: [2, 2], crownShard: [1, 2] },
  gear: { kill: 0.0004, elite: 0.5, chest: 0.25, bossRolls: 2 },
  rarity: {
    kill: { common: 60, good: 33, rare: 7 },
    elite: { common: 20, good: 45, rare: 29, epic: 6 },
    chest: { common: 30, good: 42, rare: 23, epic: 5 },
    boss: { good: 30, rare: 50, epic: 20 },
  },
  items: STARTER_ITEMS,
  // The King Slime's own gear, one per class that can wear it. Cleared stages only.
  exclusive: { items: [{ base: 'swordSlime', weight: 1 }, { base: 'staffSlime', weight: 1 }], chance: 0.2, rarity: { rare: 80, epic: 20 } },
  boss: true,
  typical: { killsBy: { slimeGreen: 2000, slimePoison: 1000 }, elites: 3, chests: 3 },
};

/**
 * Zone 1 stage drafts: the world-map session (docs/03-stages-monsters.md "ร่างโซน 1") should key its stages
 * with these ids, or move these tables to its ids. Not playable until those stages exist.
 */
/** Wagon road (escort stage): the Caravan Guard set drops here, and the traveller's cloak is the stage's own rare. */
const MEADOW_CARAVAN_DROPS: DropTable = {
  ...SLIME_FIELD_DROPS,
  coins: { kill: 0.04, elite: 14, chest: 9, boss: 90 },
  // A cleared escort stage has no boss: the clear bonus is one sure stone, a wagon part or two, and one sure gear roll.
  bossMats: { enhanceStone: [1, 1], wagonPart: [1, 2] },
  gear: { kill: 0.0004, elite: 0.5, chest: 0.25, bossRolls: 1 },
  rarity: { ...SLIME_FIELD_DROPS.rarity, boss: { common: 20, good: 50, rare: 25, epic: 5 } },
  items: [...STARTER_ITEMS, { base: 'helmCaravan', weight: 9 }, { base: 'armorCaravan', weight: 9 }, { base: 'bootsCaravan', weight: 9 }],
  exclusive: { items: [{ base: 'cloakWagon', weight: 1 }], chance: 0.25, rarity: { rare: 85, epic: 15 } },
  boss: false,
  typical: { killsBy: { slimeGreen: 1000, slimePoison: 500 }, elites: 2, chests: 2 },
};

/**
 * Bandit stages (the raid at the camp site and the bandit camp): the Meadow Bandit set drops here. The chief's hat and
 * club moved to the Bandit Chief's own stage (MEADOW_CHIEF_DROPS), since a zone stage with that boss now exists.
 */
const MEADOW_BANDIT_DROPS: DropTable = {
  ...SLIME_FIELD_DROPS,
  coins: { kill: 0.045, elite: 16, chest: 10, boss: 100 },
  // A cleared escort/raid stage has no boss: the clear bonus is one sure stone and one sure gear roll.
  bossMats: { enhanceStone: [1, 1] },
  gear: { kill: 0.0004, elite: 0.5, chest: 0.25, bossRolls: 1 },
  rarity: { ...SLIME_FIELD_DROPS.rarity, boss: { common: 20, good: 50, rare: 25, epic: 5 } },
  killMats: { ...SLIME_FIELD_DROPS.killMats, byMonster: { ...SLIME_FIELD_DROPS.killMats.byMonster, bandit: { banditBadge: 0.03, enhanceStone: 0.0007 }, banditArcher: { banditBadge: 0.03, enhanceStone: 0.0007 } } },
  items: [...STARTER_ITEMS, { base: 'daggerBandit', weight: 9 }, { base: 'headbandBandit', weight: 9 }, { base: 'ringBandit', weight: 9 }],
  exclusive: undefined,
  boss: false,
  typical: { killsBy: { slimeGreen: 800, slimePoison: 400 }, elites: 3, chests: 2 },
};

// ---------------------------------------------------------------- zone stages (src/data/zones.ts)
// The ten stages of a zone share a handful of tables, picked per stage in zones.ts (`ZoneStage.def.drops`). The
// `typical` numbers of these tables are placeholders: the stage info works the real ones out from each stage's own
// spawn curve (typicalOf in zones.ts), so a short stage shows lower rates than a long one.

/** Plain meadow stages with no set of their own (slime meadow, flower field, windmill farm, forest edge): starter gear, a small clear bonus. */
const MEADOW_FIELD_DROPS: DropTable = {
  ...SLIME_FIELD_DROPS,
  coins: { kill: 0.04, elite: 14, chest: 9, boss: 80 },
  bossMats: { enhanceStone: [1, 1] },
  gear: { kill: 0.0004, elite: 0.5, chest: 0.25, bossRolls: 1 },
  rarity: { ...SLIME_FIELD_DROPS.rarity, boss: { common: 20, good: 50, rare: 25, epic: 5 } },
  exclusive: undefined,
  boss: false,
  typical: { killsBy: { slimeGreen: 800, slimePoison: 400 }, elites: 2, chests: 2 },
};

/** The north wagon road: the Caravan Guard set again, without the cloak (that is the first wagon road's own rare). */
const MEADOW_CARAVAN_NORTH_DROPS: DropTable = {
  ...MEADOW_CARAVAN_DROPS,
  coins: { kill: 0.045, elite: 15, chest: 10, boss: 110 },
  exclusive: undefined,
};

/** The Bandit Chief (a boss stage, so it has the reward chest): the bandit set and his own hat and club as the stage's rares. */
const MEADOW_CHIEF_DROPS: DropTable = {
  ...MEADOW_BANDIT_DROPS,
  coins: { kill: 0.045, elite: 16, chest: 10, boss: 180 },
  bossMats: { enhanceStone: [2, 3], crownShard: [1, 2] },
  gear: { kill: 0.0004, elite: 0.5, chest: 0.25, bossRolls: 3 },
  rarity: { ...SLIME_FIELD_DROPS.rarity },
  exclusive: { items: [{ base: 'hatChief', weight: 1 }, { base: 'clubChief', weight: 1 }], chance: 0.3, rarity: { rare: 75, epic: 25 } },
  boss: true,
  typical: { killsBy: { slimeGreen: 500, bandit: 400 }, elites: 2, chests: 2 },
};

/**
 * Mushroom Forest (tier 2, the map for level 10+): the same gear shapes, but tier-2 stats, so even a
 * Common piece beats the best Slime Field Epic. Better rarity weights and more coins. It reuses the
 * Slime Field materials until the forest gets its own icons; monsters of the forest fall under `other`.
 * When map 2's own monsters exist, list them in `killMats.byMonster`.
 */
const MUSHROOM_FOREST_DROPS: DropTable = {
  tier: 2,
  coins: { kill: 0.05, elite: 22, chest: 14, boss: 220 },
  killMats: {
    // Each forest monster drops its own material (N11/N16 icons) on top of the jellies, which enhancing still needs.
    byMonster: {
      mushroom: { mushroomCap: 0.015, jellyGreen: 0.006, jellyPurple: 0.01, enhanceStone: 0.0012 },
      bat: { batWing: 0.018, jellyGreen: 0.006, jellyPurple: 0.01, enhanceStone: 0.0012 },
      wolf: { wolfPelt: 0.025, jellyGreen: 0.006, jellyPurple: 0.01, enhanceStone: 0.0012 },
    },
    other: { jellyGreen: 0.006, jellyPurple: 0.01, enhanceStone: 0.0012 },
  },
  eliteMats: { enhanceStone: 0.55, jellyPurple: 0.5 },
  chestMats: { enhanceStone: 0.22 },
  // The Mushroom Queen's spore crystal; the crown shard stays because +8 and above still need it.
  bossMats: { enhanceStone: [3, 4], queenSpore: [1, 2], crownShard: [1, 2] },
  gear: { kill: 0.0005, elite: 0.6, chest: 0.3, bossRolls: 3 },
  rarity: {
    kill: { common: 48, good: 38, rare: 12, epic: 2 },
    elite: { common: 12, good: 40, rare: 36, epic: 12 },
    chest: { common: 20, good: 42, rare: 30, epic: 8 },
    boss: { good: 20, rare: 50, epic: 30 },
  },
  items: STARTER_ITEMS,
  boss: true,
  typical: { killsBy: { other: 4000 }, elites: 4, chests: 3 },
};

/** The Wolf Alpha's den (mushroom zone stage 5): the forest's boss table, with pelts instead of the queen's spores, and his own ring. */
const MUSHROOM_ALPHA_DROPS: DropTable = {
  ...MUSHROOM_FOREST_DROPS,
  bossMats: { enhanceStone: [3, 4], wolfPelt: [3, 5], crownShard: [1, 1] },
  exclusive: { items: [{ base: 'ringWolf', weight: 1 }], chance: 0.25, rarity: { rare: 80, epic: 20 } },
};

/** Mushroom zone stages without a boss: the forest's tier-2 gear with only a small clear bonus (the two boss stages use MUSHROOM_FOREST_DROPS, with the chest). */
const MUSHROOM_FIELD_DROPS: DropTable = {
  ...MUSHROOM_FOREST_DROPS,
  coins: { kill: 0.05, elite: 22, chest: 14, boss: 140 },
  bossMats: { enhanceStone: [1, 2] },
  gear: { kill: 0.0005, elite: 0.6, chest: 0.3, bossRolls: 1 },
  rarity: { ...MUSHROOM_FOREST_DROPS.rarity, boss: { common: 10, good: 45, rare: 35, epic: 10 } },
  boss: false,
  typical: { killsBy: { other: 1500 }, elites: 2, chests: 2 },
};

/** Tables by id: a map's id (StageDef.id) or the id a zone stage points to (StageDef.drops). */
export const DROP_TABLES: Record<string, DropTable> = {
  slimeField: SLIME_FIELD_DROPS,
  mushroomForest: MUSHROOM_FOREST_DROPS,
  meadowCaravan: MEADOW_CARAVAN_DROPS,
  meadowBandit: MEADOW_BANDIT_DROPS,
  meadowField: MEADOW_FIELD_DROPS,
  meadowCaravanNorth: MEADOW_CARAVAN_NORTH_DROPS,
  meadowChief: MEADOW_CHIEF_DROPS,
  mushroomField: MUSHROOM_FIELD_DROPS,
  mushroomAlpha: MUSHROOM_ALPHA_DROPS,
};

export function dropTableFor(stageId: string): DropTable {
  return DROP_TABLES[stageId] ?? SLIME_FIELD_DROPS;
}
