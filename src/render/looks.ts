import type { ClassId } from '../data/classes';
import type { MonsterId } from '../data/monsters';
import type { SkillId } from '../data/skills';
import type { SpriteKey } from './assets';
import type { SoundId } from './sfx';

export const CLASS_LOOK = {
  warrior: { idle: 'warriorIdle', run: 'warriorRun' },
  mage: { idle: 'mageIdle', run: 'mageRun' },
} as const satisfies Record<ClassId, { idle: keyof typeof import('./assets').HERO_SHEETS; run: keyof typeof import('./assets').HERO_SHEETS }>;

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
