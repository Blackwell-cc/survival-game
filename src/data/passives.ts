/**
 * Passive upgrades offered on level-up (docs/02-classes.md, "พาสซีฟ"). `perLevel` is added once per level taken.
 * A run holds at most 5 passives (MAX_PASSIVES in src/sim/progression.ts) out of the 10 here, so which ones to
 * take is a real choice. Owner 2026-12-06 (playtest round 7) asked for more kinds than slots: guard, focus and
 * wisdom were added then.
 */
export type PassiveId = 'vitality' | 'swift' | 'power' | 'haste' | 'reach' | 'magnet' | 'regen' | 'guard' | 'focus' | 'wisdom';

export interface PassiveDef {
  id: PassiveId;
  maxLevel: number;
  perLevel: number;
  /** How the card shows `perLevel`: as a percent or as a plain number. */
  display: 'percent' | 'flat';
  /**
   * Texture key of a stand-in icon, for passives that have no pixel icon of their own yet (they borrow a gear
   * icon that is always loaded: no optional art). Without it the icon is `icon_passive_<id>`.
   */
  icon?: string;
}

export const PASSIVES: Record<PassiveId, PassiveDef> = {
  vitality: { id: 'vitality', maxLevel: 5, perLevel: 20, display: 'flat' }, // max HP
  swift: { id: 'swift', maxLevel: 5, perLevel: 0.08, display: 'percent' }, // move speed
  power: { id: 'power', maxLevel: 5, perLevel: 0.1, display: 'percent' }, // damage
  haste: { id: 'haste', maxLevel: 5, perLevel: 0.07, display: 'percent' }, // shorter cooldowns
  reach: { id: 'reach', maxLevel: 5, perLevel: 0.1, display: 'percent' }, // bigger areas
  magnet: { id: 'magnet', maxLevel: 5, perLevel: 0.35, display: 'percent' }, // pickup range
  regen: { id: 'regen', maxLevel: 5, perLevel: 0.4, display: 'flat' }, // HP per second
  // DEF: 50 at level 5 lets 67% of a hit through (src/sim/world.ts defenseFactor): about +50% toughness for a mage.
  guard: { id: 'guard', maxLevel: 5, perLevel: 10, display: 'flat', icon: 'icon_gear_shield_wood' },
  // Critical chance: a critical hits for CRIT_MULTIPLIER (1.5), so +8% chance is about +4% damage, with more big numbers.
  focus: { id: 'focus', maxLevel: 5, perLevel: 0.08, display: 'percent', icon: 'icon_gear_ring_ruby' },
  // EXP from gems in this run only (not character EXP, not anything from the gacha).
  wisdom: { id: 'wisdom', maxLevel: 5, perLevel: 0.08, display: 'percent', icon: 'icon_gear_spellbook' },
};

export const PASSIVE_IDS = Object.keys(PASSIVES) as PassiveId[];

export function passiveNameKey(id: PassiveId): string {
  return `passive.${id}.name`;
}

export function passiveDescKey(id: PassiveId): string {
  return `passive.${id}.desc`;
}
