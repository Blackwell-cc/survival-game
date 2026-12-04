import type { GearBaseId, Stats } from './gear';

/**
 * Item sets (owner 2026-12-05, docs/06-items-economy.md "ชุดเซต"): 3 to 5 pieces from one zone, each piece
 * dropped by a different stage. Wearing 2 pieces gives the first bonus, wearing them all gives the big one.
 * Bonuses are plain stats (the same kinds gear gives), so the run needs no new hook: they are added in
 * `sumStats` (src/sim/gear.ts). Special effects (a shield at low HP, skill damage) can be added later as
 * extra fields here. Every number is a draft.
 */

export type SetId = 'caravanGuard' | 'meadowBandit';

export interface SetBonus {
  /** Pieces that must be worn at once. Bonuses stack: the 3-piece bonus comes on top of the 2-piece one. */
  pieces: number;
  stats: Stats;
}

export interface SetDef {
  id: SetId;
  pieces: readonly GearBaseId[];
  bonuses: readonly SetBonus[];
}

export const SETS: Record<SetId, SetDef> = {
  // Escort stages (the wagon road): sturdy guard gear.
  caravanGuard: {
    id: 'caravanGuard',
    pieces: ['helmCaravan', 'armorCaravan', 'bootsCaravan'],
    bonuses: [
      { pieces: 2, stats: { hp: 15, def: 2 } },
      { pieces: 3, stats: { hp: 30, def: 4, speed: 4 } },
    ],
  },
  // Bandit stages: quick and lucky.
  meadowBandit: {
    id: 'meadowBandit',
    pieces: ['daggerBandit', 'headbandBandit', 'ringBandit'],
    bonuses: [
      { pieces: 2, stats: { crit: 0.02, magnet: 0.1 } },
      { pieces: 3, stats: { crit: 0.03, atk: 1.5, speed: 6 } },
    ],
  },
};

export const SET_IDS = Object.keys(SETS) as SetId[];

export function setNameKey(id: SetId): string {
  return `set.${id}`;
}

export function isSetId(value: unknown): value is SetId {
  return typeof value === 'string' && value in SETS;
}
