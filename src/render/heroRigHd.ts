import type { ClassId } from '../data/classes';
import { HERO_ANIMS, HERO_RIG, type Box, type ClassRig, type FrameRig, type HeroAnim } from '../data/heroAnchors';
import { FRAME, scaleBox } from './heroStyle';

/**
 * Hands, head and feet on a class's sheets at any frame size (docs/01 "ภาพคมขึ้น 2 เท่า"). The 64 px sheets use
 * src/data/heroAnchors.ts as it is. On the sharper 128 px sheets every frame Codex measured (N51,
 * art/prompts/54-hero-hd.md "Hands and head", read by vite.config.ts from docs/art-previews/n51-hero-hd-sheets.json;
 * restart the dev server after it lands) wins; any frame it doesn't list uses heroAnchors.ts doubled, which is
 * exact for 64 px art enlarged to fill an unfinished HD set.
 *
 * The 192 px HERO5 sheets (art/prompts/58) are new characters, not the old ones redrawn, so heroAnchors.ts scaled
 * up means nothing there: every pose comes from Codex's measurements (docs/art-previews/hero5-runtime-v2.json, read by
 * vite.config.ts). A pose it lacks falls back to the scaled points only so nothing breaks.
 */

type Point = readonly [number, number];
type Shift = readonly [dx: number, dy: number];

/** One frame of Codex's table, in the frame's own pixels. */
interface HdPoints {
  grip: Point;
  angle: number;
  front: boolean;
  fist: Box;
  head: Box;
  /** The row a hat brim sits on. */
  brim: number;
  /** Where the shield centres (Warrior). */
  offhand?: Point;
}

/** One HERO5 frame's points in sheet px, boxes inclusive (vite.config.ts hero5Points). */
export interface PosePoints {
  grip: Point;
  /** Weapon direction, degrees clockwise from straight up. */
  angle: number;
  fist: Box;
  /** The head with its hat or hood. */
  head: Box;
  body: Box;
  brim: number;
  offhand: Point | null;
  /** Where a skill effect leaves the weapon: sword tip, staff gem, bow or blade. */
  emitter: Point;
  /** A frame where the swing or spell lets go. */
  release: boolean;
}

export interface SheetRig {
  rig: ClassRig;
  /** The head's move per frame from the table, for the anims it covers (the others are found from the pixels). */
  shifts: Partial<Record<HeroAnim, Shift[]>>;
  /** Codex's measured points per pose (HERO5 only). */
  points?: Partial<Record<HeroAnim, PosePoints[]>>;
}

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const point = (v: unknown): v is Point => Array.isArray(v) && v.length === 2 && v.every(num);
const box = (v: unknown): v is Box => Array.isArray(v) && v.length === 4 && v.every(num);

function readPoints(v: unknown): HdPoints | null {
  if (!v || typeof v !== 'object') return null;
  const p = v as Record<string, unknown>;
  if (!point(p.grip) || !num(p.angle) || !box(p.fist) || !box(p.head) || !num(p.brim)) return null;
  return {
    grip: p.grip,
    angle: p.angle,
    front: p.front !== false,
    fist: p.fist,
    head: p.head,
    brim: p.brim,
    offhand: point(p.offhand) ? p.offhand : undefined,
  };
}

/** The table's frames for one class and anim, or null when it has none or any frame is malformed. */
function tableFrames(classId: ClassId, anim: HeroAnim): HdPoints[] | null {
  const table = typeof __HERO_HD_POINTS__ === 'undefined' ? undefined : __HERO_HD_POINTS__[classId];
  const frames = table && typeof table === 'object' ? (table as Record<string, unknown>)[anim] : undefined;
  if (!Array.isArray(frames) || frames.length === 0) return null;
  const read = frames.map(readPoints);
  return read.every((p): p is HdPoints => p !== null) ? read : null;
}

function readPose(v: unknown): PosePoints | null {
  if (!v || typeof v !== 'object') return null;
  const p = v as Record<string, unknown>;
  if (!point(p.grip) || !num(p.angle) || !box(p.fist) || !box(p.head) || !box(p.body) || !num(p.brim) || !point(p.emitter)) return null;
  return {
    grip: p.grip,
    angle: p.angle,
    fist: p.fist,
    head: p.head,
    body: p.body,
    brim: p.brim,
    offhand: point(p.offhand) ? p.offhand : null,
    emitter: p.emitter,
    release: p.release === true,
  };
}

/** The HERO5 points of one class and pose, or null when there are none or any frame is malformed. */
function hero5Frames(classId: ClassId, anim: HeroAnim): PosePoints[] | null {
  const table = typeof __HERO5_POINTS__ === 'undefined' ? undefined : __HERO5_POINTS__[classId];
  const frames = table && typeof table === 'object' ? (table as Record<string, unknown>)[anim] : undefined;
  if (!Array.isArray(frames) || frames.length === 0) return null;
  const read = frames.map(readPose);
  return read.every((p): p is PosePoints => p !== null) ? read : null;
}

/** The hat brim's middle: the head box's middle on the brim row. */
const brimX = (head: Box) => Math.round((head[0] + head[2]) / 2);

/** HERO5: every pose Codex measured; the hat brim and neck from idle frame 0, like the other sheets. */
function hero5Rig(classId: ClassId, scaled: ClassRig): SheetRig | null {
  const idle = hero5Frames(classId, 'idle');
  if (!idle) return null;
  const ref = idle[0];
  const brim: Point = [brimX(ref.head), ref.brim];
  const frames = { ...scaled.frames };
  const shifts: SheetRig['shifts'] = {};
  const points: SheetRig['points'] = {};
  for (const anim of HERO_ANIMS) {
    const pose = hero5Frames(classId, anim);
    if (!pose) continue;
    points[anim] = pose;
    frames[anim] = pose.map((p) => ({
      hand: { x: p.grip[0], y: p.grip[1], angle: p.angle, front: true, fist: p.fist },
      offhand: p.offhand ? { x: p.offhand[0], y: p.offhand[1], rx: 24, ry: 24 } : undefined,
      // Not measured on HERO5: no worn boots or legs are drawn on these sheets yet (docs/06 "HERO5").
      feet: [],
      legTop: p.body[3] + 1,
    }));
    shifts[anim] = pose.map((p) => [brimX(p.head) - brim[0], p.brim - brim[1]] as const);
  }
  return { rig: { brim, neckY: ref.head[3] + 1, frames }, shifts, points };
}

/** heroAnchors.ts measured on 64 px frames, for frames `k` times bigger. */
function scaleRig(rig: ClassRig, k: number): ClassRig {
  const frame = (fr: FrameRig): FrameRig => ({
    hand: { ...fr.hand, x: fr.hand.x * k, y: fr.hand.y * k, fist: scaleBox(fr.hand.fist, k) },
    // A centre between pixels stays between the same pixels.
    offhand: fr.offhand && { x: (fr.offhand.x + 0.5) * k - 0.5, y: (fr.offhand.y + 0.5) * k - 0.5, rx: fr.offhand.rx * k, ry: fr.offhand.ry * k },
    feet: fr.feet.map((b) => scaleBox(b, k)),
    legTop: fr.legTop * k,
  });
  return {
    brim: [rig.brim[0] * k, rig.brim[1] * k],
    neckY: rig.neckY * k,
    face: rig.face && scaleBox(rig.face, k),
    frames: Object.fromEntries(HERO_ANIMS.map((anim) => [anim, rig.frames[anim].map(frame)])) as Record<HeroAnim, FrameRig[]>,
  };
}

const cache = new Map<string, SheetRig>();

/** The rig for a class's sheets with `cell` px frames. */
export function sheetRig(classId: ClassId, cell: number): SheetRig {
  const key = `${classId}:${cell}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const k = cell / FRAME;
  const doubled = k === 1 ? HERO_RIG[classId] : scaleRig(HERO_RIG[classId], k);
  let result: SheetRig = { rig: doubled, shifts: {} };
  if (cell === FRAME * 3) result = hero5Rig(classId, doubled) ?? result;
  if (cell === FRAME * 2) {
    const idle = tableFrames(classId, 'idle');
    const ref = idle?.[0];
    // The hat brim: the head's middle on the brim row of idle frame 0; other frames move it with the head.
    const brim: Point = ref ? [brimX(ref.head), ref.brim] : doubled.brim;
    const frames = { ...doubled.frames };
    for (const anim of HERO_ANIMS) {
      const points = tableFrames(classId, anim);
      if (!points) continue;
      frames[anim] = points.map((p, f) => {
        const old = doubled.frames[anim][Math.min(f, doubled.frames[anim].length - 1)];
        const shield = p.offhand ?? (old.offhand ? ([old.offhand.x, old.offhand.y] as const) : null);
        return {
          hand: { x: p.grip[0], y: p.grip[1], angle: p.angle, front: p.front, fist: p.fist },
          offhand: shield ? { x: shield[0], y: shield[1], rx: 8 * k, ry: 8 * k } : undefined,
          // Feet and legs aren't in the table: outfits keep the art's colors on HD sheets for now (heroGear CLOTHES_HD).
          feet: old.feet,
          legTop: old.legTop,
        };
      });
      if (ref) result.shifts[anim] = points.map((p) => [brimX(p.head) - brim[0], p.brim - brim[1]] as const);
    }
    result.rig = { ...doubled, brim, neckY: ref ? ref.head[3] + 1 : doubled.neckY, frames };
  }
  cache.set(key, result);
  return result;
}
