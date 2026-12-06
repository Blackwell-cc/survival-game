import type { MaterialId } from './gear';
import type { ZoneStageId } from './zones';

/**
 * The quest board (docs/03-stages-monsters.md "บอร์ดเควส"): real goals counted from the runs a character finishes, paid in
 * coins and enhance stones. Two kinds:
 * - Journey: one fixed chain that walks a new player through the first two zones, one quest at a time.
 * - Daily: three picked from DAILY_POOL each day (local date), different per character; all three claimed adds DAILY_BONUS.
 * Rewards are coins and materials only (no EXP, no power for money): the same things a run already pays.
 * Progress logic lives in src/quests.ts; text is `quest.goal.<kind>` (and `quest.journey.<id>` for the chain's titles).
 */

export type QuestGoal =
  /** Monsters defeated across runs. */
  | { kind: 'kills'; n: number }
  /** Elite monsters (the big glowing ones) defeated. */
  | { kind: 'elites'; n: number }
  /** Treasure chests opened in runs. */
  | { kind: 'chests'; n: number }
  /** Stages won (the boss beaten). */
  | { kind: 'wins'; n: number }
  /** Runs finished, won or lost. */
  | { kind: 'runs'; n: number }
  /** A run survived this many seconds. */
  | { kind: 'survive'; n: number }
  /** Win this zone stage (counts if it was already won before the quest began). */
  | { kind: 'clear'; stage: ZoneStageId }
  /** Reach this character level. */
  | { kind: 'level'; n: number }
  /** Wear this many pieces of gear at once. */
  | { kind: 'gear'; n: number };

export interface QuestReward {
  coins: number;
  mats?: Partial<Record<MaterialId, number>>;
}

export interface QuestDef {
  id: string;
  goal: QuestGoal;
  reward: QuestReward;
}

/** The journey, in order. A finished chain stays finished; new zones add quests at the end. */
export const JOURNEY: readonly QuestDef[] = [
  { id: 'j1', goal: { kind: 'clear', stage: 'meadow-1' }, reward: { coins: 50, mats: { enhanceStone: 1 } } },
  { id: 'j2', goal: { kind: 'gear', n: 2 }, reward: { coins: 60 } },
  { id: 'j3', goal: { kind: 'clear', stage: 'meadow-3' }, reward: { coins: 100, mats: { enhanceStone: 1 } } },
  { id: 'j4', goal: { kind: 'kills', n: 5000 }, reward: { coins: 120 } },
  { id: 'j5', goal: { kind: 'clear', stage: 'meadow-5' }, reward: { coins: 200, mats: { enhanceStone: 2 } } },
  { id: 'j6', goal: { kind: 'level', n: 8 }, reward: { coins: 150, mats: { enhanceStone: 1 } } },
  { id: 'j7', goal: { kind: 'gear', n: 5 }, reward: { coins: 150, mats: { enhanceStone: 1 } } },
  { id: 'j8', goal: { kind: 'clear', stage: 'meadow-10' }, reward: { coins: 300, mats: { enhanceStone: 3 } } },
  { id: 'j9', goal: { kind: 'level', n: 12 }, reward: { coins: 200, mats: { enhanceStone: 2 } } },
  { id: 'j10', goal: { kind: 'clear', stage: 'mushroom-5' }, reward: { coins: 400, mats: { enhanceStone: 3 } } },
  { id: 'j11', goal: { kind: 'clear', stage: 'mushroom-10' }, reward: { coins: 600, mats: { enhanceStone: 4, crownShard: 1 } } },
];

/** Daily quests are drawn from here: each reachable in one or two runs of any open stage. */
export const DAILY_POOL: readonly QuestDef[] = [
  { id: 'dKills', goal: { kind: 'kills', n: 2000 }, reward: { coins: 60 } },
  { id: 'dKillsBig', goal: { kind: 'kills', n: 6000 }, reward: { coins: 100, mats: { enhanceStone: 1 } } },
  { id: 'dElites', goal: { kind: 'elites', n: 6 }, reward: { coins: 70 } },
  { id: 'dChests', goal: { kind: 'chests', n: 4 }, reward: { coins: 60 } },
  { id: 'dWin', goal: { kind: 'wins', n: 1 }, reward: { coins: 80, mats: { enhanceStone: 1 } } },
  { id: 'dWins', goal: { kind: 'wins', n: 3 }, reward: { coins: 150, mats: { enhanceStone: 1 } } },
  { id: 'dRuns', goal: { kind: 'runs', n: 3 }, reward: { coins: 50 } },
  { id: 'dSurvive', goal: { kind: 'survive', n: 240 }, reward: { coins: 70 } },
];

export const DAILY_COUNT = 3;

/** Paid once a day when all of the day's quests are claimed. */
export const DAILY_BONUS: QuestReward = { coins: 100, mats: { enhanceStone: 2 } };

export const QUEST_BY_ID: ReadonlyMap<string, QuestDef> = new Map([...JOURNEY, ...DAILY_POOL].map((q) => [q.id, q]));
