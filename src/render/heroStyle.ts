import type { ClassId } from '../data/classes';
import type { Appearance, EyeColor, HairColor, SkinTone } from '../data/appearance';

/**
 * Character creation looks, drawn onto the class sprite sheets pixel by pixel. No Phaser and no DOM:
 * the functions take and return plain RGBA arrays, so the menu preview and the game share them (and a
 * Node script can check them).
 *
 * How it works: each class lists which colors are skin, hair and eyes inside boxes drawn on its idle
 * frame 0 (the "reference frame"). Every other frame is matched against that frame to find how far the
 * head moved, and the boxes move with it. Each listed color names a slot in a short color ramp
 * (0 = darkest), and a choice like "blonde hair" swaps every slot for the same slot of its own ramp.
 * Ponytail, long hair and face details are small pixel stamps drawn at points on the reference frame.
 */

/** Frame size of the standard sheets; every table here is measured on them. */
export const FRAME = 64;

export interface SheetPixels {
  width: number;
  height: number;
  /** RGBA, 4 bytes per pixel, row by row. */
  data: Uint8ClampedArray;
}

type Box = readonly [x0: number, y0: number, x1: number, y1: number];
type Part = 'skin' | 'hair' | 'eyes';

interface PartRule {
  part: Part;
  /** Inclusive, in reference-frame pixels. */
  box: Box;
  /** Source color → ramp slot. Colors not listed are left alone. */
  slots: Readonly<Record<string, number>>;
}

interface ClassParts {
  /** Area of the reference frame used to find the head in other frames. */
  head: Box;
  /** Eye rules first: the first rule that claims a pixel wins. */
  rules: readonly PartRule[];
  outline: string;
  /** The art's own hair colors by slot, for the ponytail and long hair when the hair color is 'default'. */
  hairRamp: readonly string[];
  /** Back of the head where a ponytail or long hair starts. */
  nape: readonly [number, number];
  /** Cheek under the near eye for face details, and how many pixels right the far cheek is. */
  cheek: readonly [number, number];
  farCheek: number;
}

const CLASS_PARTS: Record<ClassId, ClassParts> = {
  warrior: {
    head: [18, 9, 40, 28],
    rules: [
      { part: 'eyes', box: [30, 23, 36, 25], slots: { '#d97a4e': 1 } },
      { part: 'hair', box: [17, 8, 42, 22], slots: { '#5b302c': 0, '#691d2c': 0, '#714c3e': 0, '#813e31': 1, '#ab533b': 2, '#d97a4e': 3 } },
      // The art uses the skin shadow as a highlight on top of the hair.
      { part: 'hair', box: [17, 8, 42, 18], slots: { '#f4ae82': 3 } },
      { part: 'skin', box: [20, 12, 42, 30], slots: { '#f4ae82': 1, '#ffdfb9': 2 } },
    ],
    outline: '#391e24',
    hairRamp: ['#5b302c', '#813e31', '#ab533b', '#d97a4e'],
    nape: [21, 19],
    cheek: [29, 25],
    farCheek: 6,
  },
  mage: {
    head: [20, 3, 42, 22],
    rules: [
      { part: 'eyes', box: [31, 15, 37, 17], slots: { '#695281': 1 } },
      // Rows 2–10 are the bare crown on the N20 base sheets (the old sheets have the drawn-in hat there, in other colors).
      { part: 'hair', box: [21, 2, 41, 18], slots: { '#9895aa': 1, '#cfc6d5': 3 } },
      { part: 'skin', box: [24, 12, 40, 22], slots: { '#794939': 1, '#aa6747': 2, '#d89269': 3, '#f4bb85': 3 } },
      { part: 'skin', box: [40, 19, 52, 29], slots: { '#794939': 1, '#aa6747': 2, '#d89269': 3 } },
      { part: 'skin', box: [13, 26, 24, 33], slots: { '#aa6747': 2, '#d89269': 3 } },
    ],
    outline: '#24172e',
    hairRamp: ['#4a3f66', '#9895aa', '#cfc6d5', '#f1ecf5'],
    nape: [24, 14],
    cheek: [32, 18],
    farCheek: 4,
  },
};

/**
 * The same tables for the sharper 128 px sheets (docs/01 "ภาพคมขึ้น 2 เท่า"): the HD art has its own colors and
 * proportions, so the 64 px tables can't be doubled. Filled in once Codex's N51 sheets exist; until then a class
 * on HD sheets keeps the class art's own look (no recolor) instead of recoloring the wrong pixels.
 */
const CLASS_PARTS_HD: Partial<Record<ClassId, ClassParts>> = {};

function partsFor(classId: ClassId, cell: number): ClassParts | undefined {
  return cell === FRAME ? CLASS_PARTS[classId] : cell === FRAME * 2 ? CLASS_PARTS_HD[classId] : undefined;
}

/** True when a character's looks (skin, hair, eyes, hair style, face) can be drawn on this class's `cell` px sheets. */
export function hasLookParts(classId: ClassId, cell: number): boolean {
  return partsFor(classId, cell) !== undefined;
}

/** Four slots each: deep shadow, shadow, base, light. */
export const SKIN_RAMPS: Record<Exclude<SkinTone, 'default'>, readonly string[]> = {
  porcelain: ['#d99a8a', '#f2c2b0', '#ffe4d6', '#fff4ec'],
  light: ['#d08a64', '#f4ae82', '#ffdfb9', '#fff0dc'],
  tan: ['#9c5a3c', '#c98258', '#e8a676', '#f6c697'],
  brown: ['#6e3b28', '#94573a', '#b8774f', '#d79a6c'],
  deep: ['#3e2219', '#5a3324', '#7a4a33', '#9a6547'],
};

/** Four slots each: darkest, dark, mid, light. */
export const HAIR_RAMPS: Record<Exclude<HairColor, 'default'>, readonly string[]> = {
  black: ['#17141f', '#2a2638', '#433d57', '#6a6385'],
  brown: ['#3e2418', '#5f3825', '#86553a', '#ad7a55'],
  blonde: ['#8a5a1c', '#c99232', '#ecc35a', '#fbe79a'],
  red: ['#5c1414', '#962424', '#cf3d2e', '#f2744c'],
  silver: ['#5e6070', '#9a9cad', '#cfd1dc', '#f5f5fa'],
  blue: ['#1d2a63', '#2f4fa6', '#4c86d9', '#8cc4f5'],
  pink: ['#7a2a52', '#c04f86', '#ec85b2', '#ffc2dc'],
  green: ['#1c4a2a', '#2f7a40', '#4fae58', '#94dc86'],
};

/** Two slots each: dark, light. */
export const EYE_RAMPS: Record<Exclude<EyeColor, 'default'>, readonly string[]> = {
  brown: ['#4a2616', '#8a4f2c'],
  blue: ['#1f3f8f', '#4f8fe8'],
  green: ['#1f5a2e', '#47b05a'],
  amber: ['#7a4a0c', '#e8a32a'],
  violet: ['#4b2a80', '#9a6ae0'],
  red: ['#6e1420', '#d93a3a'],
};

/** Swatch color for the creation screen: the base of each ramp, or the class's own color for 'default'. */
export function swatchColor(classId: ClassId, key: 'skin' | 'hairColor' | 'eyeColor', id: string): string {
  if (key === 'skin') return id === 'default' ? classSlotColor(classId, 'skin', 2) : SKIN_RAMPS[id as keyof typeof SKIN_RAMPS][2];
  if (key === 'hairColor') return id === 'default' ? CLASS_PARTS[classId].hairRamp[2] : HAIR_RAMPS[id as keyof typeof HAIR_RAMPS][2];
  return id === 'default' ? classSlotColor(classId, 'eyes', 1) : EYE_RAMPS[id as keyof typeof EYE_RAMPS][1];
}

function classSlotColor(classId: ClassId, part: Part, slot: number): string {
  for (const rule of CLASS_PARTS[classId].rules) {
    if (rule.part !== part) continue;
    for (const [color, s] of Object.entries(rule.slots)) if (s === slot) return color;
  }
  return '#888888';
}

// ---------------------------------------------------------------------------------------------------
// Finding the head in every frame

type Shift = readonly [dx: number, dy: number];

/** A box measured on 64 px frames, covering the same pixels on frames `k` times bigger. */
export function scaleBox(box: Box, k: number): Box {
  return k === 1 ? box : [box[0] * k, box[1] * k, box[2] * k + k - 1, box[3] * k + k - 1];
}

const hex = (data: Uint8ClampedArray, i: number): string =>
  '#' + ((1 << 24) | (data[i] << 16) | (data[i + 1] << 8) | data[i + 2]).toString(16).slice(1);

/**
 * How far the head moved in each frame of `sheet` compared to the reference frame (frame 0 of `ref`):
 * the shift where the most head pixels land on the same color. Both sheets have `cell` px frames; on sheets
 * without their own table the 64 px head box and search range are scaled up.
 */
export function findShifts(classId: ClassId, ref: SheetPixels, sheet: SheetPixels, cell = FRAME): Shift[] {
  const k = cell / FRAME;
  const head = partsFor(classId, cell)?.head ?? scaleBox(CLASS_PARTS[classId].head, k);
  const [x0, y0, x1, y1] = head;
  const reachX = Math.round(12 * k);
  const reachY = Math.round(6 * k);
  const shifts: Shift[] = [];
  const frames = Math.floor(sheet.width / cell);
  for (let f = 0; f < frames; f++) {
    let best: Shift = [0, 0];
    let bestScore = -Infinity;
    for (let dy = -reachY; dy <= reachY; dy++) {
      for (let dx = -reachX; dx <= reachX; dx++) {
        let score = 0;
        for (let y = y0; y <= y1; y++) {
          for (let x = x0; x <= x1; x++) {
            const ri = (y * ref.width + x) * 4;
            if (ref.data[ri + 3] === 0) continue;
            const tx = x + dx;
            const ty = y + dy;
            if (tx < 0 || ty < 0 || tx >= cell || ty >= cell) continue;
            const si = (ty * sheet.width + f * cell + tx) * 4;
            if (sheet.data[si + 3] === 0) continue;
            if (ref.data[ri] === sheet.data[si] && ref.data[ri + 1] === sheet.data[si + 1] && ref.data[ri + 2] === sheet.data[si + 2]) score++;
          }
        }
        // Prefer small moves when two shifts match equally well.
        score -= (Math.abs(dx) + Math.abs(dy)) * 0.01;
        if (score > bestScore) {
          bestScore = score;
          best = [dx, dy];
        }
      }
    }
    shifts.push(best);
  }
  return shifts;
}

// ---------------------------------------------------------------------------------------------------
// Which pixels are skin, hair and eyes

const PART_CODE: Record<Part, number> = { skin: 1, hair: 2, eyes: 3 };

export interface PartMap {
  /** Per pixel: 0 nothing, 1 skin, 2 hair, 3 eyes. */
  part: Uint8Array;
  /** Per pixel: ramp slot of the part. */
  slot: Uint8Array;
  shifts: Shift[];
}

/** Skin, hair and eye pixels of a sheet with `cell` px frames (none found when the class has no table for that size). */
export function buildPartMap(classId: ClassId, sheet: SheetPixels, shifts: Shift[], cell = FRAME): PartMap {
  const part = new Uint8Array(sheet.width * sheet.height);
  const slot = new Uint8Array(sheet.width * sheet.height);
  const rules = partsFor(classId, cell)?.rules ?? [];
  for (let f = 0; f < shifts.length; f++) {
    const [dx, dy] = shifts[f];
    for (const rule of rules) {
      const [x0, y0, x1, y1] = rule.box;
      for (let y = Math.max(0, y0 + dy); y <= Math.min(cell - 1, y1 + dy); y++) {
        for (let x = Math.max(0, x0 + dx); x <= Math.min(cell - 1, x1 + dx); x++) {
          const p = y * sheet.width + f * cell + x;
          if (part[p] !== 0 || sheet.data[p * 4 + 3] === 0) continue;
          const s = rule.slots[hex(sheet.data, p * 4)];
          if (s === undefined) continue;
          part[p] = PART_CODE[rule.part];
          slot[p] = s;
        }
      }
    }
  }
  return { part, slot, shifts };
}

// ---------------------------------------------------------------------------------------------------
// Drawing a look

/** Stamps: '.' leaves the pixel, 'o' outline, digits are hair ramp slots. Facing right, so hair hangs to the left. */
const PONYTAIL = {
  at: [-6, -2] as const,
  rows: ['..oo...', '.o32o..', 'o2221o.', 'o2211o.', '.o211o.', '.o110o.', '..o10o.', '..o0o..', '...o...'],
};
const LONG_HAIR = {
  at: [-4, -3] as const,
  rows: ['.ooo....', 'o232o...', 'o2221o..', 'o22211o.', 'o12211o.', 'o11211o.', 'o01111o.', '.o0111o.', '.o0011o.', '..o001o.', '..o00o..', '...oo...'],
};

const rgb = (color: string): [number, number, number] => {
  const n = parseInt(color.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

function put(data: Uint8ClampedArray, i: number, color: string, alpha = 255): void {
  const [r, g, b] = rgb(color);
  if (alpha >= 255) {
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
    data[i + 3] = 255;
    return;
  }
  const a = alpha / 255;
  data[i] = Math.round(data[i] * (1 - a) + r * a);
  data[i + 1] = Math.round(data[i + 1] * (1 - a) + g * a);
  data[i + 2] = Math.round(data[i + 2] * (1 - a) + b * a);
}

/**
 * Returns a recolored copy of `sheet` (`cell` px frames) with the chosen look. A class without a table for that
 * size keeps its own look. Stamps are measured in 64 px frame pixels and drawn `cell / 64` times bigger.
 */
export function paintLook(classId: ClassId, sheet: SheetPixels, map: PartMap, look: Appearance, cell = FRAME): SheetPixels {
  const data = new Uint8ClampedArray(sheet.data);
  const parts = partsFor(classId, cell);
  if (!parts) return { width: sheet.width, height: sheet.height, data };
  const k = Math.max(1, Math.round(cell / FRAME));
  const skinRamp = look.skin === 'default' ? null : SKIN_RAMPS[look.skin];
  const hairRamp = look.hairColor === 'default' ? null : HAIR_RAMPS[look.hairColor];
  const eyeRamp = look.eyeColor === 'default' ? null : EYE_RAMPS[look.eyeColor];
  const total = sheet.width * sheet.height;
  for (let p = 0; p < total; p++) {
    const code = map.part[p];
    if (code === 0) continue;
    const ramp = code === 1 ? skinRamp : code === 2 ? hairRamp : eyeRamp;
    if (ramp) put(data, p * 4, ramp[Math.min(map.slot[p], ramp.length - 1)]);
  }

  const hairColors = hairRamp ?? parts.hairRamp;
  const stamp = look.hairStyle === 'ponytail' ? PONYTAIL : look.hairStyle === 'long' ? LONG_HAIR : null;
  map.shifts.forEach(([dx, dy], f) => {
    if (stamp) {
      // Behind the character: only fill empty pixels, so the head and body cover the stamp.
      const ox = parts.nape[0] + dx + stamp.at[0] * k;
      const oy = parts.nape[1] + dy + stamp.at[1] * k;
      stamp.rows.forEach((row, ry) => {
        for (let rx = 0; rx < row.length; rx++) {
          const c = row[rx];
          if (c === '.') continue;
          for (let by = 0; by < k; by++) {
            for (let bx = 0; bx < k; bx++) {
              const x = ox + rx * k + bx;
              const y = oy + ry * k + by;
              if (x < 0 || y < 0 || x >= cell || y >= cell) continue;
              const i = (y * sheet.width + f * cell + x) * 4;
              if (data[i + 3] !== 0) continue;
              put(data, i, c === 'o' ? parts.outline : hairColors[Number(c)]);
            }
          }
        }
      });
    }
    paintFace(data, sheet.width, f, cell, k, parts.cheek[0] + dx, parts.cheek[1] + dy, parts.farCheek, look, map, skinRamp);
  });
  return { width: sheet.width, height: sheet.height, data };
}

/** Face details sit on the front cheek and only ever cover skin pixels. */
function paintFace(
  data: Uint8ClampedArray,
  width: number,
  frame: number,
  cell: number,
  k: number,
  cx: number,
  cy: number,
  far: number,
  look: Appearance,
  map: PartMap,
  skinRamp: readonly string[] | null,
): void {
  if (look.face === 'default') return;
  const dots: [number, number, string, number][] = [];
  if (look.face === 'blush') {
    dots.push([0, 0, '#ff6f8e', 150], [1, 0, '#ff6f8e', 150], [far, 0, '#ff6f8e', 110]);
  } else if (look.face === 'freckles') {
    const freckle = skinRamp ? skinRamp[0] : '#b05a3a';
    dots.push([0, 0, freckle, 200], [2, 0, freckle, 200], [1, -1, freckle, 170], [far, 0, freckle, 170]);
  } else if (look.face === 'bandage') {
    dots.push([0, 0, '#fff4e0', 255], [1, 0, '#e9c9a0', 255], [2, 0, '#fff4e0', 255], [1, -1, '#fff4e0', 255]);
  }
  for (const [ox, oy, color, alpha] of dots) {
    for (let by = 0; by < k; by++) {
      for (let bx = 0; bx < k; bx++) {
        const x = cx + ox * k + bx;
        const y = cy + oy * k + by;
        if (x < 0 || y < 0 || x >= cell || y >= cell) continue;
        const p = y * width + frame * cell + x;
        if (map.part[p] !== PART_CODE.skin) continue;
        put(data, p * 4, color, alpha);
      }
    }
  }
}
