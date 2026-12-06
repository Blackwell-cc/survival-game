import { MATERIAL_IDS, type MaterialId } from './data/gear';
import { DAILY_BONUS, DAILY_COUNT, DAILY_POOL, JOURNEY, QUEST_BY_ID, type QuestDef, type QuestGoal, type QuestReward } from './data/quests';
import type { ZoneStageId } from './data/zones';
import type { Bag } from './sim/bag';
import type { RunSummary } from './sim/world';

/**
 * Quest progress for one character (src/data/quests.ts): saved on the character, counted from each finished run
 * (characters.ts creditRun), and claimed on the quest board. Pure functions on plain data, no storage or UI here.
 */

export interface QuestSlot {
  id: string;
  progress: number;
  claimed: boolean;
}

export interface QuestState {
  /** The local date ("2026-12-06") the daily quests belong to. */
  day: string;
  daily: QuestSlot[];
  /** The all-dailies bonus of `day` was paid. */
  bonus: boolean;
  /** Index of the current journey quest in JOURNEY (JOURNEY.length when the chain is done). */
  journey: number;
  /** Counted progress of the current journey quest (count goals only). */
  journeyProgress: number;
}

/** What the board shows for one quest. */
export interface QuestView {
  def: QuestDef;
  progress: number;
  need: number;
  done: boolean;
  claimed: boolean;
}

/** What a check needs to know about the character besides the run. */
export interface QuestContext {
  level: number;
  bag: Bag;
  /** Zone stages this character has already won. */
  cleared: (stage: ZoneStageId) => boolean;
}

export function freshQuests(): QuestState {
  return { day: '', daily: [], bonus: false, journey: 0, journeyProgress: 0 };
}

/** Reads quest progress from a save; anything broken starts over (journey kept when it is a sane number). */
export function cleanQuests(value: unknown): QuestState {
  if (typeof value !== 'object' || value === null) return freshQuests();
  const v = value as Record<string, unknown>;
  const count = (n: unknown, max: number) => (typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.min(max, Math.floor(n))) : 0);
  const daily: QuestSlot[] = [];
  if (Array.isArray(v.daily)) {
    for (const raw of v.daily.slice(0, DAILY_COUNT)) {
      if (typeof raw !== 'object' || raw === null) continue;
      const s = raw as Record<string, unknown>;
      if (typeof s.id !== 'string' || !DAILY_POOL.some((q) => q.id === s.id)) continue;
      daily.push({ id: s.id, progress: count(s.progress, 1e9), claimed: s.claimed === true });
    }
  }
  return {
    day: typeof v.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v.day) ? v.day : '',
    daily,
    bonus: v.bonus === true,
    journey: count(v.journey, JOURNEY.length),
    journeyProgress: count(v.journeyProgress, 1e9),
  };
}

/** Today's local date as YYYY-MM-DD: daily quests turn over at the player's own midnight. */
export function today(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Starts a new day's quests when the date changed: three from the pool, a different set per character and day. */
export function rollDay(state: QuestState, characterId: string, day = today()): boolean {
  if (state.day === day && state.daily.length === DAILY_COUNT) return false;
  let seed = hash(`${day}|${characterId}`);
  const pool = [...DAILY_POOL];
  const picked: QuestSlot[] = [];
  while (picked.length < DAILY_COUNT && pool.length > 0) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const [q] = pool.splice(seed % pool.length, 1);
    picked.push({ id: q.id, progress: 0, claimed: false });
  }
  state.day = day;
  state.daily = picked;
  state.bonus = false;
  return true;
}

/** How much of a goal is done: counted goals use `counted`, the rest look at the character as it is now. */
function measure(goal: QuestGoal, counted: number, ctx: QuestContext): { progress: number; need: number } {
  switch (goal.kind) {
    case 'clear':
      return { progress: ctx.cleared(goal.stage) ? 1 : 0, need: 1 };
    case 'level':
      return { progress: Math.min(goal.n, ctx.level), need: goal.n };
    case 'gear':
      return { progress: Math.min(goal.n, Object.values(ctx.bag.equipped).filter(Boolean).length), need: goal.n };
    case 'survive':
      return { progress: Math.min(goal.n, counted), need: goal.n };
    default:
      return { progress: Math.min(goal.n, counted), need: goal.n };
  }
}

/** What one finished run adds to a counted goal (`survive` keeps the longest run instead). */
function runAmount(goal: QuestGoal, run: RunSummary): number {
  switch (goal.kind) {
    case 'kills':
      return run.kills;
    case 'elites':
      return run.elites;
    case 'chests':
      return run.chests;
    case 'wins':
      return run.won ? 1 : 0;
    case 'runs':
      return 1;
    case 'survive':
      return Math.floor(run.time);
    default:
      return 0;
  }
}

function addRun(goal: QuestGoal, progress: number, run: RunSummary): number {
  const amount = runAmount(goal, run);
  return goal.kind === 'survive' ? Math.max(progress, amount) : progress + amount;
}

/** Counts a finished run toward the day's quests and the current journey quest. Returns true when anything moved. */
export function countRun(state: QuestState, characterId: string, run: RunSummary): boolean {
  rollDay(state, characterId);
  let moved = false;
  for (const slot of state.daily) {
    const def = QUEST_BY_ID.get(slot.id);
    if (!def || slot.claimed) continue;
    const next = addRun(def.goal, slot.progress, run);
    if (next !== slot.progress) {
      slot.progress = next;
      moved = true;
    }
  }
  const current = JOURNEY[state.journey];
  if (current) {
    const next = addRun(current.goal, state.journeyProgress, run);
    if (next !== state.journeyProgress) {
      state.journeyProgress = next;
      moved = true;
    }
  }
  return moved;
}

function view(def: QuestDef, counted: number, claimed: boolean, ctx: QuestContext): QuestView {
  const { progress, need } = measure(def.goal, counted, ctx);
  return { def, progress, need, done: progress >= need, claimed };
}

/** The board: the current journey quest (null when the chain is done) and the day's quests. */
export function questBoard(state: QuestState, characterId: string, ctx: QuestContext): { journey: QuestView | null; daily: QuestView[]; bonusReady: boolean } {
  rollDay(state, characterId);
  const current = JOURNEY[state.journey];
  const daily = state.daily.flatMap((slot) => {
    const def = QUEST_BY_ID.get(slot.id);
    return def ? [view(def, slot.progress, slot.claimed, ctx)] : [];
  });
  return {
    journey: current ? view(current, state.journeyProgress, false, ctx) : null,
    daily,
    bonusReady: !state.bonus && daily.length > 0 && daily.every((q) => q.claimed),
  };
}

/** How many rewards are waiting (for the badge on the Quests button). */
export function readyCount(state: QuestState, characterId: string, ctx: QuestContext): number {
  const board = questBoard(state, characterId, ctx);
  return (board.journey?.done ? 1 : 0) + board.daily.filter((q) => q.done && !q.claimed).length + (board.bonusReady ? 1 : 0);
}

/** Pays a finished quest into the bag. `which` is 'journey', 'bonus' or a daily quest's id. Returns the reward, or null. */
export function claim(state: QuestState, characterId: string, ctx: QuestContext, which: string): QuestReward | null {
  const board = questBoard(state, characterId, ctx);
  let reward: QuestReward | null = null;
  if (which === 'journey') {
    if (!board.journey?.done) return null;
    reward = board.journey.def.reward;
    state.journey++;
    state.journeyProgress = 0;
  } else if (which === 'bonus') {
    if (!board.bonusReady) return null;
    reward = DAILY_BONUS;
    state.bonus = true;
  } else {
    const slot = state.daily.find((s) => s.id === which);
    const shown = board.daily.find((q) => q.def.id === which);
    if (!slot || !shown || !shown.done || slot.claimed) return null;
    reward = shown.def.reward;
    slot.claimed = true;
  }
  payReward(ctx.bag, reward);
  return reward;
}

export function payReward(bag: Bag, reward: QuestReward): void {
  bag.coins += reward.coins;
  for (const id of MATERIAL_IDS) {
    const n = reward.mats?.[id as MaterialId] ?? 0;
    if (n > 0) bag.mats[id] = (bag.mats[id] ?? 0) + n;
  }
}

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}
