import type { SkillId } from './skills';

export type ClassId = 'warrior' | 'mage';

export interface ClassDef {
  id: ClassId;
  maxHp: number;
  /** World pixels per second. */
  speed: number;
  /** Flat damage taken off every monster hit (never below 1). */
  armor: number;
  damageMul: number;
  cooldownMul: number;
  areaMul: number;
  /** Skill granted when the hero becomes this class. */
  starter: SkillId;
  /** New skills this class can learn on level-up (owned skills can always level up). */
  pool: SkillId[];
}

export const CLASSES: Record<ClassId, ClassDef> = {
  warrior: {
    id: 'warrior', maxHp: 150, speed: 112, armor: 2, damageMul: 1.1, cooldownMul: 1, areaMul: 1,
    starter: 'whirlSlash', pool: ['whirlSlash', 'shieldBash', 'warCry', 'swordWave'],
  },
  mage: {
    id: 'mage', maxHp: 95, speed: 118, armor: 0, damageMul: 1, cooldownMul: 0.9, areaMul: 1.1,
    starter: 'fireball', pool: ['fireball', 'frostRing', 'chainLightning', 'meteor'],
  },
};

export function classNameKey(id: ClassId): string {
  return `class.${id}.name`;
}

export function classDescKey(id: ClassId): string {
  return `class.${id}.desc`;
}
