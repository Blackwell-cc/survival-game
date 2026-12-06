import { ATK_PER_CHAR_LEVEL, CLASSES, HP_PER_CHAR_LEVEL, type ClassId } from '../data/classes';
import type { FullStats } from '../data/gear';

/**
 * The character's total stats out of a run (class + character level + worn gear) and one "power" number
 * for the town HUD (docs/07-ui.md). Pure data, no Phaser. The power weights are a rough guide to strength,
 * not a rule the game uses anywhere else.
 */

export type CoreStats = Pick<FullStats, 'hp' | 'atk' | 'def' | 'speed' | 'crit' | 'cdr'>;

export function totalStats(classId: ClassId, charLevel: number, gear: FullStats): CoreStats {
  const def = CLASSES[classId];
  const grow = Math.max(0, charLevel - 1);
  return {
    hp: Math.round(def.maxHp * (1 + HP_PER_CHAR_LEVEL * grow)) + gear.hp,
    atk: Math.round((def.atk * (1 + ATK_PER_CHAR_LEVEL * grow) + gear.atk) * 10) / 10,
    def: def.def + gear.def,
    speed: def.speed + gear.speed,
    crit: def.crit + gear.crit,
    cdr: def.cdr + gear.cdr,
  };
}

/** HP ×1, ATK ×12, DEF ×4, speed ×0.5, each 1% crit ×6, each 1% cooldown cut ×4. */
export function powerScore(s: CoreStats): number {
  return Math.round(s.hp + s.atk * 12 + s.def * 4 + s.speed * 0.5 + s.crit * 600 + s.cdr * 400);
}
