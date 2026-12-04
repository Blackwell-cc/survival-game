/**
 * Active skills. Each one fires on its own cooldown; the sim decides how from `kind`.
 * Damage is the hero's ATK × `power` (power 1.2 = 120% of ATK), so class stats and gear scale every skill.
 * Numbers are prototype values: tune them from playtests, not from theory.
 */
export type SkillKind = 'arc' | 'nova' | 'projectile' | 'aura' | 'orbit' | 'chain' | 'meteor' | 'buff' | 'dash' | 'shield' | 'blink';

export type SkillId =
  // Warrior
  | 'broadSlash'
  | 'whirlSlash'
  | 'shieldBash'
  | 'swordWave'
  | 'warCry'
  | 'charge'
  | 'groundSlam'
  | 'bladeOrbit'
  | 'skyBlades'
  // Mage
  | 'magicBolt'
  | 'fireball'
  | 'frostRing'
  | 'chainLightning'
  | 'meteor'
  | 'manaShield'
  | 'blink'
  | 'iceLance'
  | 'thunderStorm';

export interface SkillDef {
  id: SkillId;
  kind: SkillKind;
  /** Seconds between uses (for an aura: between damage ticks). */
  cooldown: number;
  /** Damage as a multiple of ATK. */
  power: number;
  /** Reach in world pixels: arc/nova/aura radius, orbit distance from the hero, projectile hit radius, first-target range for chains, dash hit radius, blink blast radius. */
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
  /** Fraction of speed monsters lose (frost aura, blink blast, ice lance). */
  slow?: number;
  /** Seconds monsters stand stunned. */
  stun?: number;
  /** Chain: max distance between jumps. */
  chainRange?: number;
  /** Meteor: warning time before impact. */
  delay?: number;
  /** Buff, dash and shield: seconds it lasts. */
  duration?: number;
  buffDamage?: number;
  buffSpeed?: number;
  /** Dash and blink: how far the hero travels. */
  distance?: number;
  /** Shield: damage it soaks up, as a share of max HP. */
  shield?: number;
  /**
   * Movement skills (dash, blink): when skills fire on their own, they wait until the hero is
   * surrounded, so they don't fling the hero around for no reason.
   */
  mobility?: boolean;
}

export const MAX_SKILL_LEVEL = 5;

export const SKILLS: Record<SkillId, SkillDef> = {
  // Warrior
  broadSlash: { id: 'broadSlash', kind: 'arc', cooldown: 0.9, power: 1.0, radius: 56, spread: 140, count: 1, countEvery: 3, knockback: 70 },
  whirlSlash: { id: 'whirlSlash', kind: 'nova', cooldown: 1.7, power: 1.35, radius: 66, knockback: 140 },
  shieldBash: { id: 'shieldBash', kind: 'arc', cooldown: 2.2, power: 1.2, radius: 62, spread: 80, count: 1, knockback: 320 },
  swordWave: {
    id: 'swordWave', kind: 'projectile', cooldown: 1.9, power: 1.1, radius: 16, aim: 'facing',
    speed: 280, life: 0.9, pierce: 99, count: 1, countEvery: 2, knockback: 80,
  },
  warCry: { id: 'warCry', kind: 'buff', cooldown: 9, power: 0, radius: 90, duration: 3.5, buffDamage: 0.4, buffSpeed: 0.2 },
  charge: {
    id: 'charge', kind: 'dash', cooldown: 6, power: 1.6, radius: 26, distance: 150, duration: 0.22, knockback: 320, mobility: true,
  },
  groundSlam: { id: 'groundSlam', kind: 'nova', cooldown: 5.5, power: 2.0, radius: 84, knockback: 60, stun: 1.0 },
  // Swords circle the hero all the time; `cooldown` is the time between hits (like an aura).
  bladeOrbit: { id: 'bladeOrbit', kind: 'orbit', cooldown: 0.3, power: 0.55, radius: 58, count: 2, countEvery: 2, knockback: 60 },
  skyBlades: { id: 'skyBlades', kind: 'meteor', cooldown: 4.2, power: 2.6, radius: 46, count: 2, countEvery: 1, delay: 0.6, knockback: 120 },
  // Mage
  magicBolt: {
    id: 'magicBolt', kind: 'projectile', cooldown: 0.75, power: 0.8, radius: 6, aim: 'nearest',
    speed: 340, life: 1.3, pierce: 0, count: 1, countEvery: 2, knockback: 30,
  },
  fireball: {
    id: 'fireball', kind: 'projectile', cooldown: 1.2, power: 1.2, radius: 8, aim: 'nearest',
    speed: 260, life: 1.6, pierce: 0, splash: 38, count: 1, countEvery: 2, knockback: 70,
  },
  frostRing: { id: 'frostRing', kind: 'aura', cooldown: 0.5, power: 0.35, radius: 72, slow: 0.4 },
  chainLightning: { id: 'chainLightning', kind: 'chain', cooldown: 2.0, power: 1.5, radius: 240, count: 3, countEvery: 1, chainRange: 110 },
  meteor: { id: 'meteor', kind: 'meteor', cooldown: 3.6, power: 3.3, radius: 58, count: 1, countEvery: 2, delay: 0.7, knockback: 160 },
  manaShield: { id: 'manaShield', kind: 'shield', cooldown: 12, power: 0, radius: 70, duration: 5, shield: 0.3 },
  blink: { id: 'blink', kind: 'blink', cooldown: 7, power: 1.4, radius: 70, distance: 160, slow: 0.5, mobility: true },
  iceLance: {
    id: 'iceLance', kind: 'projectile', cooldown: 1.6, power: 1.5, radius: 10, aim: 'nearest',
    speed: 420, life: 1.1, pierce: 99, count: 1, countEvery: 2, knockback: 40, slow: 0.5,
  },
  thunderStorm: { id: 'thunderStorm', kind: 'meteor', cooldown: 3.0, power: 1.7, radius: 36, count: 3, countEvery: 1, delay: 0.35, knockback: 40 },
};

/** Numbers that change with skill level, so every system reads them the same way. */
export interface SkillLevelStats {
  power: number;
  cooldown: number;
  radius: number;
  count: number;
}

export function skillStats(def: SkillDef, level: number): SkillLevelStats {
  const step = level - 1;
  return {
    power: def.power * (1 + 0.25 * step),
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
