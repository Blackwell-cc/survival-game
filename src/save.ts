import { creditRun } from './characters';
import type { AppliedRewards } from './sim/bag';
import type { RunSummary } from './sim/world';

/** Local save for the prototype: best results on this device, across characters. Characters live in src/characters.ts. */
export interface SaveData {
  runs: number;
  wins: number;
  bestKills: number;
  bestLevel: number;
  /** Fastest boss kill in seconds, or null before the first win. */
  fastestWin: number | null;
}

const KEY = 'upclass.save.v1';

const EMPTY: SaveData = { runs: 0, wins: 0, bestKills: 0, bestLevel: 0, fastestWin: null };

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...EMPTY };
    const data = JSON.parse(raw) as Partial<SaveData>;
    // Finite, non-negative whole numbers only (review X5a #8).
    const count = (value: unknown) => {
      const n = Number(value);
      return Number.isFinite(n) ? Math.min(1e7, Math.max(0, Math.floor(n))) : 0;
    };
    const fastest = data.fastestWin;
    return {
      runs: count(data.runs),
      wins: count(data.wins),
      bestKills: count(data.bestKills),
      bestLevel: count(data.bestLevel),
      fastestWin: typeof fastest === 'number' && Number.isFinite(fastest) && fastest > 0 ? fastest : null,
    };
  } catch {
    // Blocked or broken storage: play on without saved records.
    return { ...EMPTY };
  }
}

/** Adds a finished run to the records. `newBest` is true when it beat the kill record or the fastest win. `loot` is what the run paid out (null without a character). */
export function recordRun(run: RunSummary): { save: SaveData; newBest: boolean; loot: AppliedRewards | null } {
  // The character who played gets the EXP, the loot and its own records (src/characters.ts).
  const loot = creditRun(run);
  const save = loadSave();
  const hadRuns = save.runs > 0;
  let newBest = false;
  save.runs++;
  if (run.kills > save.bestKills) {
    save.bestKills = run.kills;
    newBest = hadRuns;
  }
  save.bestLevel = Math.max(save.bestLevel, run.level);
  if (run.won) {
    save.wins++;
    if (save.fastestWin === null || run.time < save.fastestWin) {
      newBest = newBest || save.fastestWin !== null;
      save.fastestWin = run.time;
    }
  }
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    // Not saving is acceptable.
  }
  return { save, newBest, loot };
}
