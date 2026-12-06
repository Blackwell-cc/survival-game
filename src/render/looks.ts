import type { ClassId } from '../data/classes';
import type { HeroAnim } from '../data/heroAnchors';
import { MINI_BOSS_IDS, MONSTERS, MONSTER_SIZE, type MiniBossId, type MonsterId } from '../data/monsters';
import type { SkillId } from '../data/skills';
import type { MonsterSheetKey, SheetKey } from './assets';
import type { SoundId } from './sfx';

/**
 * How game things look on screen. Kept out of src/data so the rules stay drawing-free.
 */
export interface HeroLook {
  /** Texture and animation keys (the same key for both), made by registerHeroLook (src/render/heroTextures.ts). */
  idle: string;
  run: string;
  /** Plays once when the hero swings, shoots or strikes with a skill. */
  attack: string;
  /** Plays once when the hero casts a spell, a buff or a shield (HERO5). */
  cast: string;
  /** Shown for a moment when the hero is hit. */
  hurt: string;
  /** Plays once when the hero falls, then holds its last frame (HERO5). */
  death: string;
  tint: number | null;
  /** Drawn at this scale: 1 for 64 px frames, 0.5 for the 128 and 192 px frames (src/render/assets.ts heroSheetScale). */
  scale: number;
  /** Origin Y that stands the lowest foot pixel on the sprite's position. */
  originY: number;
  /** World px from the feet to the top of the head or hat when standing: labels and bars go above it. */
  height: number;
}

/** A class's own sheets as the Boot scene loads them: what every character look of the class is drawn from. */
export const CLASS_LOOK: Record<ClassId, Record<HeroAnim, SheetKey>> = {
  warrior: {
    idle: 'heroWarriorIdle',
    run: 'heroWarriorRun',
    attack: 'heroWarriorAttack',
    cast: 'heroWarriorCast',
    hurt: 'heroWarriorHurt',
    death: 'heroWarriorDeath',
  },
  mage: { idle: 'heroMageIdle', run: 'heroMageRun', attack: 'heroMageAttack', cast: 'heroMageCast', hurt: 'heroMageHurt', death: 'heroMageDeath' },
};

/**
 * A monster's sprite sheet: `key` loops its `frames` at `fps` while it moves. Bosses with a jump use
 * `jump` (frame 0 crouch, frame 1 in the air) during their windup and leap.
 * Map 2's sheets (Codex N3, public/assets/mon_*_2f.png) are plain string keys loaded by BootScene from
 * FOREST_SHEETS (src/render/forestAssets.ts); `cast` and `hover` are only used by them.
 */
export interface MonsterLook {
  key: MonsterSheetKey | string;
  frames: number;
  fps: number;
  /** Origin Y that stands the body's lowest pixel ("แถวพื้น" in the art prompt) on the ground. */
  originY: number;
  jump?: MonsterSheetKey;
  /** Sheet shown while the boss casts a spell (the Mushroom Queen). */
  cast?: string;
  /** The picture the boss entrance shows (the first frame of `key` when left out). */
  portrait?: { key: string; frame: number };
  /** Drawn this many px above the foot point: bats fly, the shadow stays on the ground. */
  hover?: number;
  /** Drawing size times the monster's own scale: the prologue guards' 256 px cells are drawn at half size, not MONSTER_SIZE. */
  scale?: number;
  /** Standing still (the prologue guards): this sheet loops at `fps` instead of the walk. */
  idle?: string;
  /** The attack sheet (the prologue guards, 4 frames): frames 0–1 while winding up or aiming, 2–3 as the blow or shot goes. */
  attack?: string;
}

/** The prologue guards (Codex N54, docs/art-previews/n54-minions-runtime.json): 256 px cells, ground at row 224, drawn at half size. */
function lairLook(name: string, fps: number): MonsterLook {
  return {
    key: `mon_lair_${name}_move_4f`, frames: 4, fps, originY: 224 / 256, scale: 0.5 / MONSTER_SIZE,
    idle: `mon_lair_${name}_idle_2f`, attack: `mon_lair_${name}_attack_4f`,
  };
}

const BASE_LOOK: Record<Exclude<MonsterId, MiniBossId>, MonsterLook> = {
  slimeGreen: { key: 'slimeGreenMove', frames: 2, fps: 4, originY: 46 / 48 },
  slimePoison: { key: 'slimePoisonMove', frames: 2, fps: 4, originY: 46 / 48 },
  // Code-drawn stand-ins (recoloured green slime, src/render/slimeArt.ts) until Codex's painted sheets land (art/prompts/50-slime-family-motion.md).
  slimeSticky: { key: 'mon_slime_sticky_move_2f', frames: 2, fps: 3.5, originY: 46 / 48 },
  slimeBoom: { key: 'mon_slime_boom_move_2f', frames: 2, fps: 5, originY: 46 / 48 },
  kingSlime: { key: 'bossSlimeKingMove', frames: 2, fps: 2.5, originY: 155 / 160, jump: 'bossSlimeKingJump' },
  // Map 2. originY = (lowest painted row + 1) / cell: mushroom 45/48, bat 40/48, wolf 58/64, queen 154/160.
  mushroom: { key: 'mon_mushroom_move_2f', frames: 2, fps: 3.5, originY: 46 / 48 },
  bat: { key: 'mon_bat_move_2f', frames: 2, fps: 9, originY: 41 / 48, hover: 16 },
  wolf: { key: 'mon_wolf_move_2f', frames: 2, fps: 6, originY: 59 / 64 },
  mushroomQueen: { key: 'boss_mushroom_queen_move_2f', frames: 2, fps: 2.5, originY: 155 / 160, cast: 'boss_mushroom_queen_cast_2f' },
  // Zone 1 bandit: 64 px cells, feet on row 56 (art/prompts/19-zone1-bandits-caravan.md); a code-drawn stand-in until the PNG lands (src/render/zoneArt.ts).
  bandit: { key: 'mon_bandit_move_2f', frames: 2, fps: 7, originY: 57 / 64 },
  // The bandit archer: same cells as the bandit; frame 0 walks with the bow lowered, frame 1 has it raised (shown while aiming, see RunScene.drawEnemies).
  banditArcher: { key: 'mon_bandit_archer_move_2f', frames: 1, fps: 7, originY: 57 / 64 },
  // The Bandit Chief: 160 px cells, feet on row 154; his club-up / club-down sheet is `cast` (frame 0 winding up, frame 1 after the slam).
  banditChief: { key: 'boss_bandit_chief_move_2f', frames: 2, fps: 3, originY: 155 / 160, cast: 'boss_bandit_chief_attack_2f' },
  // The Wolf Alpha: 160 px cells, feet on row 154; the howl sheet is `cast` (frame 0 crouched, frame 1 howling) and the entrance shows the howl. Stand-in drawn from the wolf until Codex's N15 files land (src/render/zoneArt.ts).
  wolfAlpha: { key: 'boss_wolf_alpha_move_2f', frames: 2, fps: 5, originY: 155 / 160, cast: 'boss_wolf_alpha_howl_2f', portrait: { key: 'boss_wolf_alpha_howl_2f', frame: 1 } },
  lairAxe: lairLook('axe', 8),
  lairBrute: lairLook('brute', 6),
  lairCaster: lairLook('caster', 7),
  lairMounted: lairLook('mounted', 9),
};

/** The painted sheet of a stage boss: `boss_<id in snake case>_move_2f` (320x160: two 160 px cells, feet on row 154). */
export function miniBossSheetKey(id: MiniBossId): string {
  return `boss_${id.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)}_move_2f`;
}

/** A stage boss is drawn from its own 160 px sheet (a stand-in made from its base monster until the painted file lands, src/render/zoneArt.ts). */
const MINI_LOOK = Object.fromEntries(
  MINI_BOSS_IDS.map((id) => {
    const base = BASE_LOOK[MONSTERS[id].mini?.base as Exclude<MonsterId, MiniBossId>];
    const look: MonsterLook = { key: miniBossSheetKey(id as MiniBossId), frames: 2, fps: Math.max(2.5, base.fps * 0.6), originY: 155 / 160, hover: base.hover ? base.hover * 2 : undefined };
    return [id, look];
  }),
) as Record<MiniBossId, MonsterLook>;

export const MONSTER_LOOK: Record<MonsterId, MonsterLook> = { ...BASE_LOOK, ...MINI_LOOK };

/** Icon on the run progress bar (code-drawn in textures.ts). The boss shows a crown. */
const BASE_ICON: Record<Exclude<MonsterId, MiniBossId>, string> = {
  slimeGreen: 'tex-icon-slime-green',
  slimePoison: 'tex-icon-slime-poison',
  slimeSticky: 'tex-icon-slime-sticky',
  slimeBoom: 'tex-icon-slime-boom',
  kingSlime: 'tex-icon-crown',
  mushroom: 'tex-icon-mushroom',
  bat: 'tex-icon-bat',
  wolf: 'tex-icon-wolf',
  mushroomQueen: 'tex-icon-crown',
  bandit: 'tex-icon-bandit',
  banditArcher: 'tex-icon-bandit',
  banditChief: 'tex-icon-crown',
  wolfAlpha: 'tex-icon-crown',
  lairAxe: 'tex-icon-bandit',
  lairBrute: 'tex-icon-bandit',
  lairCaster: 'tex-icon-bandit',
  lairMounted: 'tex-icon-wolf',
};

/** Every stage boss wears the crown on the progress bar. */
export const MONSTER_ICON: Record<MonsterId, string> = {
  ...BASE_ICON,
  ...(Object.fromEntries(MINI_BOSS_IDS.map((id) => [id, 'tex-icon-crown'])) as Record<MiniBossId, string>),
};

/** Droplet colours when a monster pops (first one also tints its flash). */
const BASE_SPLASH: Record<Exclude<MonsterId, MiniBossId>, number[]> = {
  slimeGreen: [0x7ee05a, 0x4fbf3a, 0xc8f7b0],
  slimePoison: [0xb070e0, 0x8040b0, 0xe3c2ff],
  slimeSticky: [0x4fc9c4, 0x23808f, 0xc6fff6],
  slimeBoom: [0xff8a3d, 0xffd23a, 0xfff0c0],
  kingSlime: [0x7ee05a, 0xffd34d, 0xffffff],
  mushroom: [0xd8534a, 0xf5e6c8, 0x9a3a3a],
  bat: [0x6a4a8a, 0x3a2a5a, 0xb59ad6],
  wolf: [0x9a9aa8, 0x6a6a78, 0xd8d8e0],
  mushroomQueen: [0xe05a9a, 0xffd34d, 0xb48cff],
  bandit: [0x6a8a4a, 0xc9a06a, 0x8a5a3a],
  banditArcher: [0xc9a06a, 0xd8534a, 0x8a5a3a],
  banditChief: [0xb8503a, 0xffd34d, 0x8a5a3a],
  wolfAlpha: [0x9a9aa8, 0xffd23a, 0xd8d8e0],
  // The guards break up into violet-gold light, no blood (all ages).
  lairAxe: [0xb06ad8, 0xffd34d, 0x5a3a7a],
  lairBrute: [0x8a5ab4, 0xe8a04a, 0x4a2a5a],
  lairCaster: [0xc86ae0, 0xff9a4a, 0x6a3a8a],
  lairMounted: [0xa070d0, 0xffd34d, 0x5a3a6a],
};

/** A stage boss pops like the monster it is a big copy of. */
export const MONSTER_SPLASH: Record<MonsterId, number[]> = {
  ...BASE_SPLASH,
  ...(Object.fromEntries(MINI_BOSS_IDS.map((id) => [id, BASE_SPLASH[MONSTERS[id].mini?.base as Exclude<MonsterId, MiniBossId>]])) as Record<MiniBossId, number[]>),
};

/** Multiply tint that marks an elite. */
export const ELITE_TINT = 0xffc86b;

export const SKILL_COLOR: Record<SkillId, number> = {
  broadSlash: 0xf3e2b3,
  whirlSlash: 0xffffff,
  shieldBash: 0xffd166,
  swordWave: 0xbfe9ff,
  warCry: 0xff8a5c,
  charge: 0xffb36b,
  groundSlam: 0xd9a86c,
  bladeOrbit: 0xdfe8f2,
  skyBlades: 0xffe9a8,
  magicBolt: 0xb9c8ff,
  fireball: 0xff8a3d,
  frostRing: 0x9fe3ff,
  chainLightning: 0xfff27a,
  meteor: 0xff6a3d,
  manaShield: 0x8fb8ff,
  blink: 0xc9b6ff,
  iceLance: 0xbff0ff,
  thunderStorm: 0xfff27a,
};

/** Sound when a skill goes off (null: silent, e.g. meteors and Ground Slam sound when they land). */
export const SKILL_SOUND: Record<SkillId, SoundId | null> = {
  broadSlash: 'swing',
  whirlSlash: 'swing',
  shieldBash: 'bash',
  swordWave: 'wave',
  warCry: 'shout',
  charge: 'dash',
  groundSlam: null,
  bladeOrbit: null,
  skyBlades: null,
  magicBolt: 'bolt',
  fireball: 'whoosh',
  frostRing: null,
  chainLightning: 'zap',
  meteor: null,
  manaShield: 'shield',
  blink: 'blink',
  iceLance: 'wave',
  thunderStorm: null,
};
