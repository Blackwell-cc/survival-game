import { MUSHROOM_FOREST_MAP, SLIME_FIELD_MAP, type MapDef } from './maps';
import type { MonsterId } from './monsters';

/** Every map you can play (docs/03-stages-monsters.md "แมป"). The world map in src/data/hub.ts lists when each unlocks. */
export type StageId = 'slimeField' | 'mushroomForest';

export type StageEvent =
  /** A ring of monsters closing in from every side. */
  | { at: number; kind: 'ring'; monster: MonsterId; count: number }
  /** One big, tough version of a monster. */
  | { at: number; kind: 'elite'; monster: MonsterId };

/** A rush: monsters spawn rateMul times faster between `from` and `to` (drawn red on the progress bar). */
export interface StageSwarm {
  from: number;
  to: number;
  rateMul: number;
}

export interface StageDef {
  id: StageId;
  /** Seconds into the run when the boss arrives. */
  bossAt: number;
  boss: MonsterId;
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
