import type { ClassId } from './classes';
import type { SetId } from './sets';

/**
 * Gear, rarity, materials and enhancement (docs/06-items-economy.md). Every number here is a draft:
 * tune it here, not in code. Drop tables live in src/data/drops.ts; the rules in src/sim/gear.ts and
 * src/sim/bag.ts. Gear only ever comes from play (drops, enhancing, later the player market) and never
 * from real money or the gacha (AGENTS.md).
 */

// ---------------------------------------------------------------- slots and stats

export type SlotId = 'rightHand' | 'leftHand' | 'head' | 'body' | 'legs' | 'feet' | 'ring';
export const SLOT_IDS: readonly SlotId[] = ['rightHand', 'leftHand', 'head', 'body', 'legs', 'feet', 'ring'];

/** What gear can change. HP/ATK/DEF are flat; speed is px/s; crit, cdr and magnet are shares (0.03 = 3%). */
export type StatId = 'hp' | 'atk' | 'def' | 'speed' | 'crit' | 'cdr' | 'magnet';
export const STAT_IDS: readonly StatId[] = ['hp', 'atk', 'def', 'speed', 'crit', 'cdr', 'magnet'];
export type Stats = Partial<Record<StatId, number>>;
export type FullStats = Record<StatId, number>;

/** How a stat is shown: whole number, one decimal, a whole percent, or a percent with one decimal. */
export const STAT_FORMAT: Record<StatId, 'int' | 'dec' | 'pct' | 'pct1'> = {
  hp: 'int', atk: 'dec', def: 'int', speed: 'int', crit: 'pct1', cdr: 'pct1', magnet: 'pct',
};

export function slotNameKey(id: SlotId): string {
  return `slot.${id}`;
}
export function statNameKey(id: StatId): string {
  return `stat.${id}`;
}

// ---------------------------------------------------------------- rarity

export type RarityId = 'common' | 'good' | 'rare' | 'epic' | 'legendary';
export const RARITY_IDS: readonly RarityId[] = ['common', 'good', 'rare', 'epic', 'legendary'];

export interface RarityDef {
  id: RarityId;
  /** Name and frame color (white, green, blue, purple, gold: docs/06 "ความหายาก"). */
  color: string;
  /** Multiplies the item's main stats. */
  mainMul: number;
  /** Extra random stats rolled on top of the main ones. */
  subs: number;
  /** Multiplies the merchant's price. */
  sell: number;
  /** Legendary only: a special ability (not built yet: legendary gear drops very rarely from the boss stages and for now only has the best stats). */
  special?: true;
}

export const RARITIES: Record<RarityId, RarityDef> = {
  common: { id: 'common', color: '#f2efe6', mainMul: 1, subs: 0, sell: 1 },
  good: { id: 'good', color: '#62e06c', mainMul: 1.1, subs: 1, sell: 2 },
  rare: { id: 'rare', color: '#5ab4ff', mainMul: 1.25, subs: 2, sell: 5 },
  epic: { id: 'epic', color: '#c98aff', mainMul: 1.45, subs: 3, sell: 12 },
  legendary: { id: 'legendary', color: '#ffcf4a', mainMul: 1.7, subs: 3, sell: 40, special: true },
};

export function rarityNameKey(id: RarityId): string {
  return `rarity.${id}`;
}

// ---------------------------------------------------------------- tiers (one per map, docs/06: higher maps, better gear)

export interface TierDef {
  /** Multiplies main and sub stats, so a lower map's gear never beats a higher map's (map 1 best: epic 1.45; map 2 worst: 1.6). */
  mainMul: number;
  /** Multiplies the enhancement and merchant coin prices. */
  costMul: number;
  /** Character level needed to wear it: the same level as the map it drops in (WORLD_MAPS in src/data/hub.ts). */
  reqLevel: number;
}

/** Index 0 = tier 1 = Slime Field. */
export const TIERS: readonly TierDef[] = [
  { mainMul: 1, costMul: 1, reqLevel: 1 },
  { mainMul: 1.6, costMul: 2.5, reqLevel: 10 },
  { mainMul: 2.4, costMul: 6, reqLevel: 20 },
  { mainMul: 3.4, costMul: 12, reqLevel: 35 },
  { mainMul: 4.6, costMul: 24, reqLevel: 50 },
];

export function tierDef(tier: number): TierDef {
  return TIERS[Math.max(0, Math.min(TIERS.length - 1, Math.floor(tier) - 1))];
}

// ---------------------------------------------------------------- the items

export type GearBaseId =
  | 'swordIron' | 'shieldWood' | 'helmIron' | 'armorIron' | 'bootsIron' | 'greatswordIron' | 'swordKnight'
  | 'shieldTower' | 'helmCaravan' | 'armorCaravan' | 'bootsCaravan' | 'greatswordSun' | 'wandOak' | 'spellbook'
  | 'hatCloth' | 'robeCloth' | 'bootsApprentice' | 'staffOak' | 'wandCrystal' | 'tomeArcane' | 'hatWizard'
  | 'robeArcane' | 'bootsSage' | 'staffStar' | 'bowShort' | 'quiverLeather' | 'hoodLeather' | 'vestScout'
  | 'bootsScout' | 'bowHunter' | 'quiverHunter' | 'hatFeather' | 'vestRanger' | 'bootsRanger' | 'bowFeather'
  | 'daggerBandit' | 'knifeParry' | 'headbandBandit' | 'vestBandit' | 'bootsBandit' | 'daggerSteel' | 'knifeThrowing'
  | 'hoodHighway' | 'vestHighway' | 'bootsHighway' | 'daggerShadow' | 'maceWood' | 'bucklerSun' | 'hoodAcolyte'
  | 'robeLinen' | 'bootsAcolyte' | 'maceIron' | 'shieldHoly' | 'hoodSun' | 'robeHoly' | 'bootsPriest' | 'hammerSun'
  | 'headbandLeather' | 'tunicLeather' | 'bootsLeather' | 'pantsCloth' | 'ringRuby' | 'greavesIron' | 'ringGuardian'
  | 'pantsBandit' | 'ringBandit' | 'pantsTraveler' | 'ringEmerald' | 'greavesPlate' | 'ringSun' | 'swordSlime'
  | 'staffSlime' | 'crownSlime' | 'cloakWagon' | 'hatChief' | 'clubChief' | 'coatChief' | 'swordFang' | 'shieldHide'
  | 'helmHide' | 'armorHide' | 'bootsHide' | 'swordAlpha' | 'shieldAlpha' | 'helmHorned' | 'armorPlate'
  | 'bootsWarden' | 'axeBattle' | 'wandTwig' | 'spellbookMoss' | 'capMushroom' | 'robeMoss' | 'bootsMoss'
  | 'wandSpore' | 'tomeSpore' | 'hatSpore' | 'cloakSpore' | 'bootsWind' | 'staffArcane' | 'bowMoss' | 'quiverMoss'
  | 'hoodMoss' | 'cloakForest' | 'bootsTracker' | 'bowMoon' | 'quiverMoon' | 'hatMoon' | 'vestMoon' | 'bootsSwift'
  | 'bowLong' | 'daggerBat' | 'knifeBat' | 'hoodBat' | 'vestBat' | 'bootsBat' | 'daggerFang' | 'knifeShadow'
  | 'hoodShadow' | 'vestShadow' | 'bootsSoft' | 'daggerTwin' | 'maceMoss' | 'bucklerMoss' | 'hoodHealer'
  | 'robeHealer' | 'bootsHealer' | 'maceGlow' | 'shieldGlow' | 'circletSilver' | 'robeGlow' | 'bootsGlow'
  | 'hammerHoly' | 'greavesMoss' | 'ringSapphire' | 'pantsRanger' | 'ringBat' | 'pantsSilk' | 'ringMoon'
  | 'pantsBlessed' | 'ringSpore' | 'pantsWolf' | 'ringWolf' | 'veilQueen' | 'bootsAlpha';

/**
 * Classes gear can be limited to. Only warrior and mage are playable (ClassId); archer, assassin and cleric are
 * planned (docs/02-classes.md), and their gear is already in the catalog so the art can be made ahead of the
 * classes. When a class becomes playable, add it to ClassId and nothing here has to change.
 */
export type GearClassId = ClassId | 'archer' | 'assassin' | 'cleric';

/** Name key of a class gear is limited to (the playable ones use their class name, the planned ones a gear.class key). */
export function gearClassNameKey(id: GearClassId): string {
  return id === 'warrior' || id === 'mage' ? `class.${id}.name` : `gear.class.${id}`;
}

export interface GearBase {
  id: GearBaseId;
  slot: SlotId;
  /** Texture and file name of the pixel icon in public/assets (art tasks X8 and N11). */
  icon: string;
  /**
   * Icon shown until `icon`'s file exists (art that Codex still has to deliver): the nearest X8 icon. The game
   * checks for the file at start (src/render/optionalArt.ts), so adding the PNG is all it takes.
   */
  iconFallback?: string;
  /** The set this piece belongs to (src/data/sets.ts). */
  set?: SetId;
  /** Classes that can wear it; null = every class. */
  classes: readonly GearClassId[] | null;
  /** Fills the left hand too: the left-hand slot stays empty while it is worn. */
  twoHanded?: true;
  /** Main stats at tier 1, common, +0. */
  main: Stats;
  /** Merchant price at tier 1, common, +0. */
  sell: number;
}

/** Every piece of gear, grouped by zone and set (docs/06-items-economy.md "ชุดเซต และแคตตาล็อกของ"). Sets: src/data/sets.ts. */
export const GEAR: Record<GearBaseId, GearBase> = {
  // ================================================================ Dawn Meadow (tier 1)

  // Recruit Iron Set: plain, warrior
  swordIron: { id: 'swordIron', slot: 'rightHand', icon: 'icon_gear_sword_iron', set: 'ironRecruit', classes: ['warrior'], main: { atk: 3 }, sell: 8 },
  shieldWood: { id: 'shieldWood', slot: 'leftHand', icon: 'icon_gear_shield_wood', set: 'ironRecruit', classes: ['warrior'], main: { def: 8 }, sell: 8 },
  helmIron: { id: 'helmIron', slot: 'head', icon: 'icon_gear_helm_iron', set: 'ironRecruit', classes: ['warrior'], main: { hp: 16, def: 2 }, sell: 6 },
  armorIron: { id: 'armorIron', slot: 'body', icon: 'icon_gear_armor_iron', set: 'ironRecruit', classes: ['warrior'], main: { hp: 22, def: 6 }, sell: 10 },
  bootsIron: { id: 'bootsIron', slot: 'feet', icon: 'icon_gear_boots_iron', set: 'ironRecruit', classes: ['warrior'], main: { speed: 3, def: 2 }, sell: 7 },
  greatswordIron: { id: 'greatswordIron', slot: 'rightHand', icon: 'icon_gear_greatsword_iron', set: 'ironRecruit', classes: ['warrior'], twoHanded: true, main: { atk: 5.5 }, sell: 12 },

  // Caravan Captain Set: special, warrior
  swordKnight: { id: 'swordKnight', slot: 'rightHand', icon: 'icon_gear_sword_knight', iconFallback: 'icon_gear_sword_iron', set: 'caravanGuard', classes: ['warrior'], main: { atk: 4 }, sell: 16 },
  shieldTower: { id: 'shieldTower', slot: 'leftHand', icon: 'icon_gear_shield_tower', iconFallback: 'icon_gear_shield_wood', set: 'caravanGuard', classes: ['warrior'], main: { def: 13, hp: 10 }, sell: 18 },
  helmCaravan: { id: 'helmCaravan', slot: 'head', icon: 'icon_gear_helm_caravan', set: 'caravanGuard', classes: ['warrior'], main: { hp: 14, def: 3 }, sell: 8 },
  armorCaravan: { id: 'armorCaravan', slot: 'body', icon: 'icon_gear_armor_caravan', set: 'caravanGuard', classes: ['warrior'], main: { hp: 20, def: 5 }, sell: 12 },
  bootsCaravan: { id: 'bootsCaravan', slot: 'feet', icon: 'icon_gear_boots_caravan', set: 'caravanGuard', classes: ['warrior'], main: { speed: 3, def: 3 }, sell: 8 },
  greatswordSun: { id: 'greatswordSun', slot: 'rightHand', icon: 'icon_gear_greatsword_sun', iconFallback: 'icon_gear_greatsword_iron', set: 'caravanGuard', classes: ['warrior'], twoHanded: true, main: { atk: 8.6, crit: 0.02 }, sell: 70 },

  // Meadow Apprentice Set: plain, mage
  wandOak: { id: 'wandOak', slot: 'rightHand', icon: 'icon_gear_wand_oak', set: 'apprentice', classes: ['mage'], main: { atk: 3 }, sell: 8 },
  spellbook: { id: 'spellbook', slot: 'leftHand', icon: 'icon_gear_spellbook', set: 'apprentice', classes: ['mage'], main: { cdr: 0.04 }, sell: 8 },
  hatCloth: { id: 'hatCloth', slot: 'head', icon: 'icon_gear_hat_cloth', set: 'apprentice', classes: ['mage'], main: { hp: 10, cdr: 0.02 }, sell: 6 },
  robeCloth: { id: 'robeCloth', slot: 'body', icon: 'icon_gear_robe_cloth', set: 'apprentice', classes: ['mage'], main: { hp: 15, def: 2 }, sell: 10 },
  bootsApprentice: { id: 'bootsApprentice', slot: 'feet', icon: 'icon_gear_boots_apprentice', iconFallback: 'icon_gear_boots_leather', set: 'apprentice', classes: ['mage'], main: { speed: 3, cdr: 0.01 }, sell: 5 },
  staffOak: { id: 'staffOak', slot: 'rightHand', icon: 'icon_gear_staff_oak', set: 'apprentice', classes: ['mage'], twoHanded: true, main: { atk: 5.5 }, sell: 12 },

  // Dawn Sage Set: special, mage
  wandCrystal: { id: 'wandCrystal', slot: 'rightHand', icon: 'icon_gear_wand_crystal', iconFallback: 'icon_gear_wand_oak', set: 'dawnSage', classes: ['mage'], main: { atk: 3.8, cdr: 0.02 }, sell: 16 },
  tomeArcane: { id: 'tomeArcane', slot: 'leftHand', icon: 'icon_gear_tome_arcane', iconFallback: 'icon_gear_spellbook', set: 'dawnSage', classes: ['mage'], main: { cdr: 0.07, hp: 6 }, sell: 18 },
  hatWizard: { id: 'hatWizard', slot: 'head', icon: 'icon_gear_hat_wizard', iconFallback: 'icon_gear_hat_cloth', set: 'dawnSage', classes: ['mage'], main: { hp: 14, cdr: 0.04 }, sell: 16 },
  robeArcane: { id: 'robeArcane', slot: 'body', icon: 'icon_gear_robe_arcane', iconFallback: 'icon_gear_robe_cloth', set: 'dawnSage', classes: ['mage'], main: { hp: 24, def: 4, cdr: 0.03 }, sell: 30 },
  bootsSage: { id: 'bootsSage', slot: 'feet', icon: 'icon_gear_boots_sage', iconFallback: 'icon_gear_boots_leather', set: 'dawnSage', classes: ['mage'], main: { speed: 5, cdr: 0.02 }, sell: 16 },
  staffStar: { id: 'staffStar', slot: 'rightHand', icon: 'icon_gear_staff_star', iconFallback: 'icon_gear_staff_oak', set: 'dawnSage', classes: ['mage'], twoHanded: true, main: { atk: 8.4, cdr: 0.05 }, sell: 70 },

  // Meadow Scout Set: plain, archer
  bowShort: { id: 'bowShort', slot: 'rightHand', icon: 'icon_gear_bow_short', iconFallback: 'icon_gear_staff_oak', set: 'meadowScout', classes: ['archer'], main: { atk: 3, crit: 0.01 }, sell: 12 },
  quiverLeather: { id: 'quiverLeather', slot: 'leftHand', icon: 'icon_gear_quiver_leather', iconFallback: 'icon_gear_shield_wood', set: 'meadowScout', classes: ['archer'], main: { crit: 0.03, speed: 2 }, sell: 8 },
  hoodLeather: { id: 'hoodLeather', slot: 'head', icon: 'icon_gear_hood_leather', iconFallback: 'icon_gear_headband_leather', set: 'meadowScout', classes: ['archer'], main: { hp: 11, speed: 2 }, sell: 6 },
  vestScout: { id: 'vestScout', slot: 'body', icon: 'icon_gear_vest_scout', iconFallback: 'icon_gear_tunic_leather', set: 'meadowScout', classes: ['archer'], main: { hp: 16, speed: 2 }, sell: 8 },
  bootsScout: { id: 'bootsScout', slot: 'feet', icon: 'icon_gear_boots_scout', iconFallback: 'icon_gear_boots_leather', set: 'meadowScout', classes: ['archer'], main: { speed: 4 }, sell: 5 },

  // Sunfeather Ranger Set: special, archer
  bowHunter: { id: 'bowHunter', slot: 'rightHand', icon: 'icon_gear_bow_hunter', iconFallback: 'icon_gear_staff_oak', set: 'sunfeather', classes: ['archer'], main: { atk: 4, crit: 0.02 }, sell: 28 },
  quiverHunter: { id: 'quiverHunter', slot: 'leftHand', icon: 'icon_gear_quiver_hunter', iconFallback: 'icon_gear_shield_wood', set: 'sunfeather', classes: ['archer'], main: { crit: 0.05, speed: 3 }, sell: 18 },
  hatFeather: { id: 'hatFeather', slot: 'head', icon: 'icon_gear_hat_feather', iconFallback: 'icon_gear_headband_leather', set: 'sunfeather', classes: ['archer'], main: { hp: 12, crit: 0.02, speed: 2 }, sell: 16 },
  vestRanger: { id: 'vestRanger', slot: 'body', icon: 'icon_gear_vest_ranger', iconFallback: 'icon_gear_tunic_leather', set: 'sunfeather', classes: ['archer'], main: { hp: 20, def: 4, speed: 3 }, sell: 30 },
  bootsRanger: { id: 'bootsRanger', slot: 'feet', icon: 'icon_gear_boots_ranger', iconFallback: 'icon_gear_boots_leather', set: 'sunfeather', classes: ['archer'], main: { speed: 7, crit: 0.015 }, sell: 16 },
  bowFeather: { id: 'bowFeather', slot: 'rightHand', icon: 'icon_gear_bow_feather', iconFallback: 'icon_gear_staff_oak', set: 'sunfeather', classes: ['archer'], twoHanded: true, main: { atk: 8.4, crit: 0.04, speed: 3 }, sell: 70 },

  // Meadow Bandit Set: plain, assassin
  daggerBandit: { id: 'daggerBandit', slot: 'rightHand', icon: 'icon_gear_dagger_bandit', set: 'meadowBandit', classes: ['assassin'], main: { atk: 3, crit: 0.01 }, sell: 10 },
  knifeParry: { id: 'knifeParry', slot: 'leftHand', icon: 'icon_gear_knife_parry', iconFallback: 'icon_gear_dagger_bandit', set: 'meadowBandit', classes: ['assassin'], main: { atk: 1.2, crit: 0.02 }, sell: 8 },
  headbandBandit: { id: 'headbandBandit', slot: 'head', icon: 'icon_gear_headband_bandit', set: 'meadowBandit', classes: ['assassin'], main: { hp: 8, crit: 0.02 }, sell: 8 },
  vestBandit: { id: 'vestBandit', slot: 'body', icon: 'icon_gear_vest_bandit', iconFallback: 'icon_gear_tunic_leather', set: 'meadowBandit', classes: ['assassin'], main: { hp: 15, def: 2, speed: 2 }, sell: 8 },
  bootsBandit: { id: 'bootsBandit', slot: 'feet', icon: 'icon_gear_boots_bandit', iconFallback: 'icon_gear_boots_leather', set: 'meadowBandit', classes: ['assassin'], main: { speed: 4, crit: 0.01 }, sell: 5 },

  // Highwayman Set: special, assassin
  daggerSteel: { id: 'daggerSteel', slot: 'rightHand', icon: 'icon_gear_dagger_steel', iconFallback: 'icon_gear_dagger_bandit', set: 'highwayman', classes: ['assassin'], main: { atk: 3.2, crit: 0.03 }, sell: 16 },
  knifeThrowing: { id: 'knifeThrowing', slot: 'leftHand', icon: 'icon_gear_knife_throwing', iconFallback: 'icon_gear_dagger_bandit', set: 'highwayman', classes: ['assassin'], main: { atk: 1.4, crit: 0.03 }, sell: 18 },
  hoodHighway: { id: 'hoodHighway', slot: 'head', icon: 'icon_gear_hood_highway', iconFallback: 'icon_gear_headband_leather', set: 'highwayman', classes: ['assassin'], main: { hp: 13, crit: 0.03, speed: 2 }, sell: 16 },
  vestHighway: { id: 'vestHighway', slot: 'body', icon: 'icon_gear_vest_highway', iconFallback: 'icon_gear_tunic_leather', set: 'highwayman', classes: ['assassin'], main: { hp: 19, def: 3, speed: 3, crit: 0.02 }, sell: 30 },
  bootsHighway: { id: 'bootsHighway', slot: 'feet', icon: 'icon_gear_boots_highway', iconFallback: 'icon_gear_boots_leather', set: 'highwayman', classes: ['assassin'], main: { speed: 8, crit: 0.02 }, sell: 16 },
  daggerShadow: { id: 'daggerShadow', slot: 'rightHand', icon: 'icon_gear_dagger_shadow', iconFallback: 'icon_gear_dagger_bandit', set: 'highwayman', classes: ['assassin'], twoHanded: true, main: { atk: 7.6, crit: 0.06, speed: 4 }, sell: 70 },

  // Chapel Acolyte Set: plain, cleric
  maceWood: { id: 'maceWood', slot: 'rightHand', icon: 'icon_gear_mace_wood', iconFallback: 'icon_gear_sword_iron', set: 'chapelAcolyte', classes: ['cleric'], main: { atk: 3, hp: 4 }, sell: 8 },
  bucklerSun: { id: 'bucklerSun', slot: 'leftHand', icon: 'icon_gear_buckler_sun', iconFallback: 'icon_gear_shield_wood', set: 'chapelAcolyte', classes: ['cleric'], main: { def: 6, hp: 8 }, sell: 8 },
  hoodAcolyte: { id: 'hoodAcolyte', slot: 'head', icon: 'icon_gear_hood_acolyte', iconFallback: 'icon_gear_hat_cloth', set: 'chapelAcolyte', classes: ['cleric'], main: { hp: 12, def: 1 }, sell: 6 },
  robeLinen: { id: 'robeLinen', slot: 'body', icon: 'icon_gear_robe_linen', iconFallback: 'icon_gear_robe_cloth', set: 'chapelAcolyte', classes: ['cleric'], main: { hp: 20, def: 3 }, sell: 10 },
  bootsAcolyte: { id: 'bootsAcolyte', slot: 'feet', icon: 'icon_gear_boots_acolyte', iconFallback: 'icon_gear_boots_leather', set: 'chapelAcolyte', classes: ['cleric'], main: { speed: 3, hp: 6 }, sell: 5 },

  // Sunrise Priest Set: special, cleric
  maceIron: { id: 'maceIron', slot: 'rightHand', icon: 'icon_gear_mace_iron', iconFallback: 'icon_gear_sword_iron', set: 'sunriseCleric', classes: ['cleric'], main: { atk: 3.6, hp: 6 }, sell: 16 },
  shieldHoly: { id: 'shieldHoly', slot: 'leftHand', icon: 'icon_gear_shield_holy', iconFallback: 'icon_gear_shield_wood', set: 'sunriseCleric', classes: ['cleric'], main: { def: 11, hp: 14 }, sell: 18 },
  hoodSun: { id: 'hoodSun', slot: 'head', icon: 'icon_gear_hood_sun', iconFallback: 'icon_gear_hat_cloth', set: 'sunriseCleric', classes: ['cleric'], main: { hp: 18, def: 2, cdr: 0.02 }, sell: 16 },
  robeHoly: { id: 'robeHoly', slot: 'body', icon: 'icon_gear_robe_holy', iconFallback: 'icon_gear_robe_cloth', set: 'sunriseCleric', classes: ['cleric'], main: { hp: 28, def: 5, cdr: 0.02 }, sell: 30 },
  bootsPriest: { id: 'bootsPriest', slot: 'feet', icon: 'icon_gear_boots_priest', iconFallback: 'icon_gear_boots_leather', set: 'sunriseCleric', classes: ['cleric'], main: { speed: 4, hp: 14, def: 2 }, sell: 16 },
  hammerSun: { id: 'hammerSun', slot: 'rightHand', icon: 'icon_gear_hammer_sun', iconFallback: 'icon_gear_greatsword_iron', set: 'sunriseCleric', classes: ['cleric'], twoHanded: true, main: { atk: 8, hp: 20, cdr: 0.03 }, sell: 70 },

  // Wanderer Set: plain, any class
  headbandLeather: { id: 'headbandLeather', slot: 'head', icon: 'icon_gear_headband_leather', set: 'wanderer', classes: null, main: { hp: 12 }, sell: 5 },
  tunicLeather: { id: 'tunicLeather', slot: 'body', icon: 'icon_gear_tunic_leather', set: 'wanderer', classes: null, main: { hp: 18, def: 4 }, sell: 8 },
  bootsLeather: { id: 'bootsLeather', slot: 'feet', icon: 'icon_gear_boots_leather', set: 'wanderer', classes: null, main: { speed: 5 }, sell: 5 },
  pantsCloth: { id: 'pantsCloth', slot: 'legs', icon: 'icon_gear_pants_cloth', set: 'wanderer', classes: null, main: { def: 3, hp: 6 }, sell: 5 },
  ringRuby: { id: 'ringRuby', slot: 'ring', icon: 'icon_gear_ring_ruby', set: 'wanderer', classes: null, main: { crit: 0.03 }, sell: 12 },

  // Road Guard Set: plain, any class
  greavesIron: { id: 'greavesIron', slot: 'legs', icon: 'icon_gear_greaves_iron', set: 'roadGuard', classes: null, main: { def: 5, hp: 8 }, sell: 7 },
  ringGuardian: { id: 'ringGuardian', slot: 'ring', icon: 'icon_gear_ring_guardian', iconFallback: 'icon_gear_ring_ruby', set: 'roadGuard', classes: null, main: { def: 5, hp: 10 }, sell: 16 },

  // Bandit's Take Set: plain, any class
  pantsBandit: { id: 'pantsBandit', slot: 'legs', icon: 'icon_gear_pants_bandit', iconFallback: 'icon_gear_pants_cloth', set: 'banditTake', classes: null, main: { def: 3, hp: 6, speed: 1 }, sell: 6 },
  ringBandit: { id: 'ringBandit', slot: 'ring', icon: 'icon_gear_ring_bandit', set: 'banditTake', classes: null, main: { crit: 0.015, magnet: 0.1 }, sell: 14 },

  // Sun Traveller Set: special, any class
  pantsTraveler: { id: 'pantsTraveler', slot: 'legs', icon: 'icon_gear_pants_traveler', iconFallback: 'icon_gear_pants_cloth', set: 'sunTraveler', classes: null, main: { def: 4, hp: 9, speed: 2 }, sell: 14 },
  ringEmerald: { id: 'ringEmerald', slot: 'ring', icon: 'icon_gear_ring_emerald', iconFallback: 'icon_gear_ring_sapphire', set: 'sunTraveler', classes: null, main: { hp: 22 }, sell: 18 },

  // Golden Guard Set: special, any class
  greavesPlate: { id: 'greavesPlate', slot: 'legs', icon: 'icon_gear_greaves_plate', iconFallback: 'icon_gear_greaves_iron', set: 'goldenGuard', classes: null, main: { def: 8, hp: 12 }, sell: 18 },
  ringSun: { id: 'ringSun', slot: 'ring', icon: 'icon_gear_ring_sun', iconFallback: 'icon_gear_ring_ruby', set: 'goldenGuard', classes: null, main: { atk: 1.2, hp: 14 }, sell: 30 },

  // Stage and boss pieces (no set): drop in one stage only
  swordSlime: { id: 'swordSlime', slot: 'rightHand', icon: 'icon_gear_sword_slime', classes: ['warrior'], main: { atk: 3.6, hp: 10 }, sell: 16 },
  staffSlime: { id: 'staffSlime', slot: 'rightHand', icon: 'icon_gear_staff_slime', classes: ['mage'], twoHanded: true, main: { atk: 6, cdr: 0.02 }, sell: 18 },
  crownSlime: { id: 'crownSlime', slot: 'head', icon: 'icon_gear_crown_slime', iconFallback: 'icon_gear_helm_caravan', classes: null, main: { hp: 30, def: 4, atk: 1 }, sell: 70 },
  cloakWagon: { id: 'cloakWagon', slot: 'body', icon: 'icon_gear_cloak_wagon', classes: null, main: { hp: 16, def: 3, speed: 2 }, sell: 14 },
  hatChief: { id: 'hatChief', slot: 'head', icon: 'icon_gear_hat_chief', classes: null, main: { hp: 12, atk: 1.2, crit: 0.01 }, sell: 14 },
  clubChief: { id: 'clubChief', slot: 'rightHand', icon: 'icon_gear_club_chief', classes: ['warrior'], twoHanded: true, main: { atk: 6.2, hp: 8 }, sell: 18 },
  coatChief: { id: 'coatChief', slot: 'body', icon: 'icon_gear_coat_chief', iconFallback: 'icon_gear_armor_iron', classes: null, main: { hp: 34, def: 8, atk: 1 }, sell: 70 },

  // ================================================================ Mushroom Forest (tier 2)

  // Wolfhide Set: plain, warrior
  swordFang: { id: 'swordFang', slot: 'rightHand', icon: 'icon_gear_sword_fang', iconFallback: 'icon_gear_sword_iron', set: 'wolfHide', classes: ['warrior'], main: { atk: 3.2 }, sell: 10 },
  shieldHide: { id: 'shieldHide', slot: 'leftHand', icon: 'icon_gear_shield_hide', iconFallback: 'icon_gear_shield_wood', set: 'wolfHide', classes: ['warrior'], main: { def: 9, hp: 4 }, sell: 10 },
  helmHide: { id: 'helmHide', slot: 'head', icon: 'icon_gear_helm_hide', iconFallback: 'icon_gear_helm_iron', set: 'wolfHide', classes: ['warrior'], main: { hp: 17, def: 2 }, sell: 8 },
  armorHide: { id: 'armorHide', slot: 'body', icon: 'icon_gear_armor_hide', iconFallback: 'icon_gear_armor_iron', set: 'wolfHide', classes: ['warrior'], main: { hp: 23, def: 6 }, sell: 12 },
  bootsHide: { id: 'bootsHide', slot: 'feet', icon: 'icon_gear_boots_hide', iconFallback: 'icon_gear_boots_iron', set: 'wolfHide', classes: ['warrior'], main: { speed: 4, def: 2 }, sell: 8 },

  // Alpha Warden Set: special, warrior
  swordAlpha: { id: 'swordAlpha', slot: 'rightHand', icon: 'icon_gear_sword_alpha', iconFallback: 'icon_gear_sword_iron', set: 'alphaWarden', classes: ['warrior'], main: { atk: 4.2, hp: 8 }, sell: 18 },
  shieldAlpha: { id: 'shieldAlpha', slot: 'leftHand', icon: 'icon_gear_shield_alpha', iconFallback: 'icon_gear_shield_wood', set: 'alphaWarden', classes: ['warrior'], main: { def: 13, hp: 12 }, sell: 20 },
  helmHorned: { id: 'helmHorned', slot: 'head', icon: 'icon_gear_helm_horned', iconFallback: 'icon_gear_helm_iron', set: 'alphaWarden', classes: ['warrior'], main: { hp: 22, def: 4 }, sell: 16 },
  armorPlate: { id: 'armorPlate', slot: 'body', icon: 'icon_gear_armor_plate', iconFallback: 'icon_gear_armor_iron', set: 'alphaWarden', classes: ['warrior'], main: { hp: 32, def: 10 }, sell: 30 },
  bootsWarden: { id: 'bootsWarden', slot: 'feet', icon: 'icon_gear_boots_warden', iconFallback: 'icon_gear_boots_iron', set: 'alphaWarden', classes: ['warrior'], main: { speed: 5, def: 4, hp: 8 }, sell: 18 },
  axeBattle: { id: 'axeBattle', slot: 'rightHand', icon: 'icon_gear_axe_battle', iconFallback: 'icon_gear_greatsword_iron', set: 'alphaWarden', classes: ['warrior'], twoHanded: true, main: { atk: 7 }, sell: 28 },

  // Glowcap Set: plain, mage
  wandTwig: { id: 'wandTwig', slot: 'rightHand', icon: 'icon_gear_wand_twig', iconFallback: 'icon_gear_wand_oak', set: 'glowcap', classes: ['mage'], main: { atk: 3, cdr: 0.01 }, sell: 9 },
  spellbookMoss: { id: 'spellbookMoss', slot: 'leftHand', icon: 'icon_gear_spellbook_moss', iconFallback: 'icon_gear_spellbook', set: 'glowcap', classes: ['mage'], main: { cdr: 0.045 }, sell: 9 },
  capMushroom: { id: 'capMushroom', slot: 'head', icon: 'icon_gear_cap_mushroom', iconFallback: 'icon_gear_hat_cloth', set: 'glowcap', classes: ['mage'], main: { hp: 18, def: 3 }, sell: 14 },
  robeMoss: { id: 'robeMoss', slot: 'body', icon: 'icon_gear_robe_moss', iconFallback: 'icon_gear_robe_cloth', set: 'glowcap', classes: ['mage'], main: { hp: 16, def: 2 }, sell: 10 },
  bootsMoss: { id: 'bootsMoss', slot: 'feet', icon: 'icon_gear_boots_moss', iconFallback: 'icon_gear_boots_leather', set: 'glowcap', classes: ['mage'], main: { speed: 3, hp: 6 }, sell: 5 },

  // Spore Court Set: special, mage
  wandSpore: { id: 'wandSpore', slot: 'rightHand', icon: 'icon_gear_wand_spore', iconFallback: 'icon_gear_wand_oak', set: 'sporeCourt', classes: ['mage'], main: { atk: 3.8, cdr: 0.025 }, sell: 18 },
  tomeSpore: { id: 'tomeSpore', slot: 'leftHand', icon: 'icon_gear_tome_spore', iconFallback: 'icon_gear_spellbook', set: 'sporeCourt', classes: ['mage'], main: { cdr: 0.07, hp: 8 }, sell: 20 },
  hatSpore: { id: 'hatSpore', slot: 'head', icon: 'icon_gear_hat_spore', iconFallback: 'icon_gear_hat_cloth', set: 'sporeCourt', classes: ['mage'], main: { hp: 15, cdr: 0.04, magnet: 0.05 }, sell: 18 },
  cloakSpore: { id: 'cloakSpore', slot: 'body', icon: 'icon_gear_cloak_spore', iconFallback: 'icon_gear_tunic_leather', set: 'sporeCourt', classes: ['mage'], main: { hp: 22, def: 4, magnet: 0.1 }, sell: 30 },
  bootsWind: { id: 'bootsWind', slot: 'feet', icon: 'icon_gear_boots_wind', iconFallback: 'icon_gear_boots_leather', set: 'sporeCourt', classes: ['mage'], main: { speed: 8, cdr: 0.02 }, sell: 30 },
  staffArcane: { id: 'staffArcane', slot: 'rightHand', icon: 'icon_gear_staff_arcane', iconFallback: 'icon_gear_staff_oak', set: 'sporeCourt', classes: ['mage'], twoHanded: true, main: { atk: 7, cdr: 0.03 }, sell: 28 },

  // Moss Tracker Set: plain, archer
  bowMoss: { id: 'bowMoss', slot: 'rightHand', icon: 'icon_gear_bow_moss', iconFallback: 'icon_gear_staff_oak', set: 'mossTracker', classes: ['archer'], main: { atk: 3, crit: 0.01 }, sell: 9 },
  quiverMoss: { id: 'quiverMoss', slot: 'leftHand', icon: 'icon_gear_quiver_moss', iconFallback: 'icon_gear_shield_wood', set: 'mossTracker', classes: ['archer'], main: { crit: 0.03, speed: 2 }, sell: 8 },
  hoodMoss: { id: 'hoodMoss', slot: 'head', icon: 'icon_gear_hood_moss', iconFallback: 'icon_gear_headband_leather', set: 'mossTracker', classes: ['archer'], main: { hp: 12, speed: 2 }, sell: 6 },
  cloakForest: { id: 'cloakForest', slot: 'body', icon: 'icon_gear_cloak_forest', iconFallback: 'icon_gear_tunic_leather', set: 'mossTracker', classes: ['archer'], main: { hp: 18, def: 3, speed: 4 }, sell: 16 },
  bootsTracker: { id: 'bootsTracker', slot: 'feet', icon: 'icon_gear_boots_tracker', iconFallback: 'icon_gear_boots_leather', set: 'mossTracker', classes: ['archer'], main: { speed: 5 }, sell: 6 },

  // Moonbow Ranger Set: special, archer
  bowMoon: { id: 'bowMoon', slot: 'rightHand', icon: 'icon_gear_bow_moon', iconFallback: 'icon_gear_staff_oak', set: 'moonbow', classes: ['archer'], main: { atk: 4.2, crit: 0.02 }, sell: 18 },
  quiverMoon: { id: 'quiverMoon', slot: 'leftHand', icon: 'icon_gear_quiver_moon', iconFallback: 'icon_gear_shield_wood', set: 'moonbow', classes: ['archer'], main: { crit: 0.05, speed: 3 }, sell: 20 },
  hatMoon: { id: 'hatMoon', slot: 'head', icon: 'icon_gear_hat_moon', iconFallback: 'icon_gear_headband_leather', set: 'moonbow', classes: ['archer'], main: { hp: 14, crit: 0.025, speed: 2 }, sell: 18 },
  vestMoon: { id: 'vestMoon', slot: 'body', icon: 'icon_gear_vest_moon', iconFallback: 'icon_gear_tunic_leather', set: 'moonbow', classes: ['archer'], main: { hp: 21, def: 4, speed: 3 }, sell: 30 },
  bootsSwift: { id: 'bootsSwift', slot: 'feet', icon: 'icon_gear_boots_swift', iconFallback: 'icon_gear_boots_leather', set: 'moonbow', classes: ['archer'], main: { speed: 9 }, sell: 16 },
  bowLong: { id: 'bowLong', slot: 'rightHand', icon: 'icon_gear_bow_long', iconFallback: 'icon_gear_staff_oak', set: 'moonbow', classes: ['archer'], twoHanded: true, main: { atk: 6.3 }, sell: 20 },

  // Batwing Rogue Set: plain, assassin
  daggerBat: { id: 'daggerBat', slot: 'rightHand', icon: 'icon_gear_dagger_bat', iconFallback: 'icon_gear_dagger_bandit', set: 'batWing', classes: ['assassin'], main: { atk: 2.8, crit: 0.02 }, sell: 9 },
  knifeBat: { id: 'knifeBat', slot: 'leftHand', icon: 'icon_gear_knife_bat', iconFallback: 'icon_gear_dagger_bandit', set: 'batWing', classes: ['assassin'], main: { atk: 1.2, crit: 0.02 }, sell: 9 },
  hoodBat: { id: 'hoodBat', slot: 'head', icon: 'icon_gear_hood_bat', iconFallback: 'icon_gear_headband_leather', set: 'batWing', classes: ['assassin'], main: { hp: 11, speed: 2, crit: 0.01 }, sell: 6 },
  vestBat: { id: 'vestBat', slot: 'body', icon: 'icon_gear_vest_bat', iconFallback: 'icon_gear_tunic_leather', set: 'batWing', classes: ['assassin'], main: { hp: 16, def: 3, speed: 2 }, sell: 8 },
  bootsBat: { id: 'bootsBat', slot: 'feet', icon: 'icon_gear_boots_bat', iconFallback: 'icon_gear_boots_leather', set: 'batWing', classes: ['assassin'], main: { speed: 5 }, sell: 6 },

  // Shadow Fang Set: special, assassin
  daggerFang: { id: 'daggerFang', slot: 'rightHand', icon: 'icon_gear_dagger_fang', iconFallback: 'icon_gear_dagger_bandit', set: 'shadowFang', classes: ['assassin'], main: { atk: 3.6, crit: 0.03 }, sell: 18 },
  knifeShadow: { id: 'knifeShadow', slot: 'leftHand', icon: 'icon_gear_knife_shadow', iconFallback: 'icon_gear_dagger_bandit', set: 'shadowFang', classes: ['assassin'], main: { atk: 1.5, crit: 0.03 }, sell: 20 },
  hoodShadow: { id: 'hoodShadow', slot: 'head', icon: 'icon_gear_hood_shadow', iconFallback: 'icon_gear_headband_leather', set: 'shadowFang', classes: ['assassin'], main: { hp: 12, crit: 0.03, speed: 2 }, sell: 16 },
  vestShadow: { id: 'vestShadow', slot: 'body', icon: 'icon_gear_vest_shadow', iconFallback: 'icon_gear_tunic_leather', set: 'shadowFang', classes: ['assassin'], main: { hp: 18, def: 3, speed: 4, crit: 0.02 }, sell: 30 },
  bootsSoft: { id: 'bootsSoft', slot: 'feet', icon: 'icon_gear_boots_soft', iconFallback: 'icon_gear_boots_leather', set: 'shadowFang', classes: ['assassin'], main: { speed: 8, crit: 0.02 }, sell: 16 },
  daggerTwin: { id: 'daggerTwin', slot: 'rightHand', icon: 'icon_gear_dagger_twin', iconFallback: 'icon_gear_dagger_bandit', set: 'shadowFang', classes: ['assassin'], twoHanded: true, main: { atk: 6.3, crit: 0.04, speed: 2 }, sell: 28 },

  // Moss Healer Set: plain, cleric
  maceMoss: { id: 'maceMoss', slot: 'rightHand', icon: 'icon_gear_mace_moss', iconFallback: 'icon_gear_sword_iron', set: 'mossHealer', classes: ['cleric'], main: { atk: 3, hp: 5 }, sell: 9 },
  bucklerMoss: { id: 'bucklerMoss', slot: 'leftHand', icon: 'icon_gear_buckler_moss', iconFallback: 'icon_gear_shield_wood', set: 'mossHealer', classes: ['cleric'], main: { def: 6, hp: 9 }, sell: 9 },
  hoodHealer: { id: 'hoodHealer', slot: 'head', icon: 'icon_gear_hood_healer', iconFallback: 'icon_gear_hat_cloth', set: 'mossHealer', classes: ['cleric'], main: { hp: 13, def: 1, cdr: 0.01 }, sell: 6 },
  robeHealer: { id: 'robeHealer', slot: 'body', icon: 'icon_gear_robe_healer', iconFallback: 'icon_gear_robe_cloth', set: 'mossHealer', classes: ['cleric'], main: { hp: 21, def: 3 }, sell: 10 },
  bootsHealer: { id: 'bootsHealer', slot: 'feet', icon: 'icon_gear_boots_healer', iconFallback: 'icon_gear_boots_leather', set: 'mossHealer', classes: ['cleric'], main: { speed: 3, hp: 8 }, sell: 5 },

  // Glowlight Saint Set: special, cleric
  maceGlow: { id: 'maceGlow', slot: 'rightHand', icon: 'icon_gear_mace_glow', iconFallback: 'icon_gear_sword_iron', set: 'glowSaint', classes: ['cleric'], main: { atk: 3.8, hp: 7 }, sell: 18 },
  shieldGlow: { id: 'shieldGlow', slot: 'leftHand', icon: 'icon_gear_shield_glow', iconFallback: 'icon_gear_shield_wood', set: 'glowSaint', classes: ['cleric'], main: { def: 11, hp: 15 }, sell: 20 },
  circletSilver: { id: 'circletSilver', slot: 'head', icon: 'icon_gear_circlet_silver', iconFallback: 'icon_gear_headband_leather', set: 'glowSaint', classes: ['cleric'], main: { hp: 16, cdr: 0.03 }, sell: 28 },
  robeGlow: { id: 'robeGlow', slot: 'body', icon: 'icon_gear_robe_glow', iconFallback: 'icon_gear_robe_cloth', set: 'glowSaint', classes: ['cleric'], main: { hp: 28, def: 5, cdr: 0.02 }, sell: 30 },
  bootsGlow: { id: 'bootsGlow', slot: 'feet', icon: 'icon_gear_boots_glow', iconFallback: 'icon_gear_boots_leather', set: 'glowSaint', classes: ['cleric'], main: { speed: 5, hp: 12, def: 2 }, sell: 18 },
  hammerHoly: { id: 'hammerHoly', slot: 'rightHand', icon: 'icon_gear_hammer_holy', iconFallback: 'icon_gear_greatsword_iron', set: 'glowSaint', classes: ['cleric'], twoHanded: true, main: { atk: 6.6, hp: 12 }, sell: 28 },

  // Moss Trail Set: plain, any class
  greavesMoss: { id: 'greavesMoss', slot: 'legs', icon: 'icon_gear_greaves_moss', iconFallback: 'icon_gear_greaves_iron', set: 'mossTrail', classes: null, main: { def: 6, hp: 12 }, sell: 16 },
  ringSapphire: { id: 'ringSapphire', slot: 'ring', icon: 'icon_gear_ring_sapphire', set: 'mossTrail', classes: null, main: { magnet: 0.15 }, sell: 12 },

  // Forest Runner Set: plain, any class
  pantsRanger: { id: 'pantsRanger', slot: 'legs', icon: 'icon_gear_pants_ranger', iconFallback: 'icon_gear_pants_cloth', set: 'forestRunner', classes: null, main: { def: 4, hp: 8, speed: 3 }, sell: 16 },
  ringBat: { id: 'ringBat', slot: 'ring', icon: 'icon_gear_ring_bat', iconFallback: 'icon_gear_ring_ruby', set: 'forestRunner', classes: null, main: { crit: 0.02, speed: 3 }, sell: 12 },

  // Moonlit Path Set: special, any class
  pantsSilk: { id: 'pantsSilk', slot: 'legs', icon: 'icon_gear_pants_silk', iconFallback: 'icon_gear_pants_cloth', set: 'moonlitPath', classes: null, main: { def: 3, hp: 10, cdr: 0.02 }, sell: 16 },
  ringMoon: { id: 'ringMoon', slot: 'ring', icon: 'icon_gear_ring_moon', iconFallback: 'icon_gear_ring_sapphire', set: 'moonlitPath', classes: null, main: { cdr: 0.035, speed: 2 }, sell: 30 },

  // Spore Bloom Set: special, any class
  pantsBlessed: { id: 'pantsBlessed', slot: 'legs', icon: 'icon_gear_pants_blessed', iconFallback: 'icon_gear_pants_cloth', set: 'sporeBloom', classes: null, main: { hp: 14, def: 4 }, sell: 16 },
  ringSpore: { id: 'ringSpore', slot: 'ring', icon: 'icon_gear_ring_spore', iconFallback: 'icon_gear_ring_sapphire', set: 'sporeBloom', classes: null, main: { hp: 16, magnet: 0.2, cdr: 0.02 }, sell: 30 },

  // Alpha's Pack Set: special, any class
  pantsWolf: { id: 'pantsWolf', slot: 'legs', icon: 'icon_gear_pants_wolf', iconFallback: 'icon_gear_pants_cloth', set: 'alphaPack', classes: null, main: { def: 5, hp: 10, speed: 2 }, sell: 16 },
  ringWolf: { id: 'ringWolf', slot: 'ring', icon: 'icon_gear_ring_wolf', set: 'alphaPack', classes: null, main: { crit: 0.025, speed: 3 }, sell: 16 },

  // Stage and boss pieces (no set): drop in one stage only
  veilQueen: { id: 'veilQueen', slot: 'head', icon: 'icon_gear_veil_queen', iconFallback: 'icon_gear_hat_cloth', classes: null, main: { hp: 28, cdr: 0.05, def: 3 }, sell: 70 },
  bootsAlpha: { id: 'bootsAlpha', slot: 'feet', icon: 'icon_gear_boots_alpha', iconFallback: 'icon_gear_boots_iron', classes: null, main: { speed: 10, crit: 0.02, hp: 10 }, sell: 70 },
};

export const GEAR_IDS = Object.keys(GEAR) as GearBaseId[];

export function isGearBaseId(value: unknown): value is GearBaseId {
  return typeof value === 'string' && value in GEAR;
}

export function gearNameKey(id: GearBaseId): string {
  return `gear.${id}`;
}

/** The extra stats a Good-or-better item can roll (tier 1 ranges; weight = how often it is picked). */
export const SUB_STATS: readonly { stat: StatId; min: number; max: number; weight: number }[] = [
  { stat: 'hp', min: 5, max: 10, weight: 3 },
  { stat: 'def', min: 2, max: 4, weight: 3 },
  { stat: 'atk', min: 0.5, max: 1, weight: 2 },
  { stat: 'speed', min: 2, max: 4, weight: 2 },
  { stat: 'crit', min: 0.01, max: 0.02, weight: 2 },
  { stat: 'cdr', min: 0.01, max: 0.02, weight: 2 },
  { stat: 'magnet', min: 0.05, max: 0.1, weight: 1 },
];

/** Hard caps so stacked gear can't make the hero untouchable or the cooldowns zero. */
export const STAT_CAPS: Partial<Record<StatId, number>> = { crit: 0.6, cdr: 0.5, magnet: 2 };

// ---------------------------------------------------------------- materials and coins

export type MaterialId =
  | 'jellyGreen' | 'jellyPurple' | 'crownShard' | 'enhanceStone'
  | 'wolfPelt' | 'banditBadge' | 'wagonPart' | 'mushroomCap' | 'batWing' | 'queenSpore';
export const MATERIAL_IDS: readonly MaterialId[] = ['enhanceStone', 'jellyGreen', 'jellyPurple', 'mushroomCap', 'batWing', 'wolfPelt', 'banditBadge', 'wagonPart', 'queenSpore', 'crownShard'];

export const MATERIALS: Record<MaterialId, { icon: string; /** Merchant price each; 0 = not for sale. */ sell: number }> = {
  jellyGreen: { icon: 'icon_mat_jelly_green', sell: 1 },
  jellyPurple: { icon: 'icon_mat_jelly_purple', sell: 2 },
  crownShard: { icon: 'icon_mat_crown_shard', sell: 40 },
  enhanceStone: { icon: 'icon_mat_enhance_stone', sell: 0 },
  // Zone materials (Codex N11 icons): wolves, bandits, and the clear bonus of the wagon-escort stages.
  wolfPelt: { icon: 'icon_mat_wolf_pelt', sell: 3 },
  banditBadge: { icon: 'icon_mat_bandit_badge', sell: 3 },
  wagonPart: { icon: 'icon_mat_wagon_part', sell: 5 },
  // Mushroom forest materials (Codex N16 icons).
  mushroomCap: { icon: 'icon_mat_mushroom_cap', sell: 2 },
  batWing: { icon: 'icon_mat_bat_wing', sell: 2 },
  queenSpore: { icon: 'icon_mat_queen_spore', sell: 30 },
};

export function materialNameKey(id: MaterialId): string {
  return `mat.${id}`;
}

export function isMaterialId(value: unknown): value is MaterialId {
  return typeof value === 'string' && value in MATERIALS;
}

/** The coin icon, and the pile shown for bigger amounts. */
export const COIN_ICON = 'icon_coin';
export const COIN_PILE_ICON = 'icon_coin_pile';
export const COIN_PILE_FROM = 100;

/** File names of the material and coin icons (always present). Gear icons: gearIconFiles() in src/render/optionalArt.ts. */
export const MATERIAL_ICON_FILES: readonly string[] = [...MATERIAL_IDS.map((id) => MATERIALS[id].icon), COIN_ICON, COIN_PILE_ICON];

// ---------------------------------------------------------------- bag and shops

/** Bag slots (owner 2026-12-05: 40). Worn gear has its own 7 slots and doesn't count. Drops past this are sold for coins on the spot. */
export const BAG_LIMIT = 40;
export const MATERIAL_LIMIT = 9999;
export const COIN_LIMIT = 9_999_999;

/** The potion shop (docs/06 "ยาในรอบ"): one size, 35% HP each, up to POTION.max carried. */
export const POTION_SHOP = { price: 18 };

/** Gear dropped by a run is rolled and stored with the character (rules in src/sim/bag.ts). */

// ---------------------------------------------------------------- enhancement (ตีบวก)

export const MAX_PLUS = 10;
/** Each + adds this share of the item's main stats (sub stats don't grow). +10 = ×1.6. */
export const ENHANCE_MAIN_PER_PLUS = 0.06;

export interface EnhanceStep {
  /** Coins at tier 1; higher tiers pay TIERS[].costMul times more. */
  coins: number;
  /** Enhancement stones. */
  stones: number;
  /** One more material, tied to the monsters of the Slime Field. */
  mat?: { id: MaterialId; n: number };
  /** Chance of success (0..1). */
  chance: number;
  /** On failure the materials and coins are gone and the item also drops one + (it never breaks). */
  dropOnFail?: true;
}

/**
 * Cost of going to +1 ... +10 (index 0 = +1). +1 to +4 always work (docs/06); after that the chance falls.
 * A failed try costs everything it asked for; from +8 on it also costs one +. Gear never breaks (docs/06).
 */
export const ENHANCE: readonly EnhanceStep[] = [
  { coins: 30, stones: 1, mat: { id: 'jellyGreen', n: 4 }, chance: 1 },
  { coins: 50, stones: 1, mat: { id: 'jellyGreen', n: 6 }, chance: 1 },
  { coins: 80, stones: 2, mat: { id: 'jellyGreen', n: 8 }, chance: 1 },
  { coins: 120, stones: 2, mat: { id: 'jellyGreen', n: 10 }, chance: 1 },
  { coins: 180, stones: 3, mat: { id: 'jellyPurple', n: 5 }, chance: 0.85 },
  { coins: 260, stones: 3, mat: { id: 'jellyPurple', n: 6 }, chance: 0.7 },
  { coins: 360, stones: 4, mat: { id: 'jellyPurple', n: 8 }, chance: 0.55 },
  { coins: 500, stones: 5, mat: { id: 'crownShard', n: 1 }, chance: 0.45, dropOnFail: true },
  { coins: 700, stones: 6, mat: { id: 'crownShard', n: 1 }, chance: 0.35, dropOnFail: true },
  { coins: 1000, stones: 8, mat: { id: 'crownShard', n: 2 }, chance: 0.25, dropOnFail: true },
];
