import { GEAR, type GearBaseId, type MaterialId, type RarityId } from './gear';
import { SETS, type SetId, type SetZone } from './sets';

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
 *
 * Owner 2026-12-05 (round 4, themed sets, src/data/sets.ts): the POOL is the zone's PLAIN sets and the RARES are its
 * SPECIAL sets, so every piece of a set drops in its own way: a plain set comes together in a few wins, a special set
 * is spread over the zone's stages (each table lists a different slice of it) and takes real farming.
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

// ---------------------------------------------------------------- the pool: the zone's plain sets

type Role = 'W' | 'O' | 'H' | 'B' | 'F' | 'G' | 'L' | 'R';

/** What a piece is in a set: weapon, off-hand, head, body, feet, great (two-handed) weapon, legs or ring. */
function roleOf(base: GearBaseId): Role {
  const def = GEAR[base];
  switch (def.slot) {
    case 'rightHand': return def.twoHanded ? 'G' : 'W';
    case 'leftHand': return 'O';
    case 'head': return 'H';
    case 'body': return 'B';
    case 'feet': return 'F';
    case 'legs': return 'L';
    default: return 'R';
  }
}

/** How often each kind of piece comes out of a pool roll (a bigger number = more often). Great weapons are a little rarer. */
const ROLE_WEIGHT: Record<Role, number> = { W: 3, O: 4, H: 3, B: 3, F: 3, G: 2, L: 3, R: 3 };

/** Every piece of the zone's plain sets (the starter and everyday gear) with its weight; `boost` sets drop twice as often (the stage's own theme). */
function pool(zone: SetZone, boost: readonly SetId[] = []): DropTable['items'] {
  const items: { base: GearBaseId; weight: number }[] = [];
  for (const set of Object.values(SETS)) {
    if (set.zone !== zone || set.grade !== 'plain') continue;
    for (const base of set.pieces) items.push({ base, weight: ROLE_WEIGHT[roleOf(base)] * (boost.includes(set.id) ? 2 : 1) });
  }
  return items;
}

// ---------------------------------------------------------------- the rare lists: the zone's special sets

/** Percent in, chance out: `rare('ringEmerald', 0.6)` is a 0.6% chance. */
const rare = (base: GearBaseId, percent: number): RareDrop => ({ base, chance: percent / 100, rarity: 'rare' });
const epic = (base: GearBaseId, percent: number): RareDrop => ({ base, chance: percent / 100, rarity: 'epic' });
const legend = (base: GearBaseId, percent: number): RareDrop => ({ base, chance: percent / 100, rarity: 'legendary' });
/** The stage's own piece (nowhere else). */
const own = (drop: RareDrop): RareDrop => ({ ...drop, exclusive: true });

/**
 * One slice of every class's special set of a zone: `[role, percent]` gives each class its own piece in that slot
 * (a character only ever rolls the pieces its class can wear). Bodies are Epic, the great weapon is Legendary in the
 * meadow and Epic in the mushroom forest (a higher tier), everything else is Rare.
 */
function classSpecial(zone: SetZone, picks: readonly (readonly [role: Role, percent: number])[]): RareDrop[] {
  const out: RareDrop[] = [];
  for (const set of Object.values(SETS)) {
    if (set.zone !== zone || set.grade !== 'special' || !set.classes) continue;
    for (const [role, percent] of picks) {
      const base = set.pieces.find((piece) => roleOf(piece) === role);
      if (!base) throw new Error(`special set ${set.id} has no ${role} piece`);
      out.push(role === 'G' && zone === 'meadow' ? legend(base, percent) : role === 'B' || role === 'G' ? epic(base, percent) : rare(base, percent));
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
 * then, 1 piece. Its rares: the King Slime's own sword and staff, his crown (legendary) and one slice of every class's special set.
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
  items: pool('meadow'),
  rares: [
    own(rare('swordSlime', 1)),
    own(rare('staffSlime', 1)),
    own(legend('crownSlime', 0.08)),
    // Special sets: the weapon, the body and the legendary great weapon of every class; the gilded greaves.
    ...classSpecial('meadow', [['W', 0.5], ['B', 0.2], ['G', 0.06]]),
    rare('greavesPlate', 0.4),
  ],
  boss: true,
  typical: { killsBy: { slimeGreen: 2000, slimePoison: 1000 }, elites: 3, chests: 3 },
};

/**
 * Zone 1 stage drafts: the world-map session (docs/03-stages-monsters.md "ร่างโซน 1") should key its stages
 * with these ids, or move these tables to its ids. Not playable until those stages exist.
 */
/** Wagon road (escort stage): the guard sets (Recruit Iron, Road Guard) drop twice as often here, the traveller's cloak is the stage's own rare, and the special sets' off-hands come out. */
const MEADOW_CARAVAN_DROPS: DropTable = {
  ...SLIME_FIELD_DROPS,
  coins: { kill: 0.04, elite: 14, chest: 9, boss: 90 },
  // A cleared escort stage has no boss: the clear bonus is a 25% stone, a wagon part or two, and one sure pool roll.
  bossMats: { enhanceStone: [1, 1, 0.25], wagonPart: [1, 2] },
  gear: { kill: 0.0003, elite: 0.4, chest: 0.2, bossRolls: 1 },
  items: pool('meadow', ['ironRecruit', 'roadGuard']),
  rares: [
    own(rare('cloakWagon', 1)),
    ...classSpecial('meadow', [['O', 0.8]]),
    rare('pantsTraveler', 0.5),
  ],
  boss: false,
  typical: { killsBy: { slimeGreen: 1000, slimePoison: 500 }, elites: 2, chests: 2 },
};

/**
 * Bandit stages (the raid at the camp site and the bandit camp): the bandit sets (Meadow Bandit, Bandit's Take) drop twice as often here
 * (Common/Good). The chief's hat and club are the Bandit Chief's own stage rares (MEADOW_CHIEF_DROPS).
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
  items: pool('meadow', ['meadowBandit', 'banditTake']),
  rares: [
    ...classSpecial('meadow', [['W', 0.6], ['H', 0.5]]),
    rare('ringEmerald', 0.4),
    epic('ringSun', 0.12),
  ],
  boss: false,
  typical: { killsBy: { slimeGreen: 800, slimePoison: 400 }, elites: 3, chests: 2 },
};

// ---------------------------------------------------------------- zone stages (src/data/zones.ts)
// The ten stages of a zone share a handful of tables, picked per stage in zones.ts (`ZoneStage.def.drops`). The
// `typical` numbers of these tables are placeholders: the stage info works the real ones out from each stage's own
// spawn curve (typicalOf in zones.ts), so a short stage shows lower rates than a long one.

/** Plain meadow stages (slime meadow, flower field, windmill farm, forest edge): the plain sets of every class, a small clear bonus; the heads and boots of the special sets. */
const MEADOW_FIELD_DROPS: DropTable = {
  ...SLIME_FIELD_DROPS,
  coins: { kill: 0.04, elite: 14, chest: 9, boss: 80 },
  bossMats: { enhanceStone: [1, 1, 0.25] },
  gear: { kill: 0.0003, elite: 0.4, chest: 0.2, bossRolls: 1 },
  rares: [
    ...classSpecial('meadow', [['H', 0.6], ['F', 0.5]]),
    rare('ringEmerald', 0.6),
  ],
  boss: false,
  typical: { killsBy: { slimeGreen: 800, slimePoison: 400 }, elites: 2, chests: 2 },
};

/** The north wagon road: the same guard sets again, without the cloak (that is the first wagon road's own rare). */
const MEADOW_CARAVAN_NORTH_DROPS: DropTable = {
  ...MEADOW_CARAVAN_DROPS,
  coins: { kill: 0.045, elite: 15, chest: 10, boss: 110 },
  rares: [
    ...classSpecial('meadow', [['O', 0.6], ['F', 0.5]]),
    rare('greavesPlate', 0.4),
  ],
};

/** The Bandit Chief (a boss stage, so it has the reward chest): the bandit sets in the pool, his own hat, club and coat as the stage's rares, and the special sets' bodies. */
const MEADOW_CHIEF_DROPS: DropTable = {
  ...MEADOW_BANDIT_DROPS,
  coins: { kill: 0.045, elite: 16, chest: 10, boss: 180 },
  bossMats: { enhanceStone: [1, 2, 0.7], crownShard: [1, 2] },
  gear: { kill: 0.0003, elite: 0.4, chest: 0.2, bossRolls: 2 },
  rares: [
    own(rare('hatChief', 1)),
    own(rare('clubChief', 1)),
    own(legend('coatChief', 0.08)),
    ...classSpecial('meadow', [['B', 0.25], ['G', 0.05]]),
    epic('ringSun', 0.15),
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
  items: pool('mushroom'),
  rares: [
    own(legend('veilQueen', 0.08)),
    own(epic('ringSpore', 0.3)),
    ...classSpecial('mushroom', [['O', 0.5], ['H', 0.4], ['B', 0.2], ['G', 0.15]]),
    epic('ringMoon', 0.15),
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
    ...classSpecial('mushroom', [['W', 0.5], ['B', 0.2], ['F', 0.5], ['G', 0.2]]),
    rare('pantsBlessed', 0.5),
    rare('pantsWolf', 0.5),
  ],
};

/** Mushroom zone stages without a boss: the forest's tier-2 plain sets with only a small clear bonus (the two boss stages use their own tables, with the chest). */
const MUSHROOM_FIELD_DROPS: DropTable = {
  ...MUSHROOM_FOREST_DROPS,
  coins: { kill: 0.05, elite: 22, chest: 14, boss: 140 },
  bossMats: { enhanceStone: [1, 1, 0.3] },
  gear: { kill: 0.0004, elite: 0.45, chest: 0.22, bossRolls: 1 },
  rares: [
    ...classSpecial('mushroom', [['W', 0.6], ['O', 0.6], ['H', 0.5], ['F', 0.4]]),
    rare('pantsSilk', 0.5),
    epic('ringMoon', 0.15),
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
