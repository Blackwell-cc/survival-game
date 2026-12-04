import type { SkillId } from './skills';

/** First classes in the prototype. Archer, Assassin and Cleric come later (docs/02-classes.md). */
export type ClassId = 'warrior' | 'mage';

export const CLASS_IDS: readonly ClassId[] = ['warrior', 'mage'];

export interface ClassDef {
  id: ClassId;
  maxHp: number;
  /** Every hit deals ATK × the skill's power. */
  atk: number;
  /** Damage taken is cut by DEF / (DEF + 100). */
  def: number;
  /** World pixels per second. */
  speed: number;
  /** Chance (0..1) that a hit is a critical. */
  crit: number;
  /** Share (0..1) taken off every cooldown. */
  cdr: number;
  /** Class perk: knockback and skill-area multipliers. */
  knockbackMul: number;
  areaMul: number;
  /** Basic attack: always on, takes no skill slot, can be levelled up. */
  basic: SkillId;
  /** The class's skill set and the character level that unlocks each skill. */
  skills: { id: SkillId; unlock: number }[];
}

/** Every character level adds this share of the class's base HP and ATK. */
export const HP_PER_CHAR_LEVEL = 0.02;
export const ATK_PER_CHAR_LEVEL = 0.01;
export const CRIT_MULTIPLIER = 1.5;

export const CLASSES: Record<ClassId, ClassDef> = {
  warrior: {
    id: 'warrior', maxHp: 150, atk: 12, def: 20, speed: 110, crit: 0.05, cdr: 0, knockbackMul: 1.25, areaMul: 1,
    basic: 'broadSlash',
    skills: [
      { id: 'whirlSlash', unlock: 1 },
      { id: 'shieldBash', unlock: 1 },
      { id: 'swordWave', unlock: 1 },
      { id: 'warCry', unlock: 2 },
      { id: 'charge', unlock: 4 },
      { id: 'groundSlam', unlock: 6 },
      { id: 'bladeOrbit', unlock: 8 },
      { id: 'skyBlades', unlock: 10 },
    ],
  },
  mage: {
    id: 'mage', maxHp: 90, atk: 12, def: 0, speed: 118, crit: 0.05, cdr: 0.1, knockbackMul: 1, areaMul: 1.1,
    basic: 'magicBolt',
    skills: [
      { id: 'fireball', unlock: 1 },
      { id: 'frostRing', unlock: 1 },
      { id: 'chainLightning', unlock: 1 },
      { id: 'meteor', unlock: 2 },
      { id: 'manaShield', unlock: 4 },
      { id: 'blink', unlock: 6 },
      { id: 'iceLance', unlock: 8 },
      { id: 'thunderStorm', unlock: 10 },
    ],
  },
};

/** Class skills a character of this level has unlocked, in skill-set order. */
export function unlockedSkills(classId: ClassId, charLevel: number): SkillId[] {
  return CLASSES[classId].skills.filter((s) => s.unlock <= charLevel).map((s) => s.id);
}

export function isClassId(value: unknown): value is ClassId {
  return typeof value === 'string' && (CLASS_IDS as readonly string[]).includes(value);
}

export function classNameKey(id: ClassId): string {
  return `class.${id}.name`;
}

export function classDescKey(id: ClassId): string {
  return `class.${id}.desc`;
}
