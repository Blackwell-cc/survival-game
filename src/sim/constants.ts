/** The sim always advances in fixed steps of this many per second, whatever the screen's frame rate. */
export const TICK_RATE = 30;
export const DT = 1 / TICK_RATE;

/** Bosses shrug off most of a stun: they stand still this share of the time a normal monster would. */
export const BOSS_STUN_SHARE = 0.3;

/**
 * EXP gems (owner 2026-12-05, round 3). A normal kill drops a gem only some of the time; most are the small common gem worth the
 * monster's EXP, a few are a mid gem, and very few the big top gem. Elites and bosses always drop a (big) gem.
 */
export const GEM = {
  /** Chance that a normal kill drops any gem. */
  dropChance: 0.4,
  /** Of the gems dropped: the share that are the mid gem and the share that are the big one (the rest are small). */
  midChance: 0.04,
  bigChance: 0.008,
  /** What a mid and a big gem are worth, as a multiple of the monster's EXP. */
  midValue: 6,
  bigValue: 25,
} as const;

/** 0 small, 1 mid, 2 big: which picture an EXP gem gets. */
export type GemTier = 0 | 1 | 2;
