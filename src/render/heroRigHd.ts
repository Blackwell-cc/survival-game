import type { ClassId } from '../data/classes';
import { HERO_ANIMS, HERO_RIG, type Box, type ClassRig, type FrameRig, type HeroAnim } from '../data/heroAnchors';
import { FRAME, scaleBox } from './heroStyle';

/**
 * Hands, head and feet on a class's sheets at any frame size (docs/01 "ภาพคมขึ้น 2 เท่า"). The 64 px sheets use
 * src/data/heroAnchors.ts as it is. On the sharper 128 px sheets every frame Codex measured (N51,
 * art/prompts/54-hero-hd.md "Hands and head", read by vite.config.ts from docs/art-previews/n51-hero-hd-sheets.json;
 * restart the dev server after it lands) wins; any frame it doesn't list uses heroAnchors.ts doubled, which is
 * exact for 64 px art enlarged to fill an unfinished HD set.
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

export interface SheetRig {
  rig: ClassRig;
  /** The head's move per frame from the table, for the anims it covers (the others are found from the pixels). */
  shifts: Partial<Record<HeroAnim, Shift[]>>;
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
    frames: { idle: rig.frames.idle.map(frame), run: rig.frames.run.map(frame), attack: rig.frames.attack.map(frame), hurt: rig.frames.hurt.map(frame) },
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
  const result: SheetRig = { rig: doubled, shifts: {} };
  if (cell === FRAME * 2) {
    const idle = tableFrames(classId, 'idle');
    const ref = idle?.[0];
    // The hat brim: the head's middle on the brim row of idle frame 0; other frames move it with the head.
    const brimX = (p: HdPoints) => Math.round((p.head[0] + p.head[2]) / 2);
    const brim: Point = ref ? [brimX(ref), ref.brim] : doubled.brim;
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
      if (ref) result.shifts[anim] = points.map((p) => [brimX(p) - brim[0], p.brim - brim[1]] as const);
    }
    result.rig = { ...doubled, brim, neckY: ref ? ref.head[3] + 1 : doubled.neckY, frames };
  }
  cache.set(key, result);
  return result;
}
