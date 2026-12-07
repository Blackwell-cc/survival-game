import { MUSHROOM_FOREST_MAP, SLIME_FIELD_MAP, type MapDef } from './maps';
import type { MonsterId } from './monsters';

/** Every map you can play (docs/03-stages-monsters.md "แมป"). The world map in src/data/hub.ts lists when each unlocks. */
export type StageId = 'slimeField' | 'mushroomForest';

export type StageEvent =
  /**
   * A ring of monsters closing in from every side. `near` (a share of the spawn distance) puts a loose ring inside the screen
   * instead of just past its edge: the opening wave of the first stages, so there is something to hit in the first seconds (C18).
   */
  | { at: number; kind: 'ring'; monster: MonsterId; count: number; near?: number }
  /** One big, tough version of a monster, or `count` of them together (an elite pack). */
  | { at: number; kind: 'elite'; monster: MonsterId; count?: number };

/**
 * A rush: monsters spawn rateMul times faster between `from` and `to` (drawn red on the progress bar).
 * A `red` one is a Red Zone of the zone stages: a warning a few seconds before it starts, a red glow round the screen while it
 * lasts, and `breather` seconds afterwards when the field is thinner than usual (BREATHER_RATE).
 */
export interface StageSwarm {
  from: number;
  to: number;
  rateMul: number;
  red?: boolean;
  breather?: number;
}

/** How many seconds before a Red Zone the warning appears. */
export const RED_WARN_SECONDS = 6;
/** The spawn rate during a Red Zone's breather, relative to normal. */
export const BREATHER_RATE = 0.4;

/** What a stage asks of the player (docs/03-stages-monsters.md "แผนที่โลก"); the two original maps are plain boss runs. */
export type StageTheme = 'survive' | 'escort' | 'raid' | 'wolves' | 'defend' | 'boss' | 'bigBoss';

/**
 * A side goal that sits on top of the survival run (rules in src/sim/objectives.ts, pictures in
 * src/render/objectiveFx.ts). Coordinates are world pixels; the hero starts at 0, 0.
 */
export type ObjectiveDef =
  /** A wagon drives along `path`; monsters near it chew on it. It arrives after `seconds` of undisturbed driving. */
  | { kind: 'escort'; path: readonly (readonly [number, number])[]; hp: number; seconds: number }
  /** A farm at `at` with `hp`; hold it until the stage's `winAt`. */
  | { kind: 'defend'; at: readonly [number, number]; hp: number }
  /** Bandits run to the camp's crates, grab one and flee; keep `needed` of the `crates` until `winAt`. */
  | { kind: 'raid'; camp: readonly [number, number]; crates: number; needed: number; firstAt: number; every: number; groupMin: number; groupMax: number };

export interface StageDef {
  /** The map this stage is played on (its look and layout). Zone stages share the two maps below. */
  id: StageId;
  /** Zone stages (src/data/zones.ts): the stage's own id like 'meadow-3', its name key, and its theme. */
  zoneStage?: string;
  nameKey?: string;
  theme?: StageTheme;
  /** Zone stages: the id of the drop table this stage pays from (src/data/drops.ts). Left out = the map's own table. */
  drops?: string;
  /** Survive until this many seconds to win, with no boss (themes other than boss stages). */
  winAt?: number;
  /** Side goal for escort, defend and raid stages. */
  objective?: ObjectiveDef;
  /** Every monster's HP and touch damage are multiplied by these (difficulty along a zone's 10 stages). */
  monsterHpMul?: number;
  monsterDmgMul?: number;
  /** The boss's touch and blast damage multiplied, when it should not follow `monsterDmgMul` (zone stages: the horde's `might` leaves the boss alone). */
  bossDmgMul?: number;
  /** A raider's blow on the escort wagon or the defended farm is multiplied by this instead of `monsterDmgMul` (round 8, 2026-12-06: a stage's horde `might` can be 0.07, which left the wagon all but unhurt; the target follows only the stage's step along the zone). */
  objectiveDmgMul?: number;
  /** Every monster's move speed multiplied (the first stages are slower, so a new player learns to move before the horde rushes). */
  monsterSpeedMul?: number;
  /** Chance that a plain kill leaves an EXP gem (default GEM.dropChance; the first stages drop more so a new player levels up early). */
  gemChance?: number;
  /** HP multiplier for single monster kinds (e.g. wolves are gentler in zone 1). */
  hpMulBy?: Partial<Record<MonsterId, number>>;
  dmgMulBy?: Partial<Record<MonsterId, number>>;
  /** The boss's HP and drawing size multiplied (a tougher, bigger King Slime stands in for bosses that don't exist yet). */
  bossHpMul?: number;
  bossScale?: number;
  /** Seconds into the run when the boss arrives (the progress bar's end). */
  bossAt: number;
  /** The boss. Zone stages end with a stage boss (src/sim/miniboss.ts) or the zone's own boss (stages 5 and 10). */
  boss: MonsterId;
  /** true: no boss fight; the run is won by lasting until `winAt` or by the objective (only the legacy tests use it). */
  noBoss?: boolean;
  /** true: no wood chests or crates on the field (the prologue: the legend is not there for loot). */
  noProps?: boolean;
  /** true: every EXP gem that drops is the top-tier legend gem (tier 3, the prologue). */
  legendGems?: boolean;
  /** true: EXP fills the bar but never levels the hero up mid-run (no level-up cards; the prologue's legend). */
  noLevelUps?: boolean;
  /** true: the boss does not come at `bossAt` but when the objective is done (the wagon arrives); then the fight decides the run. */
  bossOnObjective?: boolean;
  /** Spawn rate multiplier once the boss is on the field (the wave dies down so the fight is the main thing). */
  bossFieldMul?: number;
  /** Spawns per second at a given second; values in between are blended. */
  spawnRate: readonly (readonly [seconds: number, perSecond: number])[];
  /** Which monsters spawn, from a given second onward (weights, not percentages). */
  mix: readonly { from: number; weights: Partial<Record<MonsterId, number>> }[];
  /** Monster HP grows by this fraction every minute. */
  hpPerMinute: number;
  events: readonly StageEvent[];
  swarms: readonly StageSwarm[];
  maxMonsters: number;
  /** The field: edge, obstacles, landmarks (src/data/maps.ts). */
  map: MapDef;
}

/** Map 1 (see docs/03-stages-monsters.md). */
export const SLIME_FIELD: StageDef = {
  id: 'slimeField',
  bossAt: 540,
  boss: 'kingSlime',
  spawnRate: [
    [0, 1],
    [60, 2.2],
    [180, 5],
    [360, 9],
    [530, 11],
    [540, 2],
    [900, 4],
  ],
  mix: [
    { from: 0, weights: { slimeGreen: 1 } },
    { from: 180, weights: { slimeGreen: 3, slimePoison: 1 } },
    { from: 330, weights: { slimeGreen: 1, slimePoison: 1 } },
  ],
  hpPerMinute: 0.18,
  // v0.2.0 timeline (docs/03-stages-monsters.md): each swarm opens with a ring closing in.
  events: [
    { at: 90, kind: 'ring', monster: 'slimeGreen', count: 20 },
    { at: 120, kind: 'elite', monster: 'slimeGreen' },
    { at: 210, kind: 'ring', monster: 'slimePoison', count: 20 },
    { at: 270, kind: 'elite', monster: 'slimePoison' },
    { at: 360, kind: 'ring', monster: 'slimeGreen', count: 32 },
    { at: 420, kind: 'elite', monster: 'slimeGreen' },
    { at: 480, kind: 'ring', monster: 'slimePoison', count: 36 },
  ],
  swarms: [
    { from: 90, to: 110, rateMul: 2 },
    { from: 210, to: 235, rateMul: 2 },
    { from: 360, to: 390, rateMul: 2.2 },
    { from: 480, to: 510, rateMul: 2.2 },
  ],
  maxMonsters: 400,
  map: SLIME_FIELD_MAP,
};

/**
 * Map 2: the Mushroom Forest, for a character of level 10 or more (docs/03-stages-monsters.md). The boss comes at
 * 10:00. Harder than map 1 because the monsters hit and soak up much more (src/data/monsters.ts), the swarms are
 * bigger, wolves arrive in packs from 3:30, and the thick forest makes crowds bunch up on the way to the hero.
 * Spawns per second are a little lower than map 1's because every monster here is 3–5 times tougher.
 */
export const MUSHROOM_FOREST: StageDef = {
  id: 'mushroomForest',
  bossAt: 600,
  boss: 'mushroomQueen',
  spawnRate: [
    [0, 0.9],
    [60, 1.5],
    [180, 2.5],
    [360, 4.4],
    [560, 7.5],
    [600, 2],
    [900, 3.5],
  ],
  mix: [
    { from: 0, weights: { mushroom: 1 } },
    { from: 75, weights: { mushroom: 3, bat: 2 } },
    // Wolves come in packs of 3–5, so a small weight is already a lot of wolves.
    { from: 210, weights: { mushroom: 3, bat: 2, wolf: 0.5 } },
    { from: 420, weights: { mushroom: 2, bat: 2, wolf: 0.8 } },
  ],
  hpPerMinute: 0.05,
  events: [
    { at: 100, kind: 'ring', monster: 'mushroom', count: 14 },
    { at: 130, kind: 'elite', monster: 'mushroom' },
    { at: 235, kind: 'ring', monster: 'bat', count: 16 },
    { at: 290, kind: 'elite', monster: 'bat' },
    { at: 360, kind: 'ring', monster: 'wolf', count: 8 },
    { at: 420, kind: 'elite', monster: 'wolf' },
    { at: 480, kind: 'ring', monster: 'mushroom', count: 28 },
    { at: 520, kind: 'elite', monster: 'wolf' },
    { at: 555, kind: 'ring', monster: 'bat', count: 26 },
  ],
  swarms: [
    { from: 100, to: 125, rateMul: 2 },
    { from: 235, to: 262, rateMul: 2.1 },
    { from: 360, to: 392, rateMul: 2.2 },
    { from: 480, to: 515, rateMul: 2.3 },
    { from: 555, to: 585, rateMul: 2.4 },
  ],
  maxMonsters: 380,
  map: MUSHROOM_FOREST_MAP,
};

export const STAGES: Record<StageId, StageDef> = { slimeField: SLIME_FIELD, mushroomForest: MUSHROOM_FOREST };
export const STAGE_IDS = Object.keys(STAGES) as StageId[];

export function isStageId(value: unknown): value is StageId {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(STAGES, value);
}

/** The stage for an id from a link, a save or the world map; the slime field when it isn't a known map. */
export function stageById(id: unknown): StageDef {
  return isStageId(id) ? STAGES[id] : SLIME_FIELD;
}

export function stageNameKey(id: StageId): string {
  return `stage.${id}`;
}

/** The name to show for a run: the zone stage's own name, or the map's. */
export function stageTitleKey(stage: StageDef): string {
  return stage.nameKey ?? stageNameKey(stage.id);
}

/** Monsters that first show up partway through the run, and when (for banners and the progress bar). */
export function monsterArrivals(stage: StageDef): { at: number; monster: MonsterId }[] {
  const seen = new Set<MonsterId>();
  const arrivals: { at: number; monster: MonsterId }[] = [];
  for (const entry of stage.mix) {
    for (const [id, weight] of Object.entries(entry.weights) as [MonsterId, number][]) {
      if (!weight || seen.has(id)) continue;
      seen.add(id);
      if (entry.from > 0) arrivals.push({ at: entry.from, monster: id });
    }
  }
  return arrivals;
}

/** The swarm going on at this second, if any. */
export function swarmAt(stage: StageDef, seconds: number): StageSwarm | null {
  return stage.swarms.find((s) => seconds >= s.from && seconds < s.to) ?? null;
}

/** The factor on the spawn rate at this second: a swarm's rush, a Red Zone's breather afterwards, or 1. */
export function swarmRateMul(stage: StageDef, seconds: number): number {
  for (const s of stage.swarms) {
    if (seconds >= s.from && seconds < s.to) return s.rateMul;
    if (s.breather && seconds >= s.to && seconds < s.to + s.breather) return BREATHER_RATE;
  }
  return 1;
}
