import type { ClassId } from '../data/classes';
import type { MonsterId } from '../data/monsters';
import type { SkillId } from '../data/skills';
import type { MonsterSheetKey, SheetKey, SpriteKey } from './assets';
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

/**
 * A monster's sprite sheet: `key` loops its `frames` at `fps` while it moves. Bosses with a jump use
 * `jump` (frame 0 crouch, frame 1 in the air) during their windup and leap.
 */
export interface MonsterLook {
  key: MonsterSheetKey | SpriteKey;
  frames: number;
  fps: number;
  /** Origin Y that stands the body's lowest pixel ("แถวพื้น" in the art prompt) on the ground. */
  originY: number;
  jump?: MonsterSheetKey;
}

export const MONSTER_LOOK: Record<MonsterId, MonsterLook> = {
  slimeGreen: { key: 'slimeGreenMove', frames: 2, fps: 4, originY: 46 / 48 },
  slimePoison: { key: 'slimePoisonMove', frames: 2, fps: 4, originY: 46 / 48 },
  kingSlime: { key: 'bossSlimeKingMove', frames: 2, fps: 2.5, originY: 155 / 160, jump: 'bossSlimeKingJump' },
};

/** Icon on the run progress bar (code-drawn in textures.ts). The boss shows a crown. */
export const MONSTER_ICON: Record<MonsterId, string> = {
  slimeGreen: 'tex-icon-slime-green',
  slimePoison: 'tex-icon-slime-poison',
  kingSlime: 'tex-icon-crown',
};

/** Droplet colours when a monster pops (first one also tints its flash). */
export const MONSTER_SPLASH: Record<MonsterId, number[]> = {
  slimeGreen: [0x7ee05a, 0x4fbf3a, 0xc8f7b0],
  slimePoison: [0xb070e0, 0x8040b0, 0xe3c2ff],
  kingSlime: [0x7ee05a, 0xffd34d, 0xffffff],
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
