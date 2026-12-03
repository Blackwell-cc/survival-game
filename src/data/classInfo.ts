import type { ClassId } from './classes';

/**
 * What the character creation screen shows about each first class, including the three that are not
 * playable yet (docs/02-classes.md). Text lives in i18n under `classInfo.<id>.*` and `branch.<id>.*`.
 */
export type RosterId = 'warrior' | 'mage' | 'archer' | 'assassin' | 'cleric';

/** Icon names the menu knows how to draw (src/ui/icons.ts). */
export type InfoIcon = 'heart' | 'sword' | 'burst' | 'shield' | 'flame' | 'star' | 'bow' | 'dagger' | 'sun' | 'boot';

export interface RosterEntry {
  id: RosterId;
  /** The playable class, or null while the class is still "coming soon". */
  classId: ClassId | null;
  /** Three strengths, each with an icon; text keys classInfo.<id>.strength1..3. */
  strengths: readonly [InfoIcon, InfoIcon, InfoIcon];
  /** The two 2nd-class branches (promotion at character level 30). */
  branches: readonly [string, string];
  /** Shows the "good for new players" tag. */
  beginner: boolean;
  /** Banner color on the creation screen. */
  color: string;
}

export const CLASS_ROSTER: readonly RosterEntry[] = [
  { id: 'warrior', classId: 'warrior', strengths: ['heart', 'sword', 'burst'], branches: ['knight', 'berserker'], beginner: true, color: '#b3322a' },
  { id: 'mage', classId: 'mage', strengths: ['flame', 'star', 'burst'], branches: ['elementalist', 'summoner'], beginner: false, color: '#5b45a8' },
  { id: 'archer', classId: null, strengths: ['bow', 'boot', 'star'], branches: ['ranger', 'sniper'], beginner: false, color: '#3f8a3a' },
  { id: 'assassin', classId: null, strengths: ['dagger', 'boot', 'burst'], branches: ['ninja', 'shadow'], beginner: false, color: '#5a3d7a' },
  { id: 'cleric', classId: null, strengths: ['sun', 'heart', 'shield'], branches: ['paladin', 'oracle'], beginner: false, color: '#c2902a' },
];

/** Character level of the 2nd-class promotion (docs/02-classes.md). */
export const PROMOTION_LEVEL = 30;
