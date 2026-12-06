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
  // No EXP gems: a level-up card would stop the show, and the legend has nothing left to learn.
  gemChance: 0,
  // No chests or crates either: their reward cards would stop the show too (the legend chest is scene 2).
  noProps: true,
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
