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
    byMonster: {},
    other: { jellyGreen: 0.006, jellyPurple: 0.01, enhanceStone: 0.0012 },
  },
  eliteMats: { enhanceStone: 0.55, jellyPurple: 0.5 },
  chestMats: { enhanceStone: 0.22 },
  bossMats: { enhanceStone: [3, 4], crownShard: [1, 2] },
  gear: { kill: 0.0005, elite: 0.6, chest: 0.3, bossRolls: 3 },
  rarity: {
    kill: { common: 48, good: 38, rare: 12, epic: 2 },
    elite: { common: 12, good: 40, rare: 36, epic: 12 },
    chest: { common: 20, good: 42, rare: 30, epic: 8 },
    boss: { good: 20, rare: 50, epic: 30 },
  },
  items: STARTER_ITEMS,
};

/** Tables by stage id (StageDef.id). */
export const DROP_TABLES: Record<string, DropTable> = {
  slimeField: SLIME_FIELD_DROPS,
  mushroomForest: MUSHROOM_FOREST_DROPS,
};

export function dropTableFor(stageId: string): DropTable {
  return DROP_TABLES[stageId] ?? SLIME_FIELD_DROPS;
}
