import type { SkillId } from './skills';

export type ClassId = 'novice' | 'warrior' | 'mage';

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
  /** Classes this one can change into. */
  next: ClassId[];
}

/** In-run level at which the Novice picks a first class (prototype rule; phase 2 moves this to Job Lv). */
export const CLASS_CHANGE_LEVEL = 5;

export const CLASSES: Record<ClassId, ClassDef> = {
  novice: {
    id: 'novice', maxHp: 100, speed: 115, armor: 0, damageMul: 1, cooldownMul: 1, areaMul: 1,
    starter: 'woodSword', pool: ['woodSword', 'stoneThrow'], next: ['warrior', 'mage'],
  },
  warrior: {
    id: 'warrior', maxHp: 150, speed: 112, armor: 2, damageMul: 1.1, cooldownMul: 1, areaMul: 1,
    starter: 'whirlSlash', pool: ['whirlSlash', 'shieldBash', 'warCry', 'swordWave'], next: [],
  },
  mage: {
    id: 'mage', maxHp: 95, speed: 118, armor: 0, damageMul: 1, cooldownMul: 0.9, areaMul: 1.1,
    starter: 'fireball', pool: ['fireball', 'frostRing', 'chainLightning', 'meteor'], next: [],
  },
};

export function classNameKey(id: ClassId): string {
  return `class.${id}.name`;
}

export function classDescKey(id: ClassId): string {
  return `class.${id}.desc`;
}
