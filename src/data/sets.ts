import type { GearBaseId, GearClassId, Stats } from './gear';

/**
 * Item sets (owner 2026-12-05, docs/06-items-economy.md "ชุดเซต และแคตตาล็อกของ"). Every piece of gear that is not a
 * boss or stage single belongs to a themed set. Each zone has, for every class, two sets in the zone's theme:
 *  - a PLAIN set (Common/Good pieces from the stage pools, simple materials, small bonuses) and
 *  - a SPECIAL set (the Rare/Epic pieces of the rare lists, gold trim and glow, bonuses clearly worth chasing).
 * Plus sets for any class (legs + ring, and the starter outfit). A class set has 5 pieces to wear at once (weapon,
 * off-hand, head, body, feet); special sets also list a two-handed GREAT WEAPON that takes the place of the weapon
 * and the off-hand, so that build reaches 4 pieces at most. Bonuses are plain stats (the same kinds gear gives), so
 * the run needs no new hook: they are added in `sumStats` (src/sim/gear.ts) and stack (the 3-piece bonus comes on
 * top of the 2-piece one). Special effects (a shield at low HP, bonus spells) are NOT built: each special set has a
 * `later` note and can grow an `effect` field when the skills allow it. Every number is a draft.
 */

export type SetId =

  | 'ironRecruit'
  | 'caravanGuard'
  | 'apprentice'
  | 'dawnSage'
  | 'meadowScout'
  | 'sunfeather'
  | 'meadowBandit'
  | 'highwayman'
  | 'chapelAcolyte'
  | 'sunriseCleric'
  | 'wanderer'
  | 'roadGuard'
  | 'banditTake'
  | 'sunTraveler'
  | 'goldenGuard'
  | 'wolfHide'
  | 'alphaWarden'
  | 'glowcap'
  | 'sporeCourt'
  | 'mossTracker'
  | 'moonbow'
  | 'batWing'
  | 'shadowFang'
  | 'mossHealer'
  | 'glowSaint'
  | 'mossTrail'
  | 'forestRunner'
  | 'moonlitPath'
  | 'sporeBloom'
  | 'alphaPack';

export type SetZone = 'meadow' | 'mushroom';
export type SetGrade = 'plain' | 'special';

export interface SetBonus {
  /** Pieces that must be worn at once. Bonuses stack: the 3-piece bonus comes on top of the 2-piece one. */
  pieces: number;
  stats: Stats;
}

export interface SetDef {
  id: SetId;
  /** The zone whose stages drop it (its look and its gear tier). */
  zone: SetZone;
  /** plain: Common/Good, easy drops. special: Rare and up, the 0.1-1% lists. */
  grade: SetGrade;
  /** The class the set is made for; null = any class. */
  classes: readonly GearClassId[] | null;
  /** Every piece, in slot order. A two-handed one replaces the weapon and the off-hand. */
  pieces: readonly GearBaseId[];
  bonuses: readonly SetBonus[];
  /** Effects planned for the 4- and 5-piece bonuses. NOT built (a design note, never shown in the game). */
  later?: string;
}

export const SETS: Record<SetId, SetDef> = {
  // ---------------- Dawn Meadow (tier 1)
  ironRecruit: {
    id: 'ironRecruit', zone: 'meadow', grade: 'plain', classes: ['warrior'],
    pieces: ['swordIron', 'shieldWood', 'helmIron', 'armorIron', 'bootsIron', 'greatswordIron'],
    bonuses: [
      { pieces: 2, stats: { hp: 12 } },
      { pieces: 3, stats: { def: 2 } },
      { pieces: 4, stats: { hp: 18, speed: 3 } },
      { pieces: 5, stats: { atk: 1, def: 2 } },
    ],
  },
  caravanGuard: {
    id: 'caravanGuard', zone: 'meadow', grade: 'special', classes: ['warrior'],
    pieces: ['swordKnight', 'shieldTower', 'helmCaravan', 'armorCaravan', 'bootsCaravan', 'greatswordSun'],
    bonuses: [
      { pieces: 2, stats: { hp: 25, def: 2 } },
      { pieces: 3, stats: { atk: 1.5 } },
      { pieces: 4, stats: { hp: 30, def: 3 } },
      { pieces: 5, stats: { atk: 2, def: 3, speed: 4 } },
    ],
    later: "4 pieces: a shield worth 20% max HP when HP is low (once a run). 5 pieces: a sun banner pushes nearby enemies back when you are hit.",
  },
  apprentice: {
    id: 'apprentice', zone: 'meadow', grade: 'plain', classes: ['mage'],
    pieces: ['wandOak', 'spellbook', 'hatCloth', 'robeCloth', 'bootsApprentice', 'staffOak'],
    bonuses: [
      { pieces: 2, stats: { cdr: 0.015 } },
      { pieces: 3, stats: { hp: 12 } },
      { pieces: 4, stats: { cdr: 0.015, magnet: 0.1 } },
      { pieces: 5, stats: { atk: 1, hp: 10 } },
    ],
  },
  dawnSage: {
    id: 'dawnSage', zone: 'meadow', grade: 'special', classes: ['mage'],
    pieces: ['wandCrystal', 'tomeArcane', 'hatWizard', 'robeArcane', 'bootsSage', 'staffStar'],
    bonuses: [
      { pieces: 2, stats: { cdr: 0.03, hp: 10 } },
      { pieces: 3, stats: { atk: 1.5 } },
      { pieces: 4, stats: { cdr: 0.03, magnet: 0.15 } },
      { pieces: 5, stats: { atk: 2, cdr: 0.03, hp: 15 } },
    ],
    later: "4 pieces: the first spell after every cooldown fires one extra bolt. 5 pieces: a morning star falls on enemies every 20 seconds.",
  },
  meadowScout: {
    id: 'meadowScout', zone: 'meadow', grade: 'plain', classes: ['archer'],
    pieces: ['bowShort', 'quiverLeather', 'hoodLeather', 'vestScout', 'bootsScout'],
    bonuses: [
      { pieces: 2, stats: { crit: 0.01 } },
      { pieces: 3, stats: { speed: 4 } },
      { pieces: 4, stats: { crit: 0.01, magnet: 0.1 } },
      { pieces: 5, stats: { atk: 1, speed: 3 } },
    ],
  },
  sunfeather: {
    id: 'sunfeather', zone: 'meadow', grade: 'special', classes: ['archer'],
    pieces: ['bowHunter', 'quiverHunter', 'hatFeather', 'vestRanger', 'bootsRanger', 'bowFeather'],
    bonuses: [
      { pieces: 2, stats: { crit: 0.02, speed: 3 } },
      { pieces: 3, stats: { atk: 1.5 } },
      { pieces: 4, stats: { crit: 0.02, magnet: 0.15 } },
      { pieces: 5, stats: { atk: 2, crit: 0.02, speed: 5 } },
    ],
    later: "4 pieces: arrows pierce one more enemy. 5 pieces: a rain of sun feathers falls around you on a critical hit.",
  },
  meadowBandit: {
    id: 'meadowBandit', zone: 'meadow', grade: 'plain', classes: ['assassin'],
    pieces: ['daggerBandit', 'knifeParry', 'headbandBandit', 'vestBandit', 'bootsBandit'],
    bonuses: [
      { pieces: 2, stats: { crit: 0.01 } },
      { pieces: 3, stats: { speed: 4 } },
      { pieces: 4, stats: { crit: 0.015 } },
      { pieces: 5, stats: { atk: 1, speed: 3 } },
    ],
  },
  highwayman: {
    id: 'highwayman', zone: 'meadow', grade: 'special', classes: ['assassin'],
    pieces: ['daggerSteel', 'knifeThrowing', 'hoodHighway', 'vestHighway', 'bootsHighway', 'daggerShadow'],
    bonuses: [
      { pieces: 2, stats: { crit: 0.02, speed: 3 } },
      { pieces: 3, stats: { atk: 1.5 } },
      { pieces: 4, stats: { crit: 0.025, speed: 4 } },
      { pieces: 5, stats: { atk: 2, crit: 0.03, speed: 5 } },
    ],
    later: "4 pieces: the next hit after running for 2 seconds is a guaranteed critical. 5 pieces: a shadow dash cuts through enemies when HP is low.",
  },
  chapelAcolyte: {
    id: 'chapelAcolyte', zone: 'meadow', grade: 'plain', classes: ['cleric'],
    pieces: ['maceWood', 'bucklerSun', 'hoodAcolyte', 'robeLinen', 'bootsAcolyte'],
    bonuses: [
      { pieces: 2, stats: { hp: 14 } },
      { pieces: 3, stats: { def: 2 } },
      { pieces: 4, stats: { hp: 14, cdr: 0.01 } },
      { pieces: 5, stats: { atk: 1, def: 2 } },
    ],
  },
  sunriseCleric: {
    id: 'sunriseCleric', zone: 'meadow', grade: 'special', classes: ['cleric'],
    pieces: ['maceIron', 'shieldHoly', 'hoodSun', 'robeHoly', 'bootsPriest', 'hammerSun'],
    bonuses: [
      { pieces: 2, stats: { hp: 28, def: 2 } },
      { pieces: 3, stats: { cdr: 0.02 } },
      { pieces: 4, stats: { hp: 28, def: 3 } },
      { pieces: 5, stats: { atk: 2, cdr: 0.03, def: 3 } },
    ],
    later: "4 pieces: heal a little HP every 10 seconds. 5 pieces: a sunrise pulse heals and pushes enemies away when HP is low.",
  },
  wanderer: {
    id: 'wanderer', zone: 'meadow', grade: 'plain', classes: null,
    pieces: ['headbandLeather', 'tunicLeather', 'bootsLeather', 'pantsCloth', 'ringRuby'],
    bonuses: [
      { pieces: 2, stats: { hp: 8 } },
      { pieces: 3, stats: { speed: 3 } },
      { pieces: 4, stats: { hp: 10, def: 1 } },
      { pieces: 5, stats: { magnet: 0.1, crit: 0.01 } },
    ],
  },
  roadGuard: {
    id: 'roadGuard', zone: 'meadow', grade: 'plain', classes: null,
    pieces: ['greavesIron', 'ringGuardian'],
    bonuses: [
      { pieces: 2, stats: { hp: 10, def: 2 } },
    ],
  },
  banditTake: {
    id: 'banditTake', zone: 'meadow', grade: 'plain', classes: null,
    pieces: ['pantsBandit', 'ringBandit'],
    bonuses: [
      { pieces: 2, stats: { crit: 0.015, magnet: 0.1 } },
    ],
  },
  sunTraveler: {
    id: 'sunTraveler', zone: 'meadow', grade: 'special', classes: null,
    pieces: ['pantsTraveler', 'ringEmerald'],
    bonuses: [
      { pieces: 2, stats: { hp: 22, speed: 4 } },
    ],
    later: "later: a small speed burst after picking up a coin pile.",
  },
  goldenGuard: {
    id: 'goldenGuard', zone: 'meadow', grade: 'special', classes: null,
    pieces: ['greavesPlate', 'ringSun'],
    bonuses: [
      { pieces: 2, stats: { def: 4, hp: 18, atk: 1 } },
    ],
    later: "later: a golden ward that blocks the first hit of each stage.",
  },
  // ---------------- Mushroom Forest (tier 2)
  wolfHide: {
    id: 'wolfHide', zone: 'mushroom', grade: 'plain', classes: ['warrior'],
    pieces: ['swordFang', 'shieldHide', 'helmHide', 'armorHide', 'bootsHide'],
    bonuses: [
      { pieces: 2, stats: { hp: 19 } },
      { pieces: 3, stats: { def: 3 } },
      { pieces: 4, stats: { hp: 29, speed: 5 } },
      { pieces: 5, stats: { atk: 1.6, def: 3 } },
    ],
  },
  alphaWarden: {
    id: 'alphaWarden', zone: 'mushroom', grade: 'special', classes: ['warrior'],
    pieces: ['swordAlpha', 'shieldAlpha', 'helmHorned', 'armorPlate', 'bootsWarden', 'axeBattle'],
    bonuses: [
      { pieces: 2, stats: { hp: 40, def: 3 } },
      { pieces: 3, stats: { atk: 2.4 } },
      { pieces: 4, stats: { hp: 48, def: 5 } },
      { pieces: 5, stats: { atk: 3.2, def: 5, speed: 6 } },
    ],
    later: "4 pieces: a howl after killing an elite gives +20% speed for 5 seconds. 5 pieces: wolf spirits attack nearby enemies when HP is low.",
  },
  glowcap: {
    id: 'glowcap', zone: 'mushroom', grade: 'plain', classes: ['mage'],
    pieces: ['wandTwig', 'spellbookMoss', 'capMushroom', 'robeMoss', 'bootsMoss'],
    bonuses: [
      { pieces: 2, stats: { cdr: 0.02 } },
      { pieces: 3, stats: { hp: 19 } },
      { pieces: 4, stats: { cdr: 0.02, magnet: 0.13 } },
      { pieces: 5, stats: { atk: 1.6, hp: 16 } },
    ],
  },
  sporeCourt: {
    id: 'sporeCourt', zone: 'mushroom', grade: 'special', classes: ['mage'],
    pieces: ['wandSpore', 'tomeSpore', 'hatSpore', 'cloakSpore', 'bootsWind', 'staffArcane'],
    bonuses: [
      { pieces: 2, stats: { cdr: 0.039, hp: 16 } },
      { pieces: 3, stats: { atk: 2.4 } },
      { pieces: 4, stats: { cdr: 0.039, magnet: 0.195 } },
      { pieces: 5, stats: { atk: 3.2, cdr: 0.039, hp: 24 } },
    ],
    later: "4 pieces: enemies that die burst into spores that hurt nearby enemies. 5 pieces: a spore cloud slows enemies around you.",
  },
  mossTracker: {
    id: 'mossTracker', zone: 'mushroom', grade: 'plain', classes: ['archer'],
    pieces: ['bowMoss', 'quiverMoss', 'hoodMoss', 'cloakForest', 'bootsTracker'],
    bonuses: [
      { pieces: 2, stats: { crit: 0.013 } },
      { pieces: 3, stats: { speed: 6 } },
      { pieces: 4, stats: { crit: 0.013, magnet: 0.13 } },
      { pieces: 5, stats: { atk: 1.6, speed: 5 } },
    ],
  },
  moonbow: {
    id: 'moonbow', zone: 'mushroom', grade: 'special', classes: ['archer'],
    pieces: ['bowMoon', 'quiverMoon', 'hatMoon', 'vestMoon', 'bootsSwift', 'bowLong'],
    bonuses: [
      { pieces: 2, stats: { crit: 0.026, speed: 5 } },
      { pieces: 3, stats: { atk: 2.4 } },
      { pieces: 4, stats: { crit: 0.026, magnet: 0.195 } },
      { pieces: 5, stats: { atk: 3.2, crit: 0.026, speed: 8 } },
    ],
    later: "4 pieces: arrows leave a pale glow that slows enemies. 5 pieces: a moonlight volley fires when HP is low.",
  },
  batWing: {
    id: 'batWing', zone: 'mushroom', grade: 'plain', classes: ['assassin'],
    pieces: ['daggerBat', 'knifeBat', 'hoodBat', 'vestBat', 'bootsBat'],
    bonuses: [
      { pieces: 2, stats: { crit: 0.013 } },
      { pieces: 3, stats: { speed: 6 } },
      { pieces: 4, stats: { crit: 0.02 } },
      { pieces: 5, stats: { atk: 1.6, speed: 5 } },
    ],
  },
  shadowFang: {
    id: 'shadowFang', zone: 'mushroom', grade: 'special', classes: ['assassin'],
    pieces: ['daggerFang', 'knifeShadow', 'hoodShadow', 'vestShadow', 'bootsSoft', 'daggerTwin'],
    bonuses: [
      { pieces: 2, stats: { crit: 0.026, speed: 5 } },
      { pieces: 3, stats: { atk: 2.4 } },
      { pieces: 4, stats: { crit: 0.033, speed: 6 } },
      { pieces: 5, stats: { atk: 3.2, crit: 0.039, speed: 8 } },
    ],
    later: "4 pieces: critical hits leave a shadow that repeats the hit once. 5 pieces: bats circle you and bite nearby enemies.",
  },
  mossHealer: {
    id: 'mossHealer', zone: 'mushroom', grade: 'plain', classes: ['cleric'],
    pieces: ['maceMoss', 'bucklerMoss', 'hoodHealer', 'robeHealer', 'bootsHealer'],
    bonuses: [
      { pieces: 2, stats: { hp: 22 } },
      { pieces: 3, stats: { def: 3 } },
      { pieces: 4, stats: { hp: 22, cdr: 0.013 } },
      { pieces: 5, stats: { atk: 1.6, def: 3 } },
    ],
  },
  glowSaint: {
    id: 'glowSaint', zone: 'mushroom', grade: 'special', classes: ['cleric'],
    pieces: ['maceGlow', 'shieldGlow', 'circletSilver', 'robeGlow', 'bootsGlow', 'hammerHoly'],
    bonuses: [
      { pieces: 2, stats: { hp: 45, def: 3 } },
      { pieces: 3, stats: { cdr: 0.026 } },
      { pieces: 4, stats: { hp: 45, def: 5 } },
      { pieces: 5, stats: { atk: 3.2, cdr: 0.039, def: 5 } },
    ],
    later: "4 pieces: heal a little HP when a spore burst pops. 5 pieces: a glowing aura heals you and hurts enemies when HP is low.",
  },
  mossTrail: {
    id: 'mossTrail', zone: 'mushroom', grade: 'plain', classes: null,
    pieces: ['greavesMoss', 'ringSapphire'],
    bonuses: [
      { pieces: 2, stats: { hp: 26, def: 5 } },
    ],
  },
  forestRunner: {
    id: 'forestRunner', zone: 'mushroom', grade: 'plain', classes: null,
    pieces: ['pantsRanger', 'ringBat'],
    bonuses: [
      { pieces: 2, stats: { speed: 10, crit: 0.02 } },
    ],
  },
  moonlitPath: {
    id: 'moonlitPath', zone: 'mushroom', grade: 'special', classes: null,
    pieces: ['pantsSilk', 'ringMoon'],
    bonuses: [
      { pieces: 2, stats: { cdr: 0.039, hp: 48 } },
    ],
    later: "later: a short invisibility after a dodge-free minute.",
  },
  sporeBloom: {
    id: 'sporeBloom', zone: 'mushroom', grade: 'special', classes: null,
    pieces: ['pantsBlessed', 'ringSpore'],
    bonuses: [
      { pieces: 2, stats: { hp: 48, magnet: 0.26, cdr: 0.026 } },
    ],
    later: "later: items and coins are pulled in from further away when spores bloom.",
  },
  alphaPack: {
    id: 'alphaPack', zone: 'mushroom', grade: 'special', classes: null,
    pieces: ['pantsWolf', 'ringWolf'],
    bonuses: [
      { pieces: 2, stats: { crit: 0.039, speed: 10, hp: 32 } },
    ],
    later: "later: a wolf shadow runs ahead of you and bites.",
  },
};

export const SET_IDS = Object.keys(SETS) as SetId[];

export function setNameKey(id: SetId): string {
  return `set.${id}`;
}

export function isSetId(value: unknown): value is SetId {
  return typeof value === 'string' && value in SETS;
}

/** Pieces to wear at once for the biggest bonus (a great weapon takes two slots, so a set can list one more piece than this). */
export function setMax(id: SetId): number {
  const bonuses = SETS[id].bonuses;
  return bonuses[bonuses.length - 1].pieces;
}
