import type { ClassId } from './classes';

/**
 * Where worn gear sits on each frame of each hero sheet (docs/06 "แสดงของที่สวมบนตัวละคร"). Hands, shields and
 * feet were measured on the class sheets (hero_<class>_default_*); Codex's weapon-free base sheets
 * (hero_<class>_base_*, N20) keep the same poses and pixel positions. The Mage head (brim, neck, face) is
 * measured on the N20 base idle frame 0, where the Mage has a full bare head instead of the drawn-in hat.
 * Coordinates are pixels inside one 64×64 frame, facing right (the game flips the finished frame for left).
 */

/** A hero sheet's pose. The 64 px sheets have the first four; HERO5 adds a spell cast and a fall (art/prompts/58). */
export type HeroAnim = 'idle' | 'run' | 'attack' | 'cast' | 'hurt' | 'death';
export const HERO_ANIMS: readonly HeroAnim[] = ['idle', 'run', 'attack', 'cast', 'hurt', 'death'];

/** Inclusive pixel box: x0, y0, x1, y1. */
export type Box = readonly [number, number, number, number];

export interface HandPose {
  /** The grip: the pixel the middle of a weapon's handle sits on (`wpn_*.png` pixel (12, 30)). */
  x: number;
  y: number;
  /** Degrees clockwise from pointing straight up: 0 up, 90 right, 180 down. */
  angle: number;
  /** In front of the body (true) or behind it. */
  front: boolean;
  /** The fingers: these body pixels are drawn again over the weapon so the hand holds it. */
  fist: Box;
}

/** An ellipse: center and half-width, half-height. */
export interface Oval {
  x: number;
  y: number;
  rx: number;
  ry: number;
}

export interface FrameRig {
  hand: HandPose;
  /** The left-hand item drawn into the sheet (the Warrior's shield): never armour, recolored by the left-hand look. */
  offhand?: Oval;
  /** Boots, one box per foot. */
  feet: readonly Box[];
  /** First row of the legs (below the tabard or robe hem); boots win over legs inside their boxes. */
  legTop: number;
}

export interface ClassRig {
  /** Where a hat's brim center sits on idle frame 0 (`hat_*.png` pixel (16, 22)); it follows the head in other frames. */
  brim: readonly [number, number];
  /** Rows above this on idle frame 0 are head and hat, never clothing (moves with the head). */
  neckY: number;
  /** Mouth and chin on idle frame 0: never clothing even when the head dips below neckY (moves with the head). */
  face?: Box;
  frames: Record<HeroAnim, readonly FrameRig[]>;
}

/** A rig measured on the 64 px sheets, which have no cast or fall: those borrow the attack and hurt points. */
type LegacyRig = Omit<ClassRig, 'frames'> & { frames: Record<'idle' | 'run' | 'attack' | 'hurt', readonly FrameRig[]> };
const legacy = (rig: LegacyRig): ClassRig => ({ ...rig, frames: { ...rig.frames, cast: rig.frames.attack, death: rig.frames.hurt } });

const W_FEET: readonly Box[] = [
  [21, 50, 29, 54],
  [32, 50, 41, 54],
];
const M_FEET: readonly Box[] = [
  [17, 47, 26, 54],
  [31, 47, 43, 54],
];

export const HERO_RIG: Record<ClassId, ClassRig> = {
  warrior: legacy({
    brim: [30, 20],
    neckY: 27,
    face: [30, 23, 38, 28],
    frames: {
      idle: [
        { hand: { x: 42, y: 36, angle: 26, front: true, fist: [39, 33, 44, 38] }, offhand: { x: 21.5, y: 37.5, rx: 8, ry: 8 }, feet: W_FEET, legTop: 46 },
        { hand: { x: 42, y: 37, angle: 26, front: true, fist: [39, 34, 44, 39] }, offhand: { x: 21.5, y: 38, rx: 8, ry: 8 }, feet: W_FEET, legTop: 46 },
      ],
      run: [
        { hand: { x: 40, y: 35, angle: 25, front: true, fist: [37, 32, 43, 37] }, offhand: { x: 20.5, y: 36.5, rx: 8, ry: 8 }, feet: [[12, 45, 20, 52], [30, 48, 41, 54]], legTop: 45 },
        { hand: { x: 40, y: 35, angle: 25, front: true, fist: [37, 32, 43, 37] }, offhand: { x: 21, y: 36.5, rx: 8, ry: 8 }, feet: [[20, 49, 29, 54], [27, 43, 37, 49]], legTop: 44 },
        { hand: { x: 40, y: 36, angle: 25, front: true, fist: [37, 33, 43, 38] }, offhand: { x: 20, y: 36, rx: 8, ry: 8 }, feet: [[13, 47, 20, 53], [31, 46, 41, 54]], legTop: 45 },
        { hand: { x: 40, y: 35, angle: 25, front: true, fist: [37, 32, 43, 37] }, offhand: { x: 20.5, y: 36.5, rx: 8, ry: 8 }, feet: [[17, 48, 26, 54], [27, 43, 36, 49]], legTop: 44 },
      ],
      attack: [
        { hand: { x: 42, y: 27, angle: -5, front: true, fist: [40, 26, 46, 31] }, offhand: { x: 26, y: 34.5, rx: 8, ry: 8 }, feet: W_FEET, legTop: 46 },
        { hand: { x: 38, y: 35, angle: 90, front: true, fist: [35, 32, 40, 38] }, offhand: { x: 27, y: 36.5, rx: 8, ry: 8 }, feet: W_FEET, legTop: 46 },
        { hand: { x: 39, y: 38, angle: 121, front: true, fist: [36, 35, 41, 40] }, offhand: { x: 23, y: 37.5, rx: 8, ry: 8 }, feet: W_FEET, legTop: 46 },
      ],
      hurt: [{ hand: { x: 35, y: 36, angle: 131, front: true, fist: [32, 33, 37, 38] }, offhand: { x: 29, y: 31.5, rx: 8, ry: 8 }, feet: [[21, 51, 29, 54], [32, 47, 41, 51]], legTop: 46 }],
    },
  }),
  mage: legacy({
    // N20 base idle 0: hairline at row 13, eyes on rows 15–17, head top at row 2. The brim sits one row above the
    // hairline so a hat's brim clears the eyes, as on the Warrior (brim 3 rows above the eyes). The head never
    // rises in any frame, so a hat gets at most 12 rows above its brim here (HAT_ART.maxRise).
    brim: [31, 12],
    neckY: 21,
    face: [25, 13, 38, 20],
    frames: {
      idle: [
        { hand: { x: 16, y: 29, angle: -4, front: true, fist: [14, 27, 22, 31] }, feet: M_FEET, legTop: 44 },
        { hand: { x: 16, y: 30, angle: -4, front: true, fist: [14, 28, 22, 32] }, feet: M_FEET, legTop: 44 },
      ],
      run: [
        { hand: { x: 18, y: 30, angle: -3, front: true, fist: [16, 28, 23, 32] }, feet: [[15, 45, 23, 53], [32, 45, 44, 54]], legTop: 43 },
        { hand: { x: 18, y: 30, angle: -3, front: true, fist: [16, 28, 23, 32] }, feet: [[21, 46, 28, 53], [28, 47, 38, 54]], legTop: 44 },
        { hand: { x: 19, y: 30, angle: -3, front: true, fist: [17, 28, 24, 32] }, feet: [[16, 45, 25, 54], [33, 45, 47, 53]], legTop: 44 },
        { hand: { x: 18, y: 30, angle: -3, front: true, fist: [16, 28, 23, 32] }, feet: [[20, 44, 30, 54], [32, 44, 45, 50]], legTop: 44 },
      ],
      attack: [
        { hand: { x: 20, y: 33, angle: -15, front: true, fist: [18, 31, 24, 35] }, feet: M_FEET, legTop: 44 },
        { hand: { x: 39, y: 31, angle: 51, front: true, fist: [36, 28, 44, 34] }, feet: M_FEET, legTop: 44 },
        { hand: { x: 39, y: 31, angle: 51, front: true, fist: [36, 28, 44, 34] }, feet: M_FEET, legTop: 44 },
      ],
      hurt: [{ hand: { x: 31, y: 33, angle: 51, front: true, fist: [28, 30, 36, 36] }, feet: M_FEET, legTop: 44 }],
    },
  }),
};
