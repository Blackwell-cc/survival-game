export type MonsterId =
  | 'slimeGreen'
  | 'slimePoison'
  | 'kingSlime'
  // Map 2, Mushroom Forest (docs/03-stages-monsters.md)
  | 'mushroom'
  | 'bat'
  | 'wolf'
  | 'mushroomQueen'
  // Zone 1 (docs/03-stages-monsters.md): bandits, their archers and their boss.
  | 'bandit'
  | 'banditArcher'
  | 'banditChief'
  // Zone 2 (mushroom forest) stage 5 boss: the pack leader (src/sim/alpha.ts).
  | 'wolfAlpha';

/**
 * Special moves a monster has besides walking at the hero (src/sim/behaviour.ts runs them).
 * - bat: flies over obstacles and swings its heading left and right (`wobble` radians, `rate` swings a second).
 * - wolf: when the hero is within `range` it stops and crouches for `windup` seconds (a red lane shows where it will
 *   go), dashes along that lane at `lungeSpeed` for `lungeTime`, then catches its breath for `recover` seconds;
 *   `cooldown` seconds pass before it can lunge again.
 * - archer (src/sim/archer.ts): keeps its distance (walks up to `hold` px, backs off under `near` px), and when the hero is
 *   within `range` stands still for `windup` seconds with its bow raised (a thin red line shows the shot), then looses an arrow
 *   that flies `arrowSpeed` px/s for up to `arrowLife` seconds; after `recover` seconds it waits `cooldown` before the next.
 */
export type MonsterAi =
  | { kind: 'bat'; wobble: number; rate: number }
  | { kind: 'wolf'; range: number; windup: number; lungeSpeed: number; lungeTime: number; recover: number; cooldown: number }
  | { kind: 'archer'; hold: number; near: number; range: number; windup: number; recover: number; cooldown: number; arrowSpeed: number; arrowLife: number }
  /** Bandit: in a raid stage it runs to a crate and flees with it at `fleeSpeed` times its speed (src/sim/objectives.ts); elsewhere it just chases. */
  | { kind: 'raider'; fleeSpeed: number };

/** A cloud or puddle a monster leaves where it dies. */
export interface MonsterPuddle {
  radius: number;
  /** Damage per second to a hero standing in it (0 for a harmless cloud). */
  dps: number;
  life: number;
  /** Share of the hero's speed taken away while inside (the mushroom's spore cloud). */
  slow?: number;
  /** How it is drawn. Plain puddles are drawn by RunScene, spore clouds by src/render/forestFx.ts. */
  kind?: 'poison' | 'spore';
}

export interface MonsterDef {
  id: MonsterId;
  /** HP at minute 0; the stage scales it up over time. */
  hp: number;
  speed: number;
  /** Damage per touch (the hero then has a short moment of safety). */
  damage: number;
  /** Body radius in world pixels, for touching and being hit. */
  radius: number;
  /** EXP gem value dropped on death. */
  xp: number;
  /** 0 = flies back from every hit, 1 = never moves. */
  knockResist: number;
  /** Leaves a puddle or cloud on death. */
  puddle?: MonsterPuddle;
  boss?: boolean;
  ai?: MonsterAi;
  /** Arrives in groups: `min`..`max` at once, spread over `spread` px. */
  pack?: { min: number; max: number; spread: number };
  /** At most this many alive at once: the stage's ordinary spawns pick something else while it is full (archers: the screen never fills with arrows). */
  maxAlive?: number;
}

export const MONSTERS: Record<MonsterId, MonsterDef> = {
  // ---- map 1: Slime Field (a level 1 hero)
  slimeGreen: { id: 'slimeGreen', hp: 10, speed: 46, damage: 7, radius: 12, xp: 1, knockResist: 0 },
  slimePoison: {
    id: 'slimePoison', hp: 17, speed: 52, damage: 9, radius: 12, xp: 2, knockResist: 0,
    puddle: { radius: 24, dps: 10, life: 2.5 },
  },
  kingSlime: { id: 'kingSlime', hp: 2600, speed: 42, damage: 18, radius: 50, xp: 60, knockResist: 1, boss: true },

  // ---- map 2: Mushroom Forest (a level 10+ hero: about 5× the HP and 1.7× the damage of a slime)
  // Slow and tanky; bursts into a spore cloud that drags the hero down for a few seconds.
  mushroom: {
    id: 'mushroom', hp: 30, speed: 29, damage: 6, radius: 16, xp: 4, knockResist: 0.45,
    puddle: { radius: 54, dps: 0, life: 3.5, slow: 0.45, kind: 'spore' },
  },
  // Small, fast, flies over trees and rocks, never in a straight line.
  bat: {
    id: 'bat', hp: 16, speed: 104, damage: 5, radius: 10, xp: 3, knockResist: 0.1,
    ai: { kind: 'bat', wobble: 0.95, rate: 0.9 },
  },
  // Comes in packs of 3–5; each one crouches and lunges along a telegraphed lane.
  wolf: {
    id: 'wolf', hp: 30, speed: 62, damage: 8, radius: 18, xp: 5, knockResist: 0.3,
    ai: { kind: 'wolf', range: 250, windup: 0.6, lungeSpeed: 400, lungeTime: 0.42, recover: 0.7, cooldown: 3.4 },
    pack: { min: 3, max: 5, spread: 90 },
  },
  // ---- zone 1: bandits (a level 1–10 hero). Raiders run for the camp's crates; in other stages they chase like slimes.
  bandit: {
    id: 'bandit', hp: 30, speed: 76, damage: 8, radius: 13, xp: 3, knockResist: 0.1,
    ai: { kind: 'raider', fleeSpeed: 1.0 },
  },
  // Keeps its distance and shoots a slow arrow (damage = its own `damage`, scaled by the stage like every monster) the hero can sidestep.
  banditArcher: {
    id: 'banditArcher', hp: 22, speed: 58, damage: 7, radius: 12, xp: 4, knockResist: 0.1, maxAlive: 4,
    ai: { kind: 'archer', hold: 250, near: 150, range: 340, windup: 0.9, recover: 0.5, cooldown: 2.8, arrowSpeed: 165, arrowLife: 2.4 },
  },
  // Boss of meadow stage 10 (src/sim/chief.ts). hp is scaled up per stage (bossHpMul in src/data/zones.ts).
  banditChief: { id: 'banditChief', hp: 2600, speed: 40, damage: 20, radius: 46, xp: 140, knockResist: 1, boss: true },
  // Boss of mushroom stage 5 (src/sim/alpha.ts). hp is scaled up per stage (bossHpMul in src/data/zones.ts).
  wolfAlpha: { id: 'wolfAlpha', hp: 2400, speed: 48, damage: 18, radius: 42, xp: 160, knockResist: 1, boss: true },
  mushroomQueen: { id: 'mushroomQueen', hp: 6000, speed: 34, damage: 22, radius: 52, xp: 220, knockResist: 1, boss: true },
};

/** How an elite differs from the normal monster it is built from. */
export const ELITE = { hp: 14, damage: 1.6, speed: 0.85, scale: 1.7, xp: 12, knockResist: 0.7 };

export function monsterNameKey(id: MonsterId): string {
  return `monster.${id}`;
}
