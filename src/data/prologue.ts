import type { ClassId } from './classes';
import type { FullStats } from './gear';
import { MUSHROOM_FOREST_MAP } from './maps';
import type { SkillId } from './skills';
import type { StageDef } from './stages';

/**
 * The prologue's playable part (C20, docs/08-story.md scene 1 "ปากทางรังมังกร"): the player's class as the level 99 Hero of
 * Legend (Codex N54 legendary bodies, every skill at its top level with the legend effects) breaking through the dragon's
 * guards at the lair gate. The dragon fight (scenes 3–5) waits for Codex's dragon sheets; until then the run ends at the
 * gate with the dragon waking. It pays no EXP, coins or loot and never touches the character's save.
 *
 * The lair arena art (owner's choice "arena A", a burned town square) is not made yet, so the gate is played on the
 * mushroom forest's dim map.
 */

/** How long the gate fight lasts, in seconds (the story's "ปากทางและหีบ 40 วิ" stretched a little so every guard shows up). */
export const PROLOGUE_SECONDS = 75;
export const PROLOGUE_CHAR_LEVEL = 99;

/**
 * The legend's skills: the basic attack plus the five slots (the run has five), all at the top level. Picked for the
 * biggest show; the rest (Warrior: shield bash, war cry, charge · Mage: mana shield, blink, ice lance) have their legend
 * art too and wait for the legend chest of scene 2.
 */
export const PROLOGUE_SKILLS: Record<ClassId, readonly SkillId[]> = {
  warrior: ['broadSlash', 'whirlSlash', 'swordWave', 'groundSlam', 'bladeOrbit', 'skyBlades'],
  mage: ['magicBolt', 'fireball', 'frostRing', 'chainLightning', 'meteor', 'thunderStorm'],
};

/**
 * The legend's own gear, in place of the character's (which never comes along): a level 99 hero in legendary kit
 * should wade through the gate guards, so mostly DEF and HP. Without it the 2026-12-06 browser run left the
 * Warrior at 142/444 HP, and the Mage (DEF 0, less HP) would fall.
 */
export const PROLOGUE_GEAR: FullStats = { hp: 250, atk: 0, def: 140, speed: 0, crit: 0.1, cdr: 0, magnet: 0 };
export const PROLOGUE_POTIONS = 3;

/** What being the Hero of Legend changes in the sim (src/sim/world.ts `legend`, src/sim/frostOrbit.ts). */
export interface LegendBoost {
  /**
   * The legend's number scale: the hero's ATK and HP and the guards' HP and damage are all multiplied by it, so the fight
   * plays exactly as at scale 1 but every number is a level-99 number (owner 2026-12-06: "at the top level damage is
   * not in the tens any more, it is hundreds of thousands or millions"). At ×3000 a top-level bolt hits for about
   * 220,000, a meteor for about 700,000 and a meteor crit for over a million.
   */
  numbers: number;
  /** On top of that, every hit is this much harder and every skill this much wider (owner: "more damage, wider"). */
  damage: number;
  area: number;
  /** Frost Orbit as a spinning saw ("กงจักร"): this many times faster and wider, its shards never break, and each
   * monster can be cut again after `frostRehit` seconds. */
  frostSpin: number;
  frostReach: number;
  frostRehit: number;
  /**
   * Extras for single skills on top of `damage` and `area` (owner 2026-12-06, round 3: the Warrior "still loses HP; his
   * skills need more power and must be much wider"): power and radius multiplied, cooldown multiplied, more of them.
   */
  skills: Partial<Record<SkillId, LegendSkillBoost>>;
  /** Whirl Slash's max form spins this many more times after its echo, each wider: a whirlwind, not one turn. */
  whirlSpins: number;
  /** Spinning Blades circle this many times faster. */
  orbitSpin: number;
}

export interface LegendSkillBoost {
  power?: number;
  radius?: number;
  cooldown?: number;
  count?: number;
  /** Shots fly this much faster and live this much longer (Sword Wave: right out to the screen edge and back). */
  speed?: number;
  life?: number;
}

export const LEGEND_BOOST: LegendBoost = {
  numbers: 3000,
  damage: 1.5,
  area: 1.45,
  frostSpin: 4,
  frostReach: 1.5,
  frostRehit: 0.25,
  skills: {
    // Broad Slash's thrown wave and Sword Wave fly out to the edge of the screen and (Sword Wave) back (owner
    // 2026-12-06: "they go a short way; I want one throw to fly to the edge of the screen, over the top").
    broadSlash: { power: 1.6, radius: 1.3, speed: 2.2, life: 1.8 },
    whirlSlash: { power: 1.5, radius: 1.3, cooldown: 0.6 },
    swordWave: { power: 1.6, radius: 2.2, count: 2, speed: 2.4, life: 2 },
    groundSlam: { power: 1.6, radius: 1.35, cooldown: 0.7 },
    bladeOrbit: { power: 1.8, radius: 1.15, count: 2 },
    skyBlades: { power: 1.6, radius: 1.35, cooldown: 0.6, count: 4 },
  },
  whirlSpins: 3,
  orbitSpin: 1.8,
};

/** Lines that float up during the fight (docs/08 scene 1), by second. */
export const PROLOGUE_LINES: readonly { at: number; key: string }[] = [
  { at: 1.5, key: 'story.prologue.kla1' },
  { at: 5, key: 'story.prologue.hero1' },
  { at: 22, key: 'story.prologue.captain' },
  { at: 34, key: 'story.prologue.riders' },
  { at: 58, key: 'story.prologue.kla2' },
];

export const PROLOGUE_STAGE: StageDef = {
  id: 'mushroomForest',
  nameKey: 'story.prologue.stage',
  theme: 'survive',
  noBoss: true,
  winAt: PROLOGUE_SECONDS,
  bossAt: PROLOGUE_SECONDS,
  boss: 'lairBrute',
  // Only the rare top-tier legend gem drops (owner 2026-12-06: "a gem of the last tier, another colour, a bit rare"),
  // and picking it up fills the bar without a level-up card: the legend has nothing left to learn.
  gemChance: 0.025,
  legendGems: true,
  noLevelUps: true,
  // No chests or crates: their reward cards would stop the show (the legend chest is scene 2).
  noProps: true,
  // The legend's number scale (LEGEND_BOOST.numbers) on the guards' side too.
  monsterHpMul: LEGEND_BOOST.numbers,
  monsterDmgMul: LEGEND_BOOST.numbers,
  spawnRate: [
    [0, 5],
    [15, 7],
    [30, 9],
    [50, 12],
    [PROLOGUE_SECONDS, 14],
  ],
  mix: [
    { from: 0, weights: { lairAxe: 1 } },
    { from: 10, weights: { lairAxe: 4, lairCaster: 1.2 } },
    { from: 20, weights: { lairAxe: 4, lairCaster: 1.4, lairBrute: 0.8 } },
    { from: 32, weights: { lairAxe: 4, lairCaster: 1.4, lairBrute: 1, lairMounted: 1.2 } },
  ],
  hpPerMinute: 0,
  events: [
    // Guards already closing in on every side when the player gets control (C18: something to hit in the first seconds).
    { at: 0.5, kind: 'ring', monster: 'lairAxe', count: 16, near: 0.6 },
    { at: 20, kind: 'elite', monster: 'lairBrute' },
    { at: 33, kind: 'ring', monster: 'lairMounted', count: 8 },
    { at: 48, kind: 'ring', monster: 'lairAxe', count: 30 },
    { at: 55, kind: 'elite', monster: 'lairMounted', count: 2 },
    { at: 64, kind: 'ring', monster: 'lairBrute', count: 8 },
  ],
  swarms: [
    { from: 46, to: 60, rateMul: 1.8 },
  ],
  maxMonsters: 260,
  map: MUSHROOM_FOREST_MAP,
};
