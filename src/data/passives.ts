/** Passive upgrades offered on level-up. `perLevel` is added once per level taken. */
export type PassiveId = 'vitality' | 'swift' | 'power' | 'haste' | 'reach' | 'magnet' | 'regen';

export interface PassiveDef {
  id: PassiveId;
  maxLevel: number;
  perLevel: number;
  /** How the card shows `perLevel`: as a percent or as a plain number. */
  display: 'percent' | 'flat';
}

export const PASSIVES: Record<PassiveId, PassiveDef> = {
  vitality: { id: 'vitality', maxLevel: 5, perLevel: 20, display: 'flat' }, // max HP
  swift: { id: 'swift', maxLevel: 5, perLevel: 0.08, display: 'percent' }, // move speed
  power: { id: 'power', maxLevel: 5, perLevel: 0.1, display: 'percent' }, // damage
  haste: { id: 'haste', maxLevel: 5, perLevel: 0.07, display: 'percent' }, // shorter cooldowns
  reach: { id: 'reach', maxLevel: 5, perLevel: 0.1, display: 'percent' }, // bigger areas
  magnet: { id: 'magnet', maxLevel: 5, perLevel: 0.35, display: 'percent' }, // pickup range
  regen: { id: 'regen', maxLevel: 5, perLevel: 0.4, display: 'flat' }, // HP per second
};

export const PASSIVE_IDS = Object.keys(PASSIVES) as PassiveId[];

export function passiveNameKey(id: PassiveId): string {
  return `passive.${id}.name`;
}

export function passiveDescKey(id: PassiveId): string {
  return `passive.${id}.desc`;
}
