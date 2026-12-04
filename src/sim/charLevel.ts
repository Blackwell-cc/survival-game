/**
 * Character level: permanent, fed by the EXP picked up in runs (docs/02-classes.md, draft numbers).
 * Pure rules with no Phaser, so a server can run the same math later.
 */
export const MAX_CHAR_LEVEL = 99;
/** Beating the boss adds this share on top of the EXP collected. */
export const WIN_EXP_BONUS = 0.5;

/** EXP needed to go from `level` to the next one: 100 × level + 15 × level². */
export function charXpToNext(level: number): number {
  return 100 * level + 15 * level * level;
}

/** Total EXP that reaches `level` exactly (level 1 = 0). */
export function charExpForLevel(level: number): number {
  let exp = 0;
  for (let l = 1; l < Math.min(level, MAX_CHAR_LEVEL); l++) exp += charXpToNext(l);
  return exp;
}

/** Level reached with `exp` total EXP, plus progress toward the next level. */
export function charLevelFromExp(exp: number): { level: number; into: number; need: number } {
  let level = 1;
  let left = Math.max(0, Math.floor(exp));
  while (level < MAX_CHAR_LEVEL && left >= charXpToNext(level)) {
    left -= charXpToNext(level);
    level++;
  }
  return { level, into: left, need: level >= MAX_CHAR_LEVEL ? 0 : charXpToNext(level) };
}

/** Character EXP a finished run is worth: everything collected, plus the win bonus. */
export function runCharExp(run: { xpCollected: number; won: boolean }): number {
  return Math.round(Math.max(0, run.xpCollected) * (run.won ? 1 + WIN_EXP_BONUS : 1));
}
