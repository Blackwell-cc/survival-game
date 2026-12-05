import type { GearBaseId, MaterialId, RarityId } from './gear';

/**
 * What a finished run pays out, per map (docs/06-items-economy.md "ความหายาก", "ตีบวก", "ตารางดรอป"). The game rolls it
 * once at the end of the run from a summary (kills per monster, elites, chests, boss), so the fight code
 * is never touched. Adding a map = adding one table here, keyed by the stage id; a map without a table
 * pays like the Slime Field. Every number is a draft.
 *
 * Owner 2026-12-05 (playtest: drops far too generous): two kinds of gear.
 *  - The POOL (`items`, `gear`, `rarity`): Common and Good pieces, a few every run. Easy to get.
 *  - The RARES (`rares`): Rare, Epic and Legendary pieces, each with its own small chance per cleared stage
 *    (Rare 0.5-1%, Epic 0.1-0.3%, Legendary 0.05-0.1%). Several different ones in every stage to hope for.
 */

/** Chance (0..1) per event, per material. */
export type MatChance = Partial<Record<MaterialId, number>>;

/** Boss/clear bonus of a material: [min, max], and an optional third number, the chance (0..1) of getting it at all (default: always). */
export type ClearMat = readonly [min: number, max: number] | readonly [min: number, max: number, chance: number];

/** One rare piece of a stage: its own chance to drop when the stage is cleared. */
export interface RareDrop {
  base: GearBaseId;
  /** Chance (0..1) per cleared run. Rolled only for a class that can wear the piece, so every class sees its own list. */
  chance: number;
  /** The rarity it drops in (rare, epic or legendary). */
  rarity: RarityId;
  /** The stage's own piece: drops in this stage and nowhere else. */
  exclusive?: true;
}

export interface DropTable {
  /** Tier of the gear this map drops (TIERS in src/data/gear.ts). */
  tier: number;
  /** Coins per kill, per elite killed, per chest opened, and for beating the boss. */
  coins: { kill: number; elite: number; chest: number; boss: number };
  /** Material chance per kill, by monster id; `other` covers monsters that are not listed. */
  killMats: { byMonster: Record<string, MatChance>; other: MatChance };
  eliteMats: MatChance;
  chestMats: MatChance;
  /** What clearing the stage pays on top: [min, max] of each material, optionally with a chance (enhance stones are never sure). */
  bossMats: Partial<Record<MaterialId, ClearMat>>;
  /** Chance of a pool roll per kill, per elite, per chest. A cleared stage gives `bossRolls` sure rolls. */
  gear: { kill: number; elite: number; chest: number; bossRolls: number };
  /** Rarity weights of a pool roll, by where it came from (Common and Good only: rares come from `rares`). */
  rarity: Record<'kill' | 'elite' | 'chest' | 'boss', Partial<Record<RarityId, number>>>;
  /** Which gear the pool can drop and how often (weights). Only pieces the character's class can wear are picked. */
  items: readonly { base: GearBaseId; weight: number }[];
  /** Rare, Epic and Legendary pieces with a chance each, rolled once when the stage is cleared. 3-5 per class. */
  rares: readonly RareDrop[];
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
  // The classes that are not playable yet already have their starters, so the pools work the day they arrive.
  { base: 'bowShort', weight: 3 },
  { base: 'quiverLeather', weight: 4 },
  { base: 'hoodLeather', weight: 2 },
  { base: 'daggerIron', weight: 3 },
  { base: 'knifeParry', weight: 4 },
  { base: 'maceWood', weight: 3 },
  { base: 'bucklerSun', weight: 4 },
  { base: 'robeLinen', weight: 3 },
];

// ---------------------------------------------------------------- the rare lists

/** Percent in, chance out: `rare('ringEmerald', 0.6)` is a 0.6% chance. */
const rare = (base: GearBaseId, percent: number): RareDrop => ({ base, chance: percent / 100, rarity: 'rare' });
const epic = (base: GearBaseId, percent: number): RareDrop => ({ base, chance: percent / 100, rarity: 'epic' });
const legend = (base: GearBaseId, percent: number): RareDrop => ({ base, chance: percent / 100, rarity: 'legendary' });
/** The stage's own piece (nowhere else). */
const own = (drop: RareDrop): RareDrop => ({ ...drop, exclusive: true });

/**
 * The class pieces in steps, every class the same shape: 0 weapon, 1 off-hand, 2 head, 3 legs or feet (all Rare),
 * 4 body and 5 two-handed weapon (Epic), 6 the legendary weapon. `classRares` picks steps by [step, percent] and
 * gives every class its own piece at that step; a character only ever rolls the pieces its class can wear.
 */
const CLASS_LADDER: readonly (readonly GearBaseId[])[] = [
  ['swordKnight', 'shieldTower', 'helmHorned', 'greavesPlate', 'armorPlate', 'axeBattle', 'greatswordSun'],
  ['wandCrystal', 'tomeArcane', 'hatWizard', 'pantsSilk', 'robeArcane', 'staffArcane', 'staffStar'],
  ['bowLong', 'quiverHunter', 'hatFeather', 'pantsRanger', 'vestRanger', 'bowHunter', 'bowFeather'],
  ['daggerSteel', 'knifeThrowing', 'hoodShadow', 'bootsSoft', 'vestShadow', 'daggerTwin', 'daggerShadow'],
  ['maceIron', 'shieldHoly', 'hoodSun', 'pantsBlessed', 'robeHoly', 'hammerHoly', 'hammerSun'],
];

function classRares(picks: readonly (readonly [step: number, percent: number])[]): RareDrop[] {
  const out: RareDrop[] = [];
  for (const ladder of CLASS_LADDER) {
    for (const [step, percent] of picks) {
      const base = ladder[step];
      out.push(step >= 6 ? legend(base, percent) : step >= 4 ? epic(base, percent) : rare(base, percent));
    }
  }
  return out;
}

// ---------------------------------------------------------------- the pool and the stones

/** What a pool roll turns into: Common mostly, Good now and then (a given Good piece is a few percent a run). */
const POOL_RARITY: DropTable['rarity'] = {
  kill: { common: 90, good: 10 },
  elite: { common: 75, good: 25 },
  chest: { common: 70, good: 30 },
  boss: { common: 55, good: 45 },
};
const POOL_RARITY_T2: DropTable['rarity'] = {
  kill: { common: 87, good: 13 },
  elite: { common: 70, good: 30 },
  chest: { common: 65, good: 35 },
  boss: { common: 50, good: 50 },
};

/** Enhance stones are never sure (owner 2026-12-05): a tiny chance per kill, a small one per elite and chest, a 25-30% bonus for clearing, a better one on bosses. */
const STONE_T1 = 0.0001;
const STONE_T2 = 0.00015;

/**
 * Slime Field (tier 1). Assumes about 3,000 kills in a win and 1,000 in a defeat at the 5-minute mark
 * (the spawn curve in src/data/stages.ts), which pays roughly: win 330 coins, 35 green and 25 purple
 * jellies, 1-2 stones, 1-2 crown shards, 4-5 common/good pieces; defeat 60 coins, 10 jellies, a stone now and
 * then, 1 piece. Its rares: the King Slime's own sword and staff, his crown (legendary) and a few for every class.
 */
const SLIME_FIELD_DROPS: DropTable = {
  tier: 1,
  coins: { kill: 0.035, elite: 14, chest: 9, boss: 120 },
  killMats: {
    byMonster: {
      slimeGreen: { jellyGreen: 0.012, enhanceStone: STONE_T1 },
      slimePoison: { jellyPurple: 0.02, enhanceStone: STONE_T1 },
    },
    other: { enhanceStone: STONE_T1 },
  },
  eliteMats: { enhanceStone: 0.05 },
  chestMats: { enhanceStone: 0.03 },
  bossMats: { enhanceStone: [1, 2, 0.7], crownShard: [1, 2] },
  gear: { kill: 0.0002, elite: 0.35, chest: 0.18, bossRolls: 2 },
  rarity: POOL_RARITY,
  items: STARTER_ITEMS,
  rares: [
    own(rare('swordSlime', 1)),
    own(rare('staffSlime', 1)),
    own(legend('crownSlime', 0.08)),
    ...classRares([[4, 0.25], [6, 0.06]]),
    rare('ringEmerald', 0.6),
  ],
  boss: true,
  typical: { killsBy: { slimeGreen: 2000, slimePoison: 1000 }, elites: 3, chests: 3 },
};

/**
 * Zone 1 stage drafts: the world-map session (docs/03-stages-monsters.md "ร่างโซน 1") should key its stages
 * with these ids, or move these tables to its ids. Not playable until those stages exist.
 */
/** Wagon road (escort stage): the Caravan Guard set drops here (Common/Good), and the traveller's cloak is the stage's own rare. */
const MEADOW_CARAVAN_DROPS: DropTable = {
  ...SLIME_FIELD_DROPS,
  coins: { kill: 0.04, elite: 14, chest: 9, boss: 90 },
  // A cleared escort stage has no boss: the clear bonus is a 25% stone, a wagon part or two, and one sure pool roll.
  bossMats: { enhanceStone: [1, 1, 0.25], wagonPart: [1, 2] },
  gear: { kill: 0.0003, elite: 0.4, chest: 0.2, bossRolls: 1 },
  items: [...STARTER_ITEMS, { base: 'helmCaravan', weight: 6 }, { base: 'armorCaravan', weight: 6 }, { base: 'bootsCaravan', weight: 6 }],
  rares: [
    own(rare('cloakWagon', 1)),
    ...classRares([[1, 0.6], [4, 0.2]]),
    rare('pantsTraveler', 0.5),
    rare('ringGuardian', 0.5),
  ],
  boss: false,
  typical: { killsBy: { slimeGreen: 1000, slimePoison: 500 }, elites: 2, chests: 2 },
};

/**
 * Bandit stages (the raid at the camp site and the bandit camp): the Meadow Bandit set drops here (Common/Good). The chief's hat and
 * club are the Bandit Chief's own stage rares (MEADOW_CHIEF_DROPS), since a zone stage with that boss now exists.
 */
const MEADOW_BANDIT_DROPS: DropTable = {
  ...SLIME_FIELD_DROPS,
  coins: { kill: 0.045, elite: 16, chest: 10, boss: 100 },
  // A cleared raid stage has no boss: the clear bonus is a 25% stone and one sure pool roll.
  bossMats: { enhanceStone: [1, 1, 0.25] },
  gear: { kill: 0.0003, elite: 0.4, chest: 0.2, bossRolls: 1 },
  killMats: {
    ...SLIME_FIELD_DROPS.killMats,
    byMonster: {
      ...SLIME_FIELD_DROPS.killMats.byMonster,
      bandit: { banditBadge: 0.03, enhanceStone: STONE_T1 },
      banditArcher: { banditBadge: 0.03, enhanceStone: STONE_T1 },
    },
  },
  items: [...STARTER_ITEMS, { base: 'daggerBandit', weight: 6 }, { base: 'headbandBandit', weight: 6 }, { base: 'ringBandit', weight: 6 }],
  rares: [
    ...classRares([[2, 0.6], [5, 0.15]]),
    rare('ringGuardian', 0.5),
    rare('cloakForest', 0.5),
    epic('circletSilver', 0.15),
  ],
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
  bossMats: { enhanceStone: [1, 1, 0.25] },
  gear: { kill: 0.0003, elite: 0.4, chest: 0.2, bossRolls: 1 },
  rares: [
    ...classRares([[0, 0.8], [3, 0.6]]),
    rare('ringEmerald', 0.6),
    rare('bootsSwift', 0.5),
    epic('ringMoon', 0.15),
  ],
  boss: false,
  typical: { killsBy: { slimeGreen: 800, slimePoison: 400 }, elites: 2, chests: 2 },
};

/** The north wagon road: the Caravan Guard set again, without the cloak (that is the first wagon road's own rare). */
const MEADOW_CARAVAN_NORTH_DROPS: DropTable = {
  ...MEADOW_CARAVAN_DROPS,
  coins: { kill: 0.045, elite: 15, chest: 10, boss: 110 },
  rares: [
    ...classRares([[0, 0.7], [3, 0.5]]),
    rare('pantsTraveler', 0.5),
    epic('bootsWind', 0.15),
  ],
};

/** The Bandit Chief (a boss stage, so it has the reward chest): the bandit set in the pool, his own hat, club and coat as the stage's rares. */
const MEADOW_CHIEF_DROPS: DropTable = {
  ...MEADOW_BANDIT_DROPS,
  coins: { kill: 0.045, elite: 16, chest: 10, boss: 180 },
  bossMats: { enhanceStone: [1, 2, 0.7], crownShard: [1, 2] },
  gear: { kill: 0.0003, elite: 0.4, chest: 0.2, bossRolls: 2 },
  rares: [
    own(rare('hatChief', 1)),
    own(rare('clubChief', 1)),
    own(legend('coatChief', 0.08)),
    ...classRares([[1, 0.6], [5, 0.25]]),
  ],
  boss: true,
  typical: { killsBy: { slimeGreen: 500, bandit: 400 }, elites: 2, chests: 2 },
};

/**
 * Mushroom Forest (tier 2, the map for level 10+): the same gear shapes, but tier-2 stats, so even a
 * Common piece beats the best Slime Field Epic. A bit better Good chances and more coins. It reuses the
 * Slime Field materials until the forest gets its own icons; monsters of the forest fall under `other`.
 * When map 2's own monsters exist, list them in `killMats.byMonster`. The Mushroom Queen's own rares: her veil
 * (legendary) and a spore ring (epic).
 */
const MUSHROOM_FOREST_DROPS: DropTable = {
  tier: 2,
  coins: { kill: 0.05, elite: 22, chest: 14, boss: 220 },
  killMats: {
    // Each forest monster drops its own material (N11/N16 icons) on top of the jellies, which enhancing still needs.
    byMonster: {
      mushroom: { mushroomCap: 0.015, jellyGreen: 0.006, jellyPurple: 0.01, enhanceStone: STONE_T2 },
      bat: { batWing: 0.018, jellyGreen: 0.006, jellyPurple: 0.01, enhanceStone: STONE_T2 },
      wolf: { wolfPelt: 0.025, jellyGreen: 0.006, jellyPurple: 0.01, enhanceStone: STONE_T2 },
    },
    other: { jellyGreen: 0.006, jellyPurple: 0.01, enhanceStone: STONE_T2 },
  },
  eliteMats: { enhanceStone: 0.07, jellyPurple: 0.5 },
  chestMats: { enhanceStone: 0.05 },
  // The Mushroom Queen's spore crystal; the crown shard stays because +8 and above still need it.
  bossMats: { enhanceStone: [1, 2, 0.8], queenSpore: [1, 2], crownShard: [1, 2] },
  gear: { kill: 0.0004, elite: 0.45, chest: 0.22, bossRolls: 2 },
  rarity: POOL_RARITY_T2,
  items: STARTER_ITEMS,
  rares: [
    own(legend('veilQueen', 0.08)),
    own(epic('ringSpore', 0.3)),
    ...classRares([[1, 0.6], [4, 0.25], [6, 0.05]]),
  ],
  boss: true,
  typical: { killsBy: { other: 4000 }, elites: 4, chests: 3 },
};

/** The Wolf Alpha's den (mushroom zone stage 5): the forest's boss table, with pelts instead of the queen's spores, and his own ring and boots. */
const MUSHROOM_ALPHA_DROPS: DropTable = {
  ...MUSHROOM_FOREST_DROPS,
  bossMats: { enhanceStone: [1, 2, 0.8], wolfPelt: [3, 5], crownShard: [1, 1] },
  rares: [
    own(rare('ringWolf', 1)),
    own(legend('bootsAlpha', 0.08)),
    ...classRares([[3, 0.6], [5, 0.25]]),
    epic('cloakSpore', 0.2),
  ],
};

/** Mushroom zone stages without a boss: the forest's tier-2 gear with only a small clear bonus (the two boss stages use their own tables, with the chest). */
const MUSHROOM_FIELD_DROPS: DropTable = {
  ...MUSHROOM_FOREST_DROPS,
  coins: { kill: 0.05, elite: 22, chest: 14, boss: 140 },
  bossMats: { enhanceStone: [1, 1, 0.3] },
  gear: { kill: 0.0004, elite: 0.45, chest: 0.22, bossRolls: 1 },
  rares: [
    ...classRares([[0, 0.8], [2, 0.6]]),
    rare('capMushroom', 0.6),
    rare('greavesMoss', 0.5),
    epic('cloakSpore', 0.15),
  ],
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

/** The bases a table lists as its own (they drop in no other stage). */
export function exclusiveBases(table: DropTable): GearBaseId[] {
  return table.rares.filter((r) => r.exclusive).map((r) => r.base);
}

export function dropTableFor(stageId: string): DropTable {
  return DROP_TABLES[stageId] ?? SLIME_FIELD_DROPS;
}
