import { creditRun } from './characters';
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
    return {
      runs: Number(data.runs) || 0,
      wins: Number(data.wins) || 0,
      bestKills: Number(data.bestKills) || 0,
      bestLevel: Number(data.bestLevel) || 0,
      fastestWin: typeof data.fastestWin === 'number' ? data.fastestWin : null,
    };
  } catch {
    // Blocked or broken storage: play on without saved records.
    return { ...EMPTY };
  }
}

/** Adds a finished run to the records. `newBest` is true when it beat the kill record or the fastest win. */
export function recordRun(run: RunSummary): { save: SaveData; newBest: boolean } {
  // The character who played gets the EXP and its own records (src/characters.ts).
  creditRun(run);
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
  return { save, newBest };
}
