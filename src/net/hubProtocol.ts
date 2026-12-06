import { cleanAppearance, type Appearance } from '../data/appearance';
import { isClassId, type ClassId } from '../data/classes';
import { TOWN_H, TOWN_W } from '../data/town';

/**
 * The online village's shared rules (docs/05-tech.md "หมู่บ้านออนไลน์ (ต้นแบบ)"), used by both the
 * server (server/hubRoom.ts) and the game (src/net/hubNet.ts). Pure TypeScript: no Phaser and no
 * network code, so both sides check messages the same way.
 */

export const HUB_ROOM = 'hub';
export const HUB_PORT = 2567;
/**
 * Bump when the join or move rules change (a new class, new look options, new fields). The server turns away a
 * client with another number, and that client asks the player to reload instead of retrying forever.
 */
export const HUB_PROTOCOL = 1;
/** The close code the server uses for "your game is a different version". */
export const HUB_OUTDATED = 4426;
/** One village holds this many; the server opens another copy of the village when it is full. */
export const HUB_MAX_PLAYERS = 30;
/** How often a client sends its own position while it moves (per second). */
export const HUB_SEND_RATE = 10;
/** Same name rule as character creation (src/characters.ts NAME_MIN/NAME_MAX). */
export const NAME_MIN = 2;
export const NAME_MAX = 12;
/** Room for Thai vowels and tone marks on top of the 12 letters, but no endless stacks of marks. */
const NAME_MAX_CODE_POINTS = NAME_MAX * 3;

/** What a player sends when joining the village. */
export interface HubJoin {
  /** HUB_PROTOCOL of the sender's game. */
  v: number;
  name: string;
  classId: ClassId;
  look: Appearance;
  x: number;
  y: number;
  faceX: number;
}

/** A position update from a player. */
export interface HubMove {
  x: number;
  y: number;
  faceX: number;
  moving: boolean;
  /** The sender's clock in ms when it sent this, so others can replay its steps evenly spaced. */
  t: number;
}

/** What everyone sees of one player (the server sends it as PlayerState, src/net/hubState.ts). */
export interface HubPlayerView extends HubMove {
  name: string;
  classId: string;
  look: Appearance;
}

function graphemes(text: string): number {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    return Array.from(new Intl.Segmenter('th', { granularity: 'grapheme' }).segment(text)).length;
  }
  return Array.from(text).length;
}

/** Keeps letters, marks and digits only (like character creation); null when the name is too short or long. */
export function cleanName(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const name = value.normalize('NFC').replace(/[^\p{L}\p{M}\p{N}]/gu, '');
  const length = graphemes(name);
  if (length < NAME_MIN || length > NAME_MAX || Array.from(name).length > NAME_MAX_CODE_POINTS) return null;
  return name;
}

export function clampX(x: number): number {
  return Math.round(Math.min(TOWN_W, Math.max(0, x)));
}

export function clampY(y: number): number {
  return Math.round(Math.min(TOWN_H, Math.max(0, y)));
}

function finite(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/** Reads a join request, or null if it can't be used. Unknown looks fall back to the default look. */
export function cleanJoin(value: unknown): HubJoin | null {
  if (typeof value !== 'object' || value === null) return null;
  const source = value as Record<string, unknown>;
  const name = cleanName(source.name);
  if (!name || !isClassId(source.classId) || !finite(source.x) || !finite(source.y)) return null;
  return {
    v: finite(source.v) ? source.v : 0,
    name,
    classId: source.classId,
    look: cleanAppearance(source.look),
    x: clampX(source.x),
    y: clampY(source.y),
    faceX: source.faceX === -1 ? -1 : 1,
  };
}

/** Reads a position update, or null if it can't be used. Positions are kept inside the village. */
export function cleanMove(value: unknown): HubMove | null {
  if (typeof value !== 'object' || value === null) return null;
  const source = value as Record<string, unknown>;
  if (!finite(source.x) || !finite(source.y)) return null;
  const t = finite(source.t) ? Math.floor(source.t) >>> 0 : 0;
  return { x: clampX(source.x), y: clampY(source.y), faceX: source.faceX === -1 ? -1 : 1, moving: source.moving === true, t };
}
