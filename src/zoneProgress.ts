import { ZONES, isZoneStageId, zoneById, type ZoneDef, type ZoneId, type ZoneStage, type ZoneStageId } from './data/zones';

/**
 * Which stages each character has cleared, saved on this device (phase 3 moves it to the server with the rest of
 * the character, docs/05-tech.md). Clearing stage N opens stage N+1; clearing stage 10 plus the character level opens
 * the next zone. Every storage access is wrapped, and what is read back is cleaned like src/characters.ts does, so a
 * broken or hand-edited save never crashes the map.
 */

export interface StageRecord {
  /** 1–3: 1 for a clear, 2 for finishing with more than half the hero's HP left, 3 for finishing healthy with the objective safe too. */
  stars: number;
  /** Fastest clear in seconds. */
  best: number;
  clears: number;
}

export type ZoneProgress = Partial<Record<ZoneStageId, StageRecord>>;

/** What a finished run tells the progress: how it ended and how healthy the hero and the wagon or farm were. */
export interface StageResult {
  won: boolean;
  time: number;
  /** Hero HP left, 0–1. */
  hpRatio: number;
  /** Wagon or farm HP left, or crates kept (0–1); null on stages without an objective. */
  objectiveRatio: number | null;
}

const key = (account: string, characterId: string) => `upclass.zones.v1.${account.trim().toLowerCase()}.${characterId}`;

/** In-memory copy, so blocked storage still remembers clears for this visit. */
const cache = new Map<string, ZoneProgress>();

// Another tab saved stage progress: drop our copy so clears made there are not written over from here.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === null) cache.clear();
    else if (e.key.startsWith('upclass.zones.v1.')) cache.delete(e.key);
  });
}

function whole(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN;
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.floor(n))) : fallback;
}

function clean(value: unknown): ZoneProgress {
  const out: ZoneProgress = {};
  if (typeof value !== 'object' || value === null) return out;
  for (const [id, raw] of Object.entries(value as Record<string, unknown>)) {
    if (!isZoneStageId(id) || typeof raw !== 'object' || raw === null) continue;
    const r = raw as Record<string, unknown>;
    const best = typeof r.best === 'number' && Number.isFinite(r.best) && r.best > 0 ? Math.min(r.best, 1e6) : 0;
    out[id] = { stars: whole(r.stars, 1, 3, 1), best, clears: whole(r.clears, 1, 1e6, 1) };
  }
  return out;
}

/** A deleted character's progress: removed from storage and memory. */
export function forgetProgress(account: string, characterId: string): void {
  const id = key(account, characterId);
  cache.delete(id);
  try {
    localStorage.removeItem(id);
  } catch {
    // Blocked storage: nothing was saved there anyway.
  }
}

export function loadProgress(account: string, characterId: string): ZoneProgress {
  const id = key(account, characterId);
  const known = cache.get(id);
  if (known) return known;
  let progress: ZoneProgress = {};
  try {
    const raw = localStorage.getItem(id);
    if (raw) progress = clean(JSON.parse(raw));
  } catch {
    // Blocked or broken storage: start with nothing cleared.
  }
  cache.set(id, progress);
  return progress;
}

function save(account: string, characterId: string, progress: ZoneProgress): void {
  try {
    localStorage.setItem(key(account, characterId), JSON.stringify(progress));
  } catch {
    // Not saving is acceptable; the clear still counts until the page closes.
  }
}

/**
 * Admin tools (testing only, src/ui/hubAdmin.ts): mark every stage of the finished zones as cleared with one star (the ones
 * already cleared keep their record), so the whole map opens. Returns how many stages were newly cleared.
 */
export function adminClearAllStages(account: string, characterId: string): number {
  const progress = loadProgress(account, characterId);
  let added = 0;
  for (const zone of ZONES) {
    if (!zone.ready) continue;
    for (const stage of zone.stages) {
      if (progress[stage.id]) continue;
      progress[stage.id] = { stars: 1, best: stage.durationSec, clears: 1 };
      added++;
    }
  }
  if (added > 0) save(account, characterId, progress);
  return added;
}

/** Admin tools: forget every stage clear of this character (the map goes back to stage 1). */
export function adminForgetStages(account: string, characterId: string): void {
  const progress = loadProgress(account, characterId);
  for (const id of Object.keys(progress) as ZoneStageId[]) delete progress[id];
  save(account, characterId, progress);
}

/** Stars for a win: see StageRecord. */
export function starsFor(result: StageResult): number {
  if (!result.won) return 0;
  const objectiveOk = result.objectiveRatio === null || result.objectiveRatio >= 0.6;
  if (result.hpRatio >= 0.8 && objectiveOk) return 3;
  if (result.hpRatio >= 0.5) return 2;
  return 1;
}

/** Records a finished run of a zone stage. Returns the new record when it was a win, else null. */
export function recordStage(account: string, characterId: string, stageId: ZoneStageId, result: StageResult): StageRecord | null {
  if (!result.won) return null;
  const progress = loadProgress(account, characterId);
  const old = progress[stageId];
  const stars = Math.max(old?.stars ?? 0, starsFor(result));
  const best = old && old.best > 0 ? Math.min(old.best, result.time) : result.time;
  const record: StageRecord = { stars: Math.max(1, stars), best, clears: (old?.clears ?? 0) + 1 };
  progress[stageId] = record;
  save(account, characterId, progress);
  return record;
}

export function isCleared(progress: ZoneProgress, stageId: ZoneStageId): boolean {
  return progress[stageId] !== undefined;
}

/** The zone's ten stages are all cleared, or at least its last one: that is what opens the next zone. */
export function zoneCleared(progress: ZoneProgress, zone: ZoneDef): boolean {
  const last = zone.stages[zone.stages.length - 1];
  return last !== undefined && isCleared(progress, last.id);
}

export function clearedCount(progress: ZoneProgress, zone: ZoneDef): number {
  let n = 0;
  for (const stage of zone.stages) if (isCleared(progress, stage.id)) n++;
  return n;
}

/**
 * Why a zone is shut: 'soon' (not built yet), 'level' (character level too low), 'previous' (the zone before is
 * not cleared), or null when it is open.
 */
export function zoneLock(progress: ZoneProgress, zone: ZoneDef, charLevel: number): 'soon' | 'level' | 'previous' | null {
  if (!zone.ready) return 'soon';
  if (charLevel < zone.unlockLevel) return 'level';
  const before = zone.after ? zoneById(zone.after) : null;
  if (before && !zoneCleared(progress, before)) return 'previous';
  return null;
}

/** A stage is open when the zone is and the stage before it is cleared (stage 1 is always open in an open zone). */
export function stageOpen(progress: ZoneProgress, stage: ZoneStage): boolean {
  if (stage.index === 1) return true;
  const zone = zoneById(stage.zone);
  const before = zone?.stages[stage.index - 2];
  return before !== undefined && isCleared(progress, before.id);
}

/** The stage the player should try next in a zone: the first open one that is not cleared yet, or null when all are cleared. */
export function nextToPlay(progress: ZoneProgress, zone: ZoneDef): ZoneStage | null {
  return zone.stages.find((s) => !isCleared(progress, s.id) && stageOpen(progress, s)) ?? null;
}

/** The zone a player is probably working on: the first open zone that is not cleared. */
export function currentZone(progress: ZoneProgress, charLevel: number): ZoneId {
  for (const zone of ZONES) {
    if (zoneLock(progress, zone, charLevel) === null && !zoneCleared(progress, zone)) return zone.id;
  }
  return 'meadow';
}
