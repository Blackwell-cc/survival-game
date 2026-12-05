import type { ClassId } from '../data/classes';
import type { HeroAnim } from '../data/heroAnchors';

/**
 * TEMPORARY (delete this file when Codex's weapon-free body sheets `hero_<class>_base_*` arrive, docs/06
 * "แสดงของที่สวมบนตัวละคร"). The current class sheets have the sword or staff drawn in. To show another weapon
 * the game erases the drawn one: every pixel near one of these lines whose color is one of the weapon's colors
 * goes, the holes inside the body are filled from the pixels around them, and the body edge gets its outline back.
 */

/** A line from (x0, y0) to (x1, y1); pixels within `r` of it are erased when their color is in `colors`. */
export type StripLine = readonly [x0: number, y0: number, x1: number, y1: number, r: number, colors: ColorSet];

type ColorSet = 'blade' | 'hilt' | 'trail' | 'shaft' | 'crystal' | 'glow';

/** The weapon's colors in each class's art. */
const COLORS: Record<ClassId, Partial<Record<ColorSet, readonly string[]>>> = {
  warrior: {
    // outline, steel ramp, the dark brown edge pixels along the blade
    blade: ['#391e24', '#716374', '#a699ad', '#d0c7d4', '#fff8ed', '#5b302c', '#714c3e'],
    // outline, gold guard, red gem, dark grip and pommel
    hilt: ['#391e24', '#ffbf2d', '#ce313e', '#941e2d', '#5b302c', '#691d2c', '#714c3e', '#813e31'],
    // the white swing trail of the slash frame
    trail: ['#fff8ed', '#d0c7d4'],
  },
  mage: {
    // outline, wood ramp
    shaft: ['#24172e', '#4b2b33', '#794939', '#aa6747', '#d89269'],
    // outline, crystal colors (they share the robe purples, so crystal lines stay away from the robe)
    crystal: ['#24172e', '#352a49', '#4a3f66', '#695281', '#9895aa', '#cfc6d5', '#606fb6', '#9de1ff', '#fff8ed', '#fff1ff'],
    // the spark the casting frames show at the staff's tip
    glow: ['#9de1ff', '#606fb6', '#fff8ed', '#fff1ff', '#cfc6d5'],
  },
};

export function stripColors(classId: ClassId, set: ColorSet): readonly string[] {
  return COLORS[classId][set] ?? [];
}

/** Lines over the drawn-in weapon, per frame. The hand that holds it is left out (it stays, holding the new one). */
export const STRIP: Record<ClassId, Partial<Record<HeroAnim, readonly (readonly StripLine[])[]>>> = {
  warrior: {
    idle: [
      [[43.5, 30, 49.5, 16, 3.2, 'blade'], [41, 31, 47, 35, 1.5, 'hilt'], [39, 39, 41, 41, 1.3, 'hilt']],
      [[42.5, 31, 49, 17, 3.4, 'blade'], [41, 32, 47, 35, 1.5, 'hilt'], [39, 40, 41, 41, 1.3, 'hilt']],
    ],
    run: [
      [[41.5, 30, 48, 16, 3.2, 'blade'], [39, 31, 46, 34, 1.5, 'hilt'], [37, 37, 39, 39, 1.3, 'hilt']],
      [[40.5, 30, 48, 17, 3.2, 'blade'], [39, 31, 46, 34, 1.5, 'hilt'], [37, 37, 39, 39, 1.3, 'hilt']],
      [[40.5, 31, 48, 19, 3.2, 'blade'], [40, 32, 47, 35, 1.5, 'hilt'], [38, 39, 40, 41, 1.3, 'hilt']],
      [[40.5, 30, 47.5, 17, 3.2, 'blade'], [39, 31, 46, 34, 1.5, 'hilt'], [37, 37, 39, 39, 1.3, 'hilt']],
    ],
    attack: [
      [[38.5, 23, 39.5, 7, 2.4, 'blade'], [37, 25, 47, 25, 1.5, 'hilt']],
      [[42, 34, 59, 34, 2, 'blade'], [41, 30, 41, 39, 1.5, 'hilt'], [44, 27, 50, 27, 1.6, 'trail'], [50, 28, 56, 29, 1.6, 'trail'], [56, 30, 61, 33, 1.6, 'trail']],
      [[43, 37, 58, 49, 2.4, 'blade'], [40, 34, 42, 41, 1.5, 'hilt']],
    ],
    hurt: [[[38, 36, 50, 48, 2.6, 'blade'], [35, 37, 39, 33, 1.3, 'hilt']]],
  },
  mage: {
    idle: [
      [[15, 17, 15, 21, 2.6, 'crystal'], [15, 21, 17, 27, 1.6, 'shaft'], [18, 33, 20, 44, 1.6, 'shaft']],
      [[15, 18, 15, 22, 2.6, 'crystal'], [15, 22, 17, 28, 1.6, 'shaft'], [18, 34, 19, 44, 1.6, 'shaft']],
    ],
    run: [
      [[16, 19, 16, 23, 2.6, 'crystal'], [16, 23, 18, 28, 1.6, 'shaft']],
      [[17, 18, 17, 22, 2.6, 'crystal'], [17, 22, 18, 27, 1.6, 'shaft']],
      [[19, 17, 19, 21, 2.6, 'crystal'], [19, 21, 20, 27, 1.6, 'shaft']],
      [[18, 18, 18, 22, 2.6, 'crystal'], [18, 22, 19, 27, 1.6, 'shaft']],
    ],
    attack: [
      [[15, 13, 16, 18, 2.6, 'crystal'], [16, 19, 19, 31, 1.6, 'shaft'], [21, 35, 24, 45, 1.6, 'shaft']],
      [[25, 41, 37, 33, 1.6, 'shaft'], [38, 32, 47, 26, 1.6, 'shaft'], [50, 17, 50, 26, 2.4, 'crystal'], [46, 23, 55, 23, 1.2, 'glow']],
      [[25, 41, 37, 33, 1.6, 'shaft'], [38, 32, 47, 26, 1.6, 'shaft'], [51, 19, 51, 26, 2.4, 'crystal'], [53, 20, 54, 21, 1.2, 'glow']],
    ],
    hurt: [[[17, 44, 29, 35, 1.6, 'shaft'], [37, 29, 42, 25, 1.6, 'shaft'], [44, 21, 44, 27, 2.4, 'crystal']]],
  },
};
