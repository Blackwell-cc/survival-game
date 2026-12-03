/**
 * Active skills. Each one fires on its own cooldown; the sim decides how from `kind`.
 * Numbers are prototype values: tune them from playtests, not from theory.
 */
export type SkillKind = 'arc' | 'nova' | 'projectile' | 'aura' | 'chain' | 'meteor' | 'buff';

export type SkillId =
  | 'woodSword'
  | 'stoneThrow'
  | 'whirlSlash'
  | 'shieldBash'
  | 'warCry'
  | 'swordWave'
  | 'fireball'
  | 'frostRing'
  | 'chainLightning'
  | 'meteor';

export interface SkillDef {
  id: SkillId;
  kind: SkillKind;
  /** Seconds between uses (for an aura: between damage ticks). */
  cooldown: number;
  damage: number;
  /** Reach in world pixels: arc/nova/aura radius, projectile hit radius, first-target range for chains. */
  radius: number;
  /** Starting number of arcs, projectiles, chain jumps or meteors. */
  count?: number;
  /** One extra count every this many skill levels (e.g. 2 means +1 at Lv3 and Lv5). */
  countEvery?: number;
  /** Arc width in degrees. */
  spread?: number;
  /** Projectiles: aim at the nearest monster, or straight ahead where the hero faces. */
  aim?: 'nearest' | 'facing';
  speed?: number;
  /** Projectile lifetime in seconds. */
  life?: number;
  /** How many extra monsters a projectile passes through. */
  pierce?: number;
  /** Explosion radius when a projectile hits. */
  splash?: number;
  knockback?: number;
  /** Aura: fraction of speed monsters lose while inside. */
  slow?: number;
  /** Chain: max distance between jumps. */
  chainRange?: number;
  /** Meteor: warning time before impact. */
  delay?: number;
  /** Buff: seconds it lasts, and the bonuses it gives. */
  duration?: number;
  buffDamage?: number;
  buffSpeed?: number;
}

export const MAX_SKILL_LEVEL = 5;

export const SKILLS: Record<SkillId, SkillDef> = {
  // Novice
  woodSword: { id: 'woodSword', kind: 'arc', cooldown: 1.0, damage: 10, radius: 52, spread: 130, count: 1, countEvery: 3, knockback: 60 },
  stoneThrow: {
    id: 'stoneThrow', kind: 'projectile', cooldown: 1.3, damage: 8, radius: 7, aim: 'nearest',
    speed: 300, life: 1.4, pierce: 0, count: 1, countEvery: 2, knockback: 40,
  },
  // Warrior
  whirlSlash: { id: 'whirlSlash', kind: 'nova', cooldown: 1.7, damage: 16, radius: 66, knockback: 140 },
  shieldBash: { id: 'shieldBash', kind: 'arc', cooldown: 2.2, damage: 14, radius: 62, spread: 80, count: 1, knockback: 320 },
  warCry: { id: 'warCry', kind: 'buff', cooldown: 9, damage: 0, radius: 90, duration: 3.5, buffDamage: 0.4, buffSpeed: 0.2 },
  swordWave: {
    id: 'swordWave', kind: 'projectile', cooldown: 1.9, damage: 13, radius: 16, aim: 'facing',
    speed: 280, life: 0.9, pierce: 99, count: 1, countEvery: 2, knockback: 80,
  },
  // Mage
  fireball: {
    id: 'fireball', kind: 'projectile', cooldown: 1.2, damage: 14, radius: 8, aim: 'nearest',
    speed: 260, life: 1.6, pierce: 0, splash: 38, count: 1, countEvery: 2, knockback: 70,
  },
  frostRing: { id: 'frostRing', kind: 'aura', cooldown: 0.5, damage: 4, radius: 72, slow: 0.4 },
  chainLightning: { id: 'chainLightning', kind: 'chain', cooldown: 2.0, damage: 18, radius: 240, count: 3, countEvery: 1, chainRange: 110 },
  meteor: { id: 'meteor', kind: 'meteor', cooldown: 3.6, damage: 40, radius: 58, count: 1, countEvery: 2, delay: 0.7, knockback: 160 },
};

/** Numbers that change with skill level, so every system reads them the same way. */
export interface SkillLevelStats {
  damage: number;
  cooldown: number;
  radius: number;
  count: number;
}

export function skillStats(def: SkillDef, level: number): SkillLevelStats {
  const step = level - 1;
  return {
    damage: def.damage * (1 + 0.25 * step),
    cooldown: def.cooldown * (1 - 0.05 * step),
    radius: def.radius * (1 + 0.08 * step),
    count: (def.count ?? 1) + (def.countEvery ? Math.floor(step / def.countEvery) : 0),
  };
}

export function skillNameKey(id: SkillId): string {
  return `skill.${id}.name`;
}

export function skillDescKey(id: SkillId): string {
  return `skill.${id}.desc`;
}
