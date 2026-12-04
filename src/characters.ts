import { cleanAppearance, type Appearance } from './data/appearance';
import { isClassId, type ClassId } from './data/classes';
import { charExpForLevel, charLevelFromExp, runCharExp } from './sim/charLevel';
import type { RunSummary } from './sim/world';

/**
 * Characters of each signed-in name, saved on this device. Phase 3 moves them to player accounts on
 * the server (docs/05-tech.md); until then this is the whole save for characters.
 */
export const MAX_CHARACTERS = 3;
const NAME_MIN = 2;
const NAME_MAX = 12;

export interface LastRun {
  exp: number;
  won: boolean;
  levelBefore: number;
  levelAfter: number;
  /** false until the lobby has shown it once. */
  seen: boolean;
}

export interface Character {
  id: string;
  name: string;
  classId: ClassId;
  look: Appearance;
  exp: number;
  createdAt: number;
  runs: number;
  wins: number;
  bestKills: number;
  /** Fastest boss kill in seconds, or null before the first win. */
  fastestWin: number | null;
  lastRun: LastRun | null;
}

interface Roster {
  characters: Character[];
  selected: string | null;
}

/** Account names are case-insensitive: "Alice" and "alice" share one roster (review X5a #2). */
const accountKey = (account: string) => account.trim().toLowerCase();
const keyFor = (account: string) => `upclass.chars.v1.${accountKey(account)}`;

/** EXP far beyond the level cap; anything bigger in a save is treated as broken. */
const EXP_LIMIT = 1e9;

/** A finite whole number within [min, max], else the fallback (broken or hand-edited saves, review X5a #8). */
function int(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN;
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.floor(n))) : fallback;
}

function cleanCharacter(value: unknown): Character | null {
  if (typeof value !== 'object' || value === null) return null;
  const c = value as Record<string, unknown>;
  if (typeof c.id !== 'string' || typeof c.name !== 'string' || !isClassId(c.classId)) return null;
  const last = c.lastRun as Partial<LastRun> | null | undefined;
  const fastest = typeof c.fastestWin === 'number' && Number.isFinite(c.fastestWin) && c.fastestWin > 0 ? c.fastestWin : null;
  return {
    id: c.id,
    name: c.name,
    classId: c.classId,
    look: cleanAppearance(c.look),
    exp: int(c.exp, 0, EXP_LIMIT, 0),
    createdAt: int(c.createdAt, 0, Number.MAX_SAFE_INTEGER, Date.now()),
    runs: int(c.runs, 0, 1e7, 0),
    wins: int(c.wins, 0, 1e7, 0),
    bestKills: int(c.bestKills, 0, 1e7, 0),
    fastestWin: fastest,
    lastRun:
      last && typeof last === 'object'
        ? {
            exp: int(last.exp, 0, EXP_LIMIT, 0),
            won: Boolean(last.won),
            levelBefore: int(last.levelBefore, 1, 999, 1),
            levelAfter: int(last.levelAfter, 1, 999, 1),
            seen: Boolean(last.seen),
          }
        : null,
  };
}

function readRoster(account: string): Roster {
  try {
    const raw = localStorage.getItem(keyFor(account));
    if (!raw) return { characters: [], selected: null };
    const data = JSON.parse(raw) as { characters?: unknown[]; selected?: unknown };
    const characters = (Array.isArray(data.characters) ? data.characters : [])
      .map(cleanCharacter)
      .filter((c): c is Character => c !== null)
      .slice(0, MAX_CHARACTERS);
    const selected = typeof data.selected === 'string' && characters.some((c) => c.id === data.selected) ? data.selected : null;
    return { characters, selected: selected ?? characters[0]?.id ?? null };
  } catch {
    // Blocked or broken storage: start with no characters.
    return { characters: [], selected: null };
  }
}

function writeRoster(account: string, roster: Roster): void {
  try {
    localStorage.setItem(keyFor(account), JSON.stringify(roster));
  } catch {
    // Not saving is acceptable; the characters still work until the page closes.
  }
}

/** In-memory copy, so a blocked storage still keeps characters for this visit. */
const rosters = new Map<string, Roster>();

function roster(account: string): Roster {
  const key = accountKey(account);
  let r = rosters.get(key);
  if (!r) {
    r = readRoster(account);
    rosters.set(key, r);
  }
  return r;
}

export function listCharacters(account: string): Character[] {
  return roster(account).characters;
}

export function selectedCharacter(account: string): Character | null {
  const r = roster(account);
  return r.characters.find((c) => c.id === r.selected) ?? r.characters[0] ?? null;
}

export function selectCharacter(account: string, id: string): void {
  const r = roster(account);
  if (!r.characters.some((c) => c.id === id)) return;
  r.selected = id;
  writeRoster(account, r);
}

export function charLevel(character: Character): number {
  return charLevelFromExp(character.exp).level;
}

/** Counts letters the way people see them, so Thai vowels and tone marks don't use up the limit. */
export function visibleLength(text: string): number {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    return Array.from(new Intl.Segmenter('th', { granularity: 'grapheme' }).segment(text)).length;
  }
  return Array.from(text).length;
}

export type NameProblem = 'short' | 'long' | 'chars' | 'taken';

/** null when the name can be used; otherwise what is wrong with it. */
export function nameProblem(account: string, name: string): NameProblem | null {
  const length = visibleLength(name);
  if (length < NAME_MIN) return 'short';
  if (length > NAME_MAX) return 'long';
  if (!/^[\p{L}\p{M}\p{N}]+$/u.test(name)) return 'chars';
  const lower = name.toLowerCase();
  if (listCharacters(account).some((c) => c.name.toLowerCase() === lower)) return 'taken';
  return null;
}

export const NAME_LIMITS = { min: NAME_MIN, max: NAME_MAX };

export function createCharacter(account: string, name: string, classId: ClassId, look: Appearance): Character | null {
  const r = roster(account);
  if (r.characters.length >= MAX_CHARACTERS || nameProblem(account, name) !== null) return null;
  const character: Character = {
    id: `c${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`,
    name,
    classId,
    look: { ...look },
    exp: 0,
    createdAt: Date.now(),
    runs: 0,
    wins: 0,
    bestKills: 0,
    fastestWin: null,
    lastRun: null,
  };
  r.characters.push(character);
  r.selected = character.id;
  writeRoster(account, r);
  return character;
}

export function deleteCharacter(account: string, id: string): void {
  const r = roster(account);
  r.characters = r.characters.filter((c) => c.id !== id);
  if (r.selected === id) r.selected = r.characters[0]?.id ?? null;
  writeRoster(account, r);
}

/** Marks the last-run report as shown, so the lobby shows it only once. */
export function markLastRunSeen(account: string, id: string): void {
  const character = roster(account).characters.find((c) => c.id === id);
  if (!character?.lastRun || character.lastRun.seen) return;
  character.lastRun.seen = true;
  writeRoster(account, roster(account));
}

/** The character playing the current run; finished runs are credited to it. */
let active: { account: string; id: string } | null = null;

export function setActiveCharacter(account: string, id: string): void {
  active = { account, id };
}

/** Who is playing the current run (the account name and the character id), or null without one. */
export function activeSession(): { account: string; id: string } | null {
  return active;
}

/** The active character as saved now (its level may have gone up since the run started), or null. */
export function activeCharacter(): Character | null {
  if (!active) return null;
  const id = active.id;
  return roster(active.account).characters.find((c) => c.id === id) ?? null;
}

/**
 * Admin panel (testing only): sets the active character's saved level. Returns false when the run was
 * started without a character (for example from a test link).
 */
export function adminSaveCharLevel(level: number): boolean {
  if (!active) return false;
  const r = roster(active.account);
  const id = active.id;
  const character = r.characters.find((c) => c.id === id);
  if (!character) return false;
  character.exp = charExpForLevel(level);
  writeRoster(active.account, r);
  return true;
}

/** Adds a finished run to the active character: EXP toward its level and its records. */
export function creditRun(run: RunSummary): void {
  if (!active) return;
  const r = roster(active.account);
  const id = active.id;
  const character = r.characters.find((c) => c.id === id);
  if (!character) return;
  const levelBefore = charLevel(character);
  const exp = runCharExp(run);
  character.exp += exp;
  character.runs++;
  character.bestKills = Math.max(character.bestKills, run.kills);
  if (run.won) {
    character.wins++;
    if (character.fastestWin === null || run.time < character.fastestWin) character.fastestWin = run.time;
  }
  // Several runs in a row (retry) add up until the lobby shows the report.
  const previous = character.lastRun && !character.lastRun.seen ? character.lastRun : null;
  character.lastRun = {
    exp: exp + (previous?.exp ?? 0),
    won: run.won || (previous?.won ?? false),
    levelBefore: previous?.levelBefore ?? levelBefore,
    levelAfter: charLevel(character),
    seen: false,
  };
  writeRoster(active.account, r);
}
