/** The stage bosses (src/sim/miniboss.ts): the boss every other zone stage ends with, a big recoloured copy of one of that stage's monsters. */
export type MiniBossId =
  // Meadow stages 1 2 3 4 6 7 8 9
  | 'bigSlime' | 'toxicSlime' | 'wardenSlime' | 'gluttonSlime' | 'bristleWolf' | 'banditCaptain' | 'banditAmbusher' | 'banditBrute'
  // Mushroom forest stages 1 2 3 4 6 7 8 9
  | 'elderMushroom' | 'batMatriarch' | 'sporekeeper' | 'glowGuardian' | 'shadowWolf' | 'nightwing' | 'packmaster' | 'giantMushroom';

export type MonsterId =
  | 'slimeGreen'
  | 'slimePoison'
  // The slime family's later members (docs/03-stages-monsters.md "ครอบครัวสไลม์"): sticky goo and the one that blows up.
  | 'slimeSticky'
  | 'slimeBoom'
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
  | 'wolfAlpha'
  // The prologue (C20, docs/08-story.md scene 1): the dragon's guards at the lair gate, Codex N54 (art/prompts/61).
  | 'lairAxe'
  | 'lairBrute'
  | 'lairCaster'
  | 'lairMounted'
  | MiniBossId;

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
  | { kind: 'raider'; fleeSpeed: number }
  /** A slime: moves in hops and may have one attack (src/sim/slime.ts). */
  | { kind: 'slime'; hop: SlimeHop; attack?: SlimeAttack };

/**
 * How a slime hops (src/sim/slime.ts): one hop takes `period` seconds; it spends the share `air` of that in the air, where it
 * moves fast, and the rest squashed on the ground, where it creeps at `creep` times its speed (on average it still walks at its
 * `speed`, so the fewer it creeps the faster it flies). `lift` is how high the drawing rises at the top of a hop, in px at scale 1
 * (looks only: a slime in the air still touches).
 */
export interface SlimeHop {
  period: number;
  air: number;
  creep: number;
  lift: number;
}

/**
 * A slime's attack (src/sim/slime.ts), each with a tell the player can read:
 * - bump: within `range` px it squashes down for `windup` s, then leaps at the hero at `leapSpeed` px/s for `leapTime` s,
 *   wobbles `recover` s and waits `cooldown` s. The leap hurts by touch, like any monster.
 * - spit: between `near` and `range` px it stops and puffs up for `windup` s, then lobs a glob at where the hero stands. The
 *   landing spot is marked while it flies; it splashes `splash` px for `damage` × its touch damage and leaves `puddle`.
 * - boom: within `range` px it stops, swells and flashes for `fuse` s (a red circle shows the reach), then bursts: `damage` ×
 *   its touch damage to a hero within `radius` px. It gives no EXP when it bursts by itself; killed first, it just pops.
 */
export type SlimeAttack =
  | { kind: 'bump'; range: number; windup: number; leapSpeed: number; leapTime: number; recover: number; cooldown: number }
  | { kind: 'spit'; near: number; range: number; windup: number; recover: number; cooldown: number; splash: number; damage: number; puddle: MonsterPuddle }
  | { kind: 'boom'; range: number; fuse: number; radius: number; damage: number };

/** A cloud or puddle a monster leaves where it dies (or where a spat glob lands). */
export interface MonsterPuddle {
  radius: number;
  /** Damage per second to a hero standing in it (0 for a harmless cloud). */
  dps: number;
  life: number;
  /** Share of the hero's speed taken away while inside (the mushroom's spore cloud, slime goo). */
  slow?: number;
  /**
   * How it is drawn. Spore clouds and the Queen's poison by src/render/forestFx.ts; the slimes' purple `toxic` pools, teal sticky
   * `goo` and the King's green `slime` goo by src/render/slimeFx.ts; plain puddles (left out) by RunScene.
   */
  kind?: PuddleKind;
}

export type PuddleKind = 'poison' | 'spore' | 'toxic' | 'goo' | 'slime';

/**
 * Every small slime hops like this unless it says otherwise; bosses hop slower and higher. Small hops are low and short since the
 * owner's playtest 2026-12-05 ("the slimes jump too high and too far for a new player"): lift 9 → 5, and a little more time on the ground.
 */
const HOP_SMALL: SlimeHop = { period: 0.66, air: 0.64, creep: 0.5, lift: 5 };
const HOP_BOSS: SlimeHop = { period: 1.05, air: 0.6, creep: 0.5, lift: 14 };
const SLIME_BOSS: MonsterAi = { kind: 'slime', hop: HOP_BOSS };

/**
 * What a stage boss does (src/sim/miniboss.ts). It stomps after the hero like every boss and, every few seconds, stops to wind up
 * one of its moves (slam, call, charge, rain: at least two each), each with a warning the player can see. Painted art for it is `boss_<id>_move_2f` (320x160: two 160 px cells, feet on
 * row 154); until that file exists `base`'s sheet drawn `scale` times as big and tinted stands in (src/render/zoneArt.ts).
 */
export interface MiniBossDef {
  /** The ordinary monster this is a bigger copy of. */
  base: MonsterId;
  /** How many times bigger the stand-in is drawn than `base` (the hit radius of the def is set to match). */
  scale: number;
  /** Multiply tint of the stand-in (null = the base's own colours). */
  tint: number | null;
  /** Stomp: a warning circle in front of it, then everyone inside takes `damage` times its touch damage. Only starts when the hero is within `start` px. */
  slam?: { radius: number; damage: number; start: number };
  /** Shout: circles mark the ground, then `count` (min, max) of `monster` at 60% HP jump out; below half HP it calls one or two more. */
  call?: { monster: MonsterId; count: readonly [number, number] };
  /** Charge: circles mark a lane through where the hero stands, then it dashes down it at `speed` px/s; `damage` times its touch damage. */
  charge?: { speed: number; damage: number };
  /**
   * Rain: `count` circles of `radius` mark the ground round the hero (one right under them; two more below half HP), then each
   * bursts for `damage` times its touch damage, leaving `puddle` behind when set (goo, poison, spores; none for a volley of arrows).
   */
  rain?: { count: number; radius: number; damage: number; puddle?: { kind: PuddleKind; dps: number; life: number; slow?: number } };
  /** Look of its blasts. */
  blast: 'slime' | 'steel';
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
  /** A stage boss (the boss flag is set too): its moves and its stand-in art. */
  mini?: MiniBossDef;
  /** At most this many alive at once: the stage's ordinary spawns pick something else while it is full (archers: the screen never fills with arrows). */
  maxAlive?: number;
}

export const MONSTERS: Record<MonsterId, MonsterDef> = {
  // ---- map 1: Slime Field (a level 1 hero). The slime family (docs/03-stages-monsters.md "ครอบครัวสไลม์"): every one hops, and
  // each later one brings a new attack: green bumps, poison spits, sticky leaves goo that slows, boom blows up.
  slimeGreen: {
    id: 'slimeGreen', hp: 10, speed: 46, damage: 7, radius: 12, xp: 1, knockResist: 0,
    ai: { kind: 'slime', hop: HOP_SMALL, attack: { kind: 'bump', range: 50, windup: 0.45, leapSpeed: 160, leapTime: 0.2, recover: 0.45, cooldown: 3.5 } },
  },
  slimePoison: {
    id: 'slimePoison', hp: 17, speed: 44, damage: 9, radius: 12, xp: 2, knockResist: 0,
    puddle: { radius: 24, dps: 10, life: 2.5, kind: 'toxic' },
    ai: {
      kind: 'slime', hop: { period: 0.72, air: 0.64, creep: 0.5, lift: 5 },
      attack: {
        kind: 'spit', near: 80, range: 220, windup: 0.8, recover: 0.5, cooldown: 5.5, splash: 24, damage: 0.7,
        puddle: { radius: 20, dps: 6, life: 1.8, kind: 'toxic' },
      },
    },
  },
  // Slow and chewy; bursts into teal goo that drags at the hero's feet.
  slimeSticky: {
    id: 'slimeSticky', hp: 26, speed: 38, damage: 8, radius: 13, xp: 2, knockResist: 0.25,
    puddle: { radius: 28, dps: 0, life: 2.8, slow: 0.35, kind: 'goo' },
    ai: { kind: 'slime', hop: { period: 0.9, air: 0.6, creep: 0.4, lift: 4 }, attack: { kind: 'bump', range: 46, windup: 0.55, leapSpeed: 160, leapTime: 0.26, recover: 0.5, cooldown: 4 } },
  },
  // Quick and jittery; runs up and blows itself up. Few at a time.
  slimeBoom: {
    id: 'slimeBoom', hp: 14, speed: 60, damage: 8, radius: 12, xp: 3, knockResist: 0, maxAlive: 6,
    ai: { kind: 'slime', hop: { period: 0.5, air: 0.66, creep: 0.5, lift: 5 }, attack: { kind: 'boom', range: 46, fuse: 1, radius: 58, damage: 2.2 } },
  },
  kingSlime: { id: 'kingSlime', hp: 2600, speed: 42, damage: 18, radius: 50, xp: 60, knockResist: 1, boss: true, ai: { kind: 'slime', hop: { period: 1.15, air: 0.6, creep: 0.5, lift: 18 } } },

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
  // ---- the prologue (src/data/prologue.ts): the dragon's guards against a level 99 legend with every skill at its top level.
  // Many and quick to fall (owner 2026-12-06: ordinary monsters clear without much trouble, the boss is the real fight), but each
  // one hits like it means it. Numbers are a first pass, measured with the bot (docs/03 "บทนำ").
  // Axe berserker: the bulk of the horde, lunges along a telegraphed lane like a wolf.
  lairAxe: {
    id: 'lairAxe', hp: 60, speed: 74, damage: 14, radius: 19, xp: 6, knockResist: 0.2,
    ai: { kind: 'wolf', range: 210, windup: 0.5, lungeSpeed: 380, lungeTime: 0.34, recover: 0.6, cooldown: 3 },
    pack: { min: 2, max: 4, spread: 80 },
  },
  // Heavy brute: slow, soaks up hits, a long windup before a short heavy rush.
  lairBrute: {
    id: 'lairBrute', hp: 260, speed: 48, damage: 26, radius: 31, xp: 24, knockResist: 0.75,
    ai: { kind: 'wolf', range: 150, windup: 0.85, lungeSpeed: 300, lungeTime: 0.32, recover: 0.9, cooldown: 3.6 },
  },
  // Hooded caster: keeps back and throws a slow fire bolt the hero can sidestep (the archer's rules, src/sim/archer.ts).
  lairCaster: {
    id: 'lairCaster', hp: 45, speed: 60, damage: 16, radius: 17, xp: 6, knockResist: 0.1, maxAlive: 8,
    ai: { kind: 'archer', hold: 260, near: 160, range: 360, windup: 0.8, recover: 0.5, cooldown: 2.6, arrowSpeed: 190, arrowLife: 2.4 },
  },
  // Mounted knight: rides in from far off and charges a long lane.
  lairMounted: {
    id: 'lairMounted', hp: 180, speed: 92, damage: 22, radius: 30, xp: 16, knockResist: 0.6, maxAlive: 10,
    ai: { kind: 'wolf', range: 330, windup: 0.7, lungeSpeed: 520, lungeTime: 0.5, recover: 0.8, cooldown: 3.4 },
  },
  mushroomQueen: { id: 'mushroomQueen', hp: 6000, speed: 34, damage: 22, radius: 52, xp: 220, knockResist: 1, boss: true },

  // ---- stage bosses (src/sim/miniboss.ts). hp is the base; each stage scales it (bossHpMul and the stage's monsterHpMul in src/data/zones.ts).
  // Meadow
  bigSlime: {
    id: 'bigSlime', hp: 280, speed: 40, damage: 16, radius: 40, xp: 30, knockResist: 1, boss: true, ai: SLIME_BOSS,
    mini: { base: 'slimeGreen', scale: 3.4, tint: null, rain: { count: 3, radius: 34, damage: 1, puddle: { kind: 'goo', dps: 0, life: 3, slow: 0.35 } }, blast: 'slime', slam: { radius: 88, damage: 1.7, start: 190 } },
  },
  toxicSlime: {
    id: 'toxicSlime', hp: 360, speed: 42, damage: 19, radius: 40, xp: 36, knockResist: 1, boss: true, ai: SLIME_BOSS,
    puddle: { radius: 80, dps: 12, life: 3.5, kind: 'toxic' },
    mini: { base: 'slimePoison', scale: 3.4, tint: null, rain: { count: 4, radius: 34, damage: 1, puddle: { kind: 'toxic', dps: 10, life: 3 } }, blast: 'slime', slam: { radius: 92, damage: 1.6, start: 190 }, call: { monster: 'slimePoison', count: [3, 4] } },
  },
  wardenSlime: {
    id: 'wardenSlime', hp: 440, speed: 40, damage: 18, radius: 38, xp: 40, knockResist: 1, boss: true, ai: SLIME_BOSS,
    mini: { base: 'slimeGreen', scale: 3.2, tint: 0x8fb4ff, slam: { radius: 88, damage: 1.6, start: 190 }, charge: { speed: 380, damage: 1.4 }, blast: 'slime', call: { monster: 'slimeGreen', count: [4, 6] } },
  },
  gluttonSlime: {
    id: 'gluttonSlime', hp: 560, speed: 36, damage: 21, radius: 43, xp: 46, knockResist: 1, boss: true, ai: SLIME_BOSS,
    mini: { base: 'slimePoison', scale: 3.6, tint: 0xffb872, rain: { count: 4, radius: 38, damage: 1.1, puddle: { kind: 'goo', dps: 0, life: 3, slow: 0.35 } }, blast: 'slime', slam: { radius: 105, damage: 1.7, start: 210 }, call: { monster: 'slimeGreen', count: [4, 5] } },
  },
  bristleWolf: {
    id: 'bristleWolf', hp: 520, speed: 56, damage: 22, radius: 41, xp: 50, knockResist: 1, boss: true,
    mini: { base: 'wolf', scale: 2.3, tint: 0xc4c4dc, charge: { speed: 460, damage: 1.4 }, blast: 'steel', slam: { radius: 96, damage: 1.6, start: 210 }, call: { monster: 'wolf', count: [2, 3] } },
  },
  banditCaptain: {
    id: 'banditCaptain', hp: 640, speed: 52, damage: 24, radius: 34, xp: 56, knockResist: 1, boss: true,
    mini: { base: 'bandit', scale: 2.6, tint: 0xff9d8a, charge: { speed: 430, damage: 1.4 }, blast: 'steel', slam: { radius: 92, damage: 1.7, start: 200 }, call: { monster: 'bandit', count: [3, 4] } },
  },
  banditAmbusher: {
    id: 'banditAmbusher', hp: 600, speed: 46, damage: 24, radius: 29, xp: 60, knockResist: 1, boss: true,
    mini: { base: 'banditArcher', scale: 2.4, tint: 0xffe69a, rain: { count: 5, radius: 30, damage: 1 }, blast: 'steel', slam: { radius: 84, damage: 1.5, start: 190 }, call: { monster: 'banditArcher', count: [2, 3] } },
  },
  banditBrute: {
    id: 'banditBrute', hp: 820, speed: 46, damage: 29, radius: 39, xp: 66, knockResist: 1, boss: true,
    mini: { base: 'bandit', scale: 3, tint: 0xcfa27e, charge: { speed: 400, damage: 1.6 }, blast: 'steel', slam: { radius: 112, damage: 1.9, start: 220 }, call: { monster: 'bandit', count: [3, 5] } },
  },
  // Mushroom forest
  elderMushroom: {
    id: 'elderMushroom', hp: 900, speed: 26, damage: 19, radius: 48, xp: 60, knockResist: 1, boss: true,
    puddle: { radius: 90, dps: 0, life: 4, slow: 0.45, kind: 'spore' },
    mini: { base: 'mushroom', scale: 3, tint: 0xffd9ae, rain: { count: 4, radius: 40, damage: 1, puddle: { kind: 'spore', dps: 0, life: 3.5, slow: 0.4 } }, call: { monster: 'mushroom', count: [2, 3] }, blast: 'slime', slam: { radius: 100, damage: 1.7, start: 200 } },
  },
  batMatriarch: {
    id: 'batMatriarch', hp: 700, speed: 70, damage: 18, radius: 34, xp: 66, knockResist: 1, boss: true,
    mini: { base: 'bat', scale: 3.4, tint: 0xd7a8ff, charge: { speed: 480, damage: 1.3 }, blast: 'steel', call: { monster: 'bat', count: [4, 6] } },
  },
  sporekeeper: {
    id: 'sporekeeper', hp: 1100, speed: 26, damage: 21, radius: 51, xp: 72, knockResist: 1, boss: true,
    puddle: { radius: 90, dps: 0, life: 4, slow: 0.45, kind: 'spore' },
    mini: { base: 'mushroom', scale: 3.2, tint: 0x9fd2ff, rain: { count: 4, radius: 40, damage: 1.1, puddle: { kind: 'spore', dps: 0, life: 3.5, slow: 0.4 } }, blast: 'slime', slam: { radius: 100, damage: 1.6, start: 200 }, call: { monster: 'mushroom', count: [3, 4] } },
  },
  glowGuardian: {
    id: 'glowGuardian', hp: 1250, speed: 24, damage: 22, radius: 54, xp: 80, knockResist: 1, boss: true,
    puddle: { radius: 100, dps: 0, life: 4.5, slow: 0.5, kind: 'spore' },
    mini: { base: 'mushroom', scale: 3.4, tint: 0xbfff9f, rain: { count: 5, radius: 42, damage: 1.1, puddle: { kind: 'spore', dps: 0, life: 3.5, slow: 0.4 } }, blast: 'slime', slam: { radius: 118, damage: 1.8, start: 220 }, call: { monster: 'bat', count: [4, 5] } },
  },
  shadowWolf: {
    id: 'shadowWolf', hp: 1000, speed: 60, damage: 27, radius: 45, xp: 86, knockResist: 1, boss: true,
    mini: { base: 'wolf', scale: 2.5, tint: 0x7a7aa6, charge: { speed: 480, damage: 1.5 }, blast: 'steel', slam: { radius: 100, damage: 1.7, start: 220 }, call: { monster: 'wolf', count: [2, 3] } },
  },
  nightwing: {
    id: 'nightwing', hp: 1100, speed: 72, damage: 22, radius: 36, xp: 92, knockResist: 1, boss: true,
    mini: { base: 'bat', scale: 3.6, tint: 0x8a66b4, charge: { speed: 500, damage: 1.4 }, blast: 'steel', call: { monster: 'bat', count: [5, 7] } },
  },
  packmaster: {
    id: 'packmaster', hp: 1400, speed: 58, damage: 29, radius: 49, xp: 100, knockResist: 1, boss: true,
    mini: { base: 'wolf', scale: 2.7, tint: 0xffc789, charge: { speed: 470, damage: 1.6 }, blast: 'steel', slam: { radius: 108, damage: 1.8, start: 230 }, call: { monster: 'wolf', count: [3, 4] } },
  },
  giantMushroom: {
    id: 'giantMushroom', hp: 1800, speed: 24, damage: 26, radius: 62, xp: 110, knockResist: 1, boss: true,
    puddle: { radius: 120, dps: 0, life: 5, slow: 0.5, kind: 'spore' },
    mini: { base: 'mushroom', scale: 4, tint: 0xffa5a5, rain: { count: 5, radius: 46, damage: 1.2, puddle: { kind: 'spore', dps: 0, life: 3.5, slow: 0.4 } }, blast: 'slime', slam: { radius: 130, damage: 1.9, start: 240 }, call: { monster: 'mushroom', count: [3, 5] } },
  },
};

/** The stage bosses, for lists and checks. */
export const MINI_BOSS_IDS: readonly MonsterId[] = (Object.values(MONSTERS) as MonsterDef[]).filter((m) => m.mini).map((m) => m.id);

/** How an elite differs from the normal monster it is built from. */
export const ELITE = { hp: 14, damage: 1.6, speed: 0.85, scale: 1.7, xp: 12, knockResist: 0.7 };
/**
 * Every monster that is not a boss is drawn this much smaller than its art, and its body (`radius`, its puddles and blasts)
 * shrinks with it, so what you see is what touches you (owner 2026-12-06: monsters looked too big). Bosses keep their size.
 */
export const MONSTER_SIZE = 0.8;

export function monsterNameKey(id: MonsterId): string {
  return `monster.${id}`;
}
