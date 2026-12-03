import type { MonsterId } from './monsters';

export type StageEvent =
  /** A ring of monsters closing in from every side. */
  | { at: number; kind: 'ring'; monster: MonsterId; count: number }
  /** One big, tough version of a monster. */
  | { at: number; kind: 'elite'; monster: MonsterId };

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
  maxMonsters: number;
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
    { from: 150, weights: { slimeGreen: 3, slimePoison: 1 } },
    { from: 300, weights: { slimeGreen: 1, slimePoison: 1 } },
  ],
  hpPerMinute: 0.18,
  events: [
    { at: 120, kind: 'ring', monster: 'slimeGreen', count: 22 },
    { at: 240, kind: 'ring', monster: 'slimePoison', count: 20 },
    { at: 390, kind: 'elite', monster: 'slimeGreen' },
    { at: 420, kind: 'ring', monster: 'slimeGreen', count: 36 },
    { at: 470, kind: 'elite', monster: 'slimePoison' },
  ],
  maxMonsters: 400,
};
