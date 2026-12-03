import type { ClassId } from '../data/classes';
import type { MonsterId } from '../data/monsters';
import type { SkillId } from '../data/skills';
import type { SpriteKey } from './assets';
import type { SoundId } from './sfx';

/**
 * How game things look on screen. Kept out of src/data so the rules stay drawing-free.
 * The Mage has no art yet, so it borrows the Novice sprite with a blue tint until Codex delivers.
 */
export const CLASS_LOOK: Record<ClassId, { texture: SpriteKey; tint: number | null }> = {
  novice: { texture: 'heroNovice', tint: null },
  warrior: { texture: 'heroWarrior', tint: null },
  mage: { texture: 'heroNovice', tint: 0x9fb4ff },
};

export const MONSTER_LOOK: Record<MonsterId, SpriteKey> = {
  slimeGreen: 'slimeGreen',
  slimePoison: 'slimePoison',
  kingSlime: 'bossSlimeKing',
};

/** Multiply tint that marks an elite. */
export const ELITE_TINT = 0xffc86b;

export const SKILL_COLOR: Record<SkillId, number> = {
  woodSword: 0xf3e2b3,
  stoneThrow: 0xcfc8c0,
  whirlSlash: 0xffffff,
  shieldBash: 0xffd166,
  warCry: 0xff8a5c,
  swordWave: 0xbfe9ff,
  fireball: 0xff8a3d,
  frostRing: 0x9fe3ff,
  chainLightning: 0xfff27a,
  meteor: 0xff6a3d,
};

/** Sound when a skill goes off (null: silent, e.g. meteors only sound when they land). */
export const SKILL_SOUND: Record<SkillId, SoundId | null> = {
  woodSword: 'swing',
  stoneThrow: 'throw',
  whirlSlash: 'swing',
  shieldBash: 'bash',
  warCry: 'shout',
  swordWave: 'wave',
  fireball: 'whoosh',
  frostRing: null,
  chainLightning: 'zap',
  meteor: null,
};
