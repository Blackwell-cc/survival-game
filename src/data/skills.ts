/**
 * Active skills. Each one fires on its own cooldown; the sim decides how from `kind`.
 * Damage is the hero's ATK × `power` (power 1.2 = 120% of ATK), so class stats and gear scale every skill.
 * Numbers are prototype values: tune them from playtests, not from theory.
 */
export type SkillKind = 'arc' | 'nova' | 'projectile' | 'orbit' | 'shards' | 'chain' | 'meteor' | 'buff' | 'dash' | 'shield' | 'blink';

/** Skills that work all the time on their own (no button to press in manual mode): Spinning Blades, and Frost Orbit at its top level. */
export function isAlwaysOn(kind: SkillKind, level: number): boolean {
  return kind === 'orbit' || (kind === 'shards' && level >= MAX_SKILL_LEVEL);
}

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
  /** Seconds between uses (Spinning Blades: between damage ticks; Frost Orbit: from one window to the next, below its top level). */
  cooldown: number;
  /** Share of the cooldown each level after the first takes off; left out = 0.05. */
  cooldownStep?: number;
  /** Damage as a multiple of ATK. */
  power: number;
  /** Reach in world pixels: arc/nova radius, orbit distance from the hero (Frost Orbit: its inner ring), projectile hit radius, first-target range for chains, dash hit radius, blink blast radius. */
  radius: number;
  /** Starting number of arcs, projectiles, chain jumps or meteors. */
  count?: number;
  /** One extra count every this many skill levels (e.g. 2 means +1 at Lv3 and Lv5). */
  countEvery?: number;
  /** The count at each level (index 0 = Lv1), instead of `count` + `countEvery`. */
  counts?: readonly number[];
  /** Frost Orbit at its top level: a second, outer ring of this many shards turning the other way. */
  outerCount?: number;
  /** Frost Orbit at its top level: seconds a monster stays frozen when an inner lance hits it. */
  freeze?: number;
  /** Frost Orbit: seconds between two calls of its broken shards (during a window, and all the time at the top level). */
  recall?: number;
  /** Arc width in degrees. */
  spread?: number;
  /** Projectiles: aim at the nearest monster, or straight ahead where the hero faces. */
  aim?: 'nearest' | 'facing';
  speed?: number;
  /** Projectile lifetime in seconds. */
  life?: number;
  /** How many extra monsters a projectile passes through. */
  pierce?: number;
  /** Explosion radius when a projectile hits (Frost Orbit: when a shard breaks). */
  splash?: number;
  knockback?: number;
  /** Fraction of speed monsters lose (Frost Orbit, blink blast, ice lance). */
  slow?: number;
  /** Seconds monsters stand stunned. */
  stun?: number;
  /** Chain: max distance between jumps. */
  chainRange?: number;
  /** Meteor: warning time before impact. */
  delay?: number;
  /** Buff, dash and shield: seconds it lasts. Frost Orbit: how long one window lasts at Lv1. */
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
  // Owner 2026-12-06: the basic attack fired too often at level 1. It now fires every 0.9 s instead of 0.68 s (mage
  // cooldown cut included) but each bolt hits harder, and each level takes 6% off the wait (not 5%): 2 bolts from level 3,
  // 3 bolts every 0.68 s at level 5. Waiting 1 s with 115% bolts made the tutorial stages 2-3 clearly harder in the bot
  // (88/81% -> 63/56% wins): early slimes die in one hit, so fewer shots means fewer kills however hard they hit.
  magicBolt: {
    id: 'magicBolt', kind: 'projectile', cooldown: 1.0, cooldownStep: 0.06, power: 1.05, radius: 6, aim: 'nearest',
    speed: 340, life: 1.3, pierce: 0, count: 1, countEvery: 2, knockback: 30,
  },
  fireball: {
    id: 'fireball', kind: 'projectile', cooldown: 1.2, power: 1.2, radius: 8, aim: 'nearest',
    speed: 260, life: 1.6, pierce: 0, splash: 38, count: 1, countEvery: 2, knockback: 70,
  },
  // Frost Orbit (owner 2026-12-05, docs/02): ice shards circle the hero like bullets; a shard that touches a monster
  // hurts and slows it and breaks in a small burst (`splash`). Below the top level it comes for `duration` seconds every `cooldown`
  // (owner 2026-12-06: always on was too strong); the broken ones are called back every `recall` (src/sim/frostOrbit.ts).
  frostRing: {
    id: 'frostRing', kind: 'shards', cooldown: 9, duration: 4, recall: 1.1, power: 1.1, radius: 60, counts: [3, 4, 6, 7, 8], outerCount: 10, splash: 24, slow: 0.4, freeze: 0.6,
  },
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

/**
 * What each skill gains at its top level, its max form (owner 2026-12-06, playtest round 8: "at level 5 a skill should get
 * something new and satisfying"; examples: a bolt that pierces and bounces off the screen edges, a fireball that bursts
 * in a ring, lightning that stuns). Frost Orbit's max form is in its own fields above. Powers are shares of the skill's
 * own hit, radii shares of its radius unless they are pixels, times in seconds. Rules: src/sim/skills.ts and
 * src/sim/world.ts; card text: skill.<id>.max in src/i18n.
 */
export const MAX_FORM = {
  /** Passes through this many more monsters, bounces off the screen edges this many times, flies this much longer. */
  magicBolt: { pierce: 2, bounces: 2, life: 1.2 },
  /** After the blast a ring of fire this many times the blast's radius burns the monsters outside it. */
  fireball: { ringRadius: 2.4, ringPower: 0.6 },
  /** Jumps to this many more monsters, and every monster it hits stands paralysed. */
  chainLightning: { jumps: 2, stun: 0.7 },
  /** The meteor breaks into fragments that land around the impact a moment later. */
  meteor: { shards: 4, power: 0.45, radius: 0.55, spread: 1.4, delay: 0.3 },
  /** When the shield breaks or runs out it bursts: damage as a multiple of ATK, radius in pixels. */
  manaShield: { power: 3, radius: 120, knockback: 260 },
  /** The frost blast also goes off where the hero lands, at this share of its damage. */
  blink: { landing: 1 },
  /** Every monster the lance passes through is frozen. */
  iceLance: { freeze: 0.8 },
  /** Each bolt arcs on to this many monsters within range. */
  thunderStorm: { arcs: 2, range: 100, power: 0.5 },
  /** Every swing also throws a short sword wave that passes through monsters. */
  broadSlash: { power: 0.6, speed: 320, life: 0.45, radius: 16 },
  /** A second spin after a short delay, wider. */
  whirlSlash: { delay: 0.22, radius: 1.45, power: 0.8 },
  /** Every monster it hits is stunned. */
  shieldBash: { stun: 1.2 },
  /** The waves turn back toward the hero once this share of their flight is left, and can hit everything again. */
  swordWave: { returnAt: 0.5 },
  /** The shout heals this share of max HP and throws monsters this many times further. */
  warCry: { heal: 0.1, push: 1.8 },
  /** The charge ends in a shockwave round the hero (radius in pixels, power a share of the charge's hit). */
  charge: { radius: 85, power: 1, knockback: 260 },
  /** An aftershock after a short delay, wider. */
  groundSlam: { delay: 0.4, radius: 1.5, power: 0.7 },
  /** The ring of swords swings out to this much wider and back, once every period seconds. */
  bladeOrbit: { reach: 0.8, period: 2.4 },
  /** Falling swords stun what they hit. */
  skyBlades: { stun: 0.7 },
} as const;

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
    cooldown: def.cooldown * (1 - (def.cooldownStep ?? 0.05) * step),
    radius: def.radius * (1 + 0.08 * step),
    count: def.counts
      ? def.counts[Math.min(step, def.counts.length - 1)]
      : (def.count ?? 1) + (def.countEvery ? Math.floor(step / def.countEvery) : 0),
  };
}

export function skillNameKey(id: SkillId): string {
  return `skill.${id}.name`;
}

export function skillDescKey(id: SkillId): string {
  return `skill.${id}.desc`;
}

/** What the skill gains at its top level (max form), for the Lv 5 card (src/sim/maxForm.ts has the rules). */
export function skillMaxKey(id: SkillId): string {
  return `skill.${id}.max`;
}
