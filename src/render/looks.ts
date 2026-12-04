import type { ClassId } from '../data/classes';
import type { MonsterId } from '../data/monsters';
import type { SkillId } from '../data/skills';
import type { SheetKey } from './assets';
import type { SoundId } from './sfx';

/**
 * How game things look on screen. Kept out of src/data so the rules stay drawing-free.
 */
export interface HeroLook {
  idle: SheetKey;
  run: SheetKey;
  tint: number | null;
}

export const CLASS_LOOK: Record<ClassId, HeroLook> = {
  warrior: { idle: 'heroWarriorIdle', run: 'heroWarriorRun', tint: null },
  mage: { idle: 'heroMageIdle', run: 'heroMageRun', tint: null },
};

/** Texture key of each monster (map 2's are sprite sheets: see FOREST_MONSTER_VIEW in forestAssets.ts for their frames). */
export const MONSTER_LOOK: Record<MonsterId, string> = {
  slimeGreen: 'slimeGreen',
  slimePoison: 'slimePoison',
  kingSlime: 'bossSlimeKing',
  mushroom: 'mon_mushroom_move_2f',
  bat: 'mon_bat_move_2f',
  wolf: 'mon_wolf_move_2f',
  mushroomQueen: 'boss_mushroom_queen_move_2f',
};

/** Icon on the run progress bar (code-drawn in textures.ts). The boss shows a crown. */
export const MONSTER_ICON: Record<MonsterId, string> = {
  slimeGreen: 'tex-icon-slime-green',
  slimePoison: 'tex-icon-slime-poison',
  kingSlime: 'tex-icon-crown',
  mushroom: 'tex-icon-mushroom',
  bat: 'tex-icon-bat',
  wolf: 'tex-icon-wolf',
  mushroomQueen: 'tex-icon-crown',
};

/** Droplet colours when a monster pops (first one also tints its flash). */
export const MONSTER_SPLASH: Record<MonsterId, number[]> = {
  slimeGreen: [0x7ee05a, 0x4fbf3a, 0xc8f7b0],
  slimePoison: [0xb070e0, 0x8040b0, 0xe3c2ff],
  kingSlime: [0x7ee05a, 0xffd34d, 0xffffff],
  mushroom: [0xd8534a, 0xf5e6c8, 0x9a3a3a],
  bat: [0x6a4a8a, 0x3a2a5a, 0xb59ad6],
  wolf: [0x9a9aa8, 0x6a6a78, 0xd8d8e0],
  mushroomQueen: [0xe05a9a, 0xffd34d, 0xb48cff],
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
  magicBolt: 0xb9c8ff,
  fireball: 0xff8a3d,
  frostRing: 0x9fe3ff,
  chainLightning: 0xfff27a,
  meteor: 0xff6a3d,
  manaShield: 0x8fb8ff,
  blink: 0xc9b6ff,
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
  magicBolt: 'bolt',
  fireball: 'whoosh',
  frostRing: null,
  chainLightning: 'zap',
  meteor: null,
  manaShield: 'shield',
  blink: 'blink',
};
