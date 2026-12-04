import { SLIME_FIELD_MAP, type MapDef } from './maps';
import type { MonsterId } from './monsters';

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
  id: string;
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

/** Map 1, the only map in the prototype (see docs/03-stages-monsters.md). */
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
