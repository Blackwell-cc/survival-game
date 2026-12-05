import type { ClassId } from '../data/classes';
import {
  CLASS_GEAR_LOOK,
  HAT_HIDES_HAIR,
  HAT_LOOKS,
  OFFHAND_LOOKS,
  OUTFIT_LOOKS,
  WEAPON_LOOKS,
  type GearLook,
  type HatLook,
  type HatLookId,
  type OffhandLook,
  type OffhandLookId,
  type OffhandShape,
  type OutfitLook,
  type OutfitLookId,
  type WeaponLook,
  type WeaponLookId,
} from '../data/gearLooks';
import type { Box, ClassRig, HeroAnim } from '../data/heroAnchors';
import { STRIP, stripColors } from './heroBridge';
import { FRAME, type PartMap, type SheetPixels } from './heroStyle';

/**
 * Worn gear drawn onto a hero sheet, pixel by pixel (docs/06 "แสดงของที่สวมบนตัวละคร"). Like heroStyle.ts it
 * takes and returns plain RGBA arrays (no Phaser, no DOM), so the menu, the village, the run and a Node check
 * script all share it. Layers, bottom to top:
 *   1. the body (the class sheet; while it still has the sword or staff drawn in, that weapon is erased when
 *      another one is worn: src/render/heroBridge.ts)
 *   2. outfit recolors: armour, legs, boots
 *   3. the hat at the head (following the head in every frame), hiding the hair above its brim
 *   4. the weapon at the hand, turned to the frame's angle, with the fingers drawn back over its grip
 * Codex's PNGs (`wpn_<look>.png` 24×48 grip at (12, 30), `hat_<look>.png` 32×32 brim at (16, 22)) replace
 * the code-drawn stand-ins below the moment they exist.
 *
 * Sizes and points here are for the 64 px sheets. On the sharper 128 px sheets (docs/01 "ภาพคมขึ้น 2 เท่า")
 * everything is twice as big: art drawn at the old size is doubled with nearest neighbour (fitArt) until Codex
 * redraws it at double size, which is recognised by its image size.
 */

export const WEAPON_ART = { w: 24, h: 48, gripX: 12, gripY: 30 } as const;
/**
 * maxRise: rows a hat may reach above its brim, outline included (canvas rows 10–31, the same 12 rows that
 * cover the standard skull). The N20 Mage's brim sits on frame row 12 and the head never rises, so anything
 * higher is cut off by the top of the 64×64 frame.
 */
export const HAT_ART = { w: 32, h: 32, brimX: 16, brimY: 22, maxRise: 12 } as const;
export const OFFHAND_ART = { w: 24, h: 24, gripX: 12, gripY: 12 } as const;

/**
 * A gear image at `k` times its 64 px size: used as is when it already has that size, else scaled by a whole
 * number with nearest neighbour (old art on the 128 px sheets is doubled; double-size art on 64 px sheets halved).
 */
function fitArt(img: SheetPixels, baseW: number, k: number): SheetPixels {
  const want = baseW * k;
  if (img.width === want) return img;
  const cached = fitCache.get(img)?.get(want);
  if (cached) return cached;
  const up = img.width < want;
  const n = up ? Math.max(1, Math.round(want / img.width)) : Math.max(1, Math.round(img.width / want));
  const w = up ? img.width * n : Math.floor(img.width / n);
  const h = up ? img.height * n : Math.floor(img.height / n);
  const out = blank(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      // Up: every pixel becomes an n×n block. Down: the middle pixel of each n×n block.
      const sx = up ? Math.floor(x / n) : x * n + (n >> 1);
      const sy = up ? Math.floor(y / n) : y * n + (n >> 1);
      copyPixel(img.data, (sy * img.width + sx) * 4, out.data, (y * w + x) * 4);
    }
  }
  let sizes = fitCache.get(img);
  if (!sizes) fitCache.set(img, (sizes = new Map()));
  sizes.set(want, out);
  return out;
}

const fitCache = new WeakMap<SheetPixels, Map<number, SheetPixels>>();

/** Delivered art for a look, or null to use the code-drawn stand-in. */
export interface GearArt {
  weapon(id: WeaponLookId): SheetPixels | null;
  /** A class's own version of the hat (`hat_<look>_<class>.png`) wins over the shared one. */
  hat(id: HatLookId, classId: ClassId): SheetPixels | null;
  offhand(id: OffhandLookId): SheetPixels | null;
}

export const NO_GEAR_ART: GearArt = { weapon: () => null, hat: () => null, offhand: () => null };

// ---------------------------------------------------------------------------------------------------
// Clothing colors in each class's art (the base art keeps the same palette, docs/06 art spec)

type RampName = 'main' | 'accent' | 'trim';
type Slot = readonly [RampName, number];
type Region = 'body' | 'legs' | 'feet';

interface ClassClothes {
  outline: string;
  /** Color → ramp slot, per region. A legs or feet pixel whose color is not listed uses the body list. */
  regions: Record<Region, Readonly<Record<string, Slot>>>;
  /** The hat drawn into the sheets (Mage), recolored for other hats until the hat-free base art exists. */
  bakedHat?: { boxes: readonly Box[]; slots: Readonly<Record<string, readonly ['main' | 'trim', number]>> };
  /** The shield drawn into the sheets (Warrior, inside the rig's offhand oval), recolored by the left-hand look. */
  shield?: Readonly<Record<string, readonly ['main' | 'trim' | 'emblem', number]>>;
}

const WARRIOR_METAL: Record<string, Slot> = {
  '#716374': ['main', 0],
  '#a699ad': ['main', 1],
  '#d0c7d4': ['main', 2],
  '#fff8ed': ['main', 3],
};

/**
 * Clothing colors on the 128 px sheets: the HD art has its own palette, so these are filled in once Codex's N51
 * sheets exist. Until then outfits keep the class art's own colors there (weapon, hat and shield still show).
 */
const CLOTHES_HD: Partial<Record<ClassId, ClassClothes>> = {};

function clothesFor(classId: ClassId, cell: number): ClassClothes | undefined {
  return cell === FRAME ? CLOTHES[classId] : cell === FRAME * 2 ? CLOTHES_HD[classId] : undefined;
}

const CLOTHES: Record<ClassId, ClassClothes> = {
  warrior: {
    outline: '#391e24',
    regions: {
      body: {
        ...WARRIOR_METAL,
        '#691d2c': ['accent', 0],
        '#941e2d': ['accent', 1],
        '#ce313e': ['accent', 2],
        '#ffbf2d': ['trim', 1],
      },
      legs: { ...WARRIOR_METAL, '#5b302c': ['main', 0], '#714c3e': ['main', 0], '#691d2c': ['main', 0] },
      feet: { ...WARRIOR_METAL, '#5b302c': ['main', 0], '#714c3e': ['main', 0], '#691d2c': ['main', 0], '#813e31': ['main', 0] },
    },
    shield: {
      '#691d2c': ['main', 0],
      '#941e2d': ['main', 1],
      '#ce313e': ['main', 2],
      '#716374': ['trim', 0],
      '#a699ad': ['trim', 0],
      '#d0c7d4': ['trim', 1],
      '#fff8ed': ['trim', 1],
      '#ffbf2d': ['emblem', 1],
    },
  },
  mage: {
    outline: '#24172e',
    regions: {
      body: {
        '#352a49': ['main', 0],
        '#4a3f66': ['main', 1],
        '#695281': ['main', 2],
        '#9895aa': ['main', 3],
        // The belt, strap and satchel stay brown: they share their colors with the skin, so recoloring them would
        // recolor the hands too.
      },
      legs: { '#4b2b33': ['main', 0], '#794939': ['main', 1], '#aa6747': ['main', 2] },
      feet: { '#4b2b33': ['main', 0], '#794939': ['main', 1], '#aa6747': ['main', 2] },
    },
    bakedHat: {
      boxes: [
        [19, 1, 47, 12],
        [19, 12, 26, 17],
      ],
      slots: {
        '#352a49': ['main', 0],
        '#4a3f66': ['main', 1],
        '#695281': ['main', 2],
        '#4b2b33': ['trim', 0],
        '#794939': ['trim', 0],
        '#aa6747': ['trim', 1],
      },
    },
  },
};

// ---------------------------------------------------------------------------------------------------
// Small pixel helpers

const hex = (d: Uint8ClampedArray, i: number): string =>
  '#' + ((1 << 24) | (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]).toString(16).slice(1);

function rgb(color: string): [number, number, number] {
  const n = parseInt(color.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function put(d: Uint8ClampedArray, i: number, color: string): void {
  const [r, g, b] = rgb(color);
  d[i] = r;
  d[i + 1] = g;
  d[i + 2] = b;
  d[i + 3] = 255;
}

function copyPixel(from: Uint8ClampedArray, fi: number, to: Uint8ClampedArray, ti: number): void {
  to[ti] = from[fi];
  to[ti + 1] = from[fi + 1];
  to[ti + 2] = from[fi + 2];
  to[ti + 3] = from[fi + 3];
}

function blank(w: number, h: number): SheetPixels {
  return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) };
}

function distToSegment(px: number, py: number, x0: number, y0: number, x1: number, y1: number): number {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / len2));
  return Math.hypot(px - (x0 + t * dx), py - (y0 + t * dy));
}

const inBox = (x: number, y: number, b: Box): boolean => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3];

const NEIGHBORS = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
] as const;

// ---------------------------------------------------------------------------------------------------
// The composer

export interface ComposeInput {
  classId: ClassId;
  anim: HeroAnim;
  /** The class sheet as loaded (colors are read from here). */
  source: SheetPixels;
  /** The same sheet with the character's skin, hair and eyes already painted (heroStyle.paintLook). */
  painted: SheetPixels;
  /** Skin, hair and eye pixels of `source`, with the head's move per frame. */
  map: PartMap;
  gear: GearLook;
  /** True when `source` is Codex's base art: no weapon and no hat drawn in, so every look is drawn. */
  base: boolean;
  art: GearArt;
  /** Frame size of `source`: 64, or 128 for the sharper HD sheets (only base art there: old sheets need heroBridge). */
  cell: number;
  /** Hands, head and feet on these frames (src/data/heroAnchors.ts, or its HD table for 128 px frames). */
  rig: ClassRig;
}

/** Returns a new sheet with the worn gear drawn on. Gear that matches the class's own look leaves the art untouched. */
export function composeGear(input: ComposeInput): SheetPixels {
  const { classId, anim, source, map, gear, base, art, cell, rig } = input;
  const own = CLASS_GEAR_LOOK[classId];
  const k = cell / FRAME;
  // No clothing table for this size: outfits keep the art's colors. The outline still bounds erased hair.
  const clothes = clothesFor(classId, cell);
  const outline = clothes?.outline ?? CLOTHES[classId].outline;
  const width = source.width;
  const out = new Uint8ClampedArray(input.painted.data);
  // A working copy of the original colors: erasing and hole-filling change both together.
  const src = new Uint8ClampedArray(source.data);
  const erased = new Uint8Array(width * source.height);

  const weapon = gear.weapon ?? own.weapon;
  // 'none': the left hand is empty next to a worn weapon. The old sheets keep their drawn-in shield (a known limit).
  const offhand = gear.offhand === 'none' ? null : (gear.offhand ?? own.offhand);
  const hat = gear.hat ?? own.hat;
  const outfit: Record<Region, OutfitLookId> = { body: gear.body ?? own.outfit, legs: gear.legs ?? own.outfit, feet: gear.feet ?? own.outfit };
  const drawWeapon = base || weapon !== own.weapon;
  const frames = Math.min(rig.frames[anim].length, Math.floor(width / cell));

  for (let f = 0; f < frames; f++) {
    const frameRig = rig.frames[anim][f];
    const [hdx, hdy] = map.shifts[f] ?? [0, 0];
    const ox = f * cell;
    const at = (x: number, y: number) => (y * width + ox + x) * 4;

    // 1. The weapon drawn into an old sheet: erased for another weapon, otherwise kept out of the recolors.
    //    (heroBridge's lines are measured on the 64 px sheets; old sheets never come at 128 px.)
    const oldWeapon = base || cell !== FRAME ? [] : weaponPixels(classId, anim, f, src, width);
    if (drawWeapon) stripWeapon(oldWeapon, f, src, out, erased, width, outline);
    else for (const p of oldWeapon) erased[p] = 2;
    const shield = frameRig.offhand;
    const inShield = (x: number, y: number) => !!shield && ((x - shield.x) / shield.rx) ** 2 + ((y - shield.y) / shield.ry) ** 2 <= 1;
    const face = rig.face;

    // 2. Armour, legs and boots.
    const neckY = rig.neckY + hdy;
    for (let y = Math.max(0, neckY); clothes && y < cell; y++) {
      for (let x = 0; x < cell; x++) {
        const p = y * width + ox + x;
        const i = p * 4;
        if (src[i + 3] === 0 || map.part[p] !== 0 || erased[p] === 2 || inShield(x, y)) continue;
        if (face && inBox(x - hdx, y - hdy, face)) continue;
        const color = hex(src, i);
        const region: Region = frameRig.feet.some((b) => inBox(x, y, b)) ? 'feet' : y >= frameRig.legTop ? 'legs' : 'body';
        let use: Region = region;
        let slot = clothes.regions[region][color];
        if (!slot && region !== 'body') {
          use = 'body';
          slot = clothes.regions.body[color];
        }
        if (!slot || outfit[use] === own.outfit) continue;
        const look: OutfitLook = OUTFIT_LOOKS[outfit[use]];
        const ramp = look[slot[0]];
        put(out, i, ramp[Math.min(slot[1], ramp.length - 1)]);
      }
    }

    // The shield, recolored for another shield (until the shield-free base art draws left-hand items itself).
    if (shield && clothes?.shield && offhand && offhand !== own.offhand && SHIELD_SHAPES.has(OFFHAND_LOOKS[offhand].shape)) {
      const look: OffhandLook = OFFHAND_LOOKS[offhand];
      for (let y = Math.max(0, Math.floor(shield.y - shield.ry)); y <= Math.min(cell - 1, Math.ceil(shield.y + shield.ry)); y++) {
        for (let x = Math.max(0, Math.floor(shield.x - shield.rx)); x <= Math.min(cell - 1, Math.ceil(shield.x + shield.rx)); x++) {
          const p = y * width + ox + x;
          if (src[p * 4 + 3] === 0 || !inShield(x, y) || map.part[p] !== 0) continue;
          const slot = clothes.shield[hex(src, p * 4)];
          if (!slot) continue;
          const ramp = slot[0] === 'emblem' ? (look.emblem ?? look.trim) : look[slot[0]];
          put(out, p * 4, ramp[Math.min(slot[1], ramp.length - 1)]);
        }
      }
    }

    // 3. The hat.
    if (!base && clothes?.bakedHat) {
      if (hat && hat !== own.hat) recolorBakedHat(clothes.bakedHat, HAT_LOOKS[hat], src, out, map, width, f, hdx, hdy);
    } else if (hat) {
      const bx = rig.brim[0] + hdx;
      const by = rig.brim[1] + hdy;
      const look = HAT_LOOKS[hat];
      if (HAT_HIDES_HAIR[look.shape]) hideHairAbove(out, src, map, width, cell, f, by, outline);
      const sprite = fitArt(art.hat(hat, classId) ?? hatSprite(hat), HAT_ART.w, k);
      stamp(out, width, cell, f, sprite, bx - HAT_ART.brimX * k, by - HAT_ART.brimY * k, 'over');
    }

    // The left-hand item on base art (nothing drawn in): a shield goes where the old sheets had theirs.
    if (base && shield && offhand && SHIELD_SHAPES.has(OFFHAND_LOOKS[offhand].shape)) {
      const sprite = fitArt(art.offhand(offhand) ?? shieldSprite(offhand), OFFHAND_ART.w, k);
      stamp(out, width, cell, f, sprite, Math.round(shield.x) - OFFHAND_ART.gripX * k, Math.round(shield.y) - OFFHAND_ART.gripY * k, 'over');
    }

    // 4. The weapon, with the fingers drawn back over the grip.
    if (drawWeapon) {
      const hand = frameRig.hand;
      const fist: { x: number; y: number; px: number[] }[] = [];
      const [fx0, fy0, fx1, fy1] = hand.fist;
      for (let y = fy0; y <= fy1; y++) {
        for (let x = fx0; x <= fx1; x++) {
          const i = at(x, y);
          if (out[i + 3] !== 0 && !erased[i / 4]) fist.push({ x, y, px: [out[i], out[i + 1], out[i + 2], out[i + 3]] });
        }
      }
      drawRotated(out, width, cell, f, weaponScaled(weapon, art, k), k, hand.x, hand.y, hand.angle, hand.front ? 'over' : 'under');
      if (hand.front) for (const { x, y, px } of fist) out.set(px, at(x, y));
    }
  }
  return { width, height: source.height, data: out };
}

const SHIELD_SHAPES: ReadonlySet<OffhandShape> = new Set(['roundShield', 'towerShield', 'buckler']);

/** The pixels of the sword or staff drawn into an old 64 px sheet (src/render/heroBridge.ts lines), frame f. */
function weaponPixels(classId: ClassId, anim: HeroAnim, f: number, src: Uint8ClampedArray, width: number): number[] {
  const lines = STRIP[classId][anim]?.[f] ?? [];
  const ox = f * FRAME;
  const sets = lines.map((line) => new Set(stripColors(classId, line[5])));
  const found: number[] = [];
  for (let y = 0; y < FRAME; y++) {
    for (let x = 0; x < FRAME; x++) {
      const p = y * width + ox + x;
      if (src[p * 4 + 3] === 0) continue;
      const color = hex(src, p * 4);
      if (lines.some((l, k) => sets[k].has(color) && distToSegment(x, y, l[0], l[1], l[2], l[3]) <= l[4])) found.push(p);
    }
  }
  return found;
}

/** Erases the old weapon's pixels, fills the holes it leaves in the body, and closes the outline. */
function stripWeapon(
  mine: readonly number[],
  f: number,
  src: Uint8ClampedArray,
  out: Uint8ClampedArray,
  erased: Uint8Array,
  width: number,
  outline: string,
): void {
  const ox = f * FRAME;
  for (const p of mine) erased[p] = 1;
  for (const p of mine) {
    src[p * 4 + 3] = 0;
    out[p * 4 + 3] = 0;
  }

  const isOutline = (p: number) => hex(src, p * 4) === outline;
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < FRAME && y < FRAME && src[(y * width + ox + x) * 4 + 3] !== 0;
  // A hole is inside the body when walking out of it (over other erased pixels) meets the body in at least 3 of
  // the 4 directions. Weapon that stuck out past the body meets empty space on two sides: it stays empty.
  const bounded = (x: number, y: number, dx: number, dy: number) => {
    for (let k = 1; k <= 12; k++) {
      const nx = x + dx * k;
      const ny = y + dy * k;
      if (nx < 0 || ny < 0 || nx >= FRAME || ny >= FRAME) return false;
      if (erased[ny * width + ox + nx]) continue;
      return solid(nx, ny);
    }
    return false;
  };
  const holes = new Set<number>();
  for (const p of mine) {
    const x = p % width - ox;
    const y = Math.floor(p / width);
    const sides = NEIGHBORS.filter(([dx, dy]) => bounded(x, y, dx, dy)).length;
    if (sides >= 3) holes.add(p);
  }
  // Fill holes from their filled neighbours, ring by ring, never from the outline.
  for (let pass = 0; pass < 8 && holes.size > 0; pass++) {
    const filled: [number, number][] = [];
    for (const p of holes) {
      for (const [dx, dy] of NEIGHBORS) {
        const x = p % width - ox + dx;
        const y = Math.floor(p / width) + dy;
        if (x < 0 || y < 0 || x >= FRAME || y >= FRAME) continue;
        const q = y * width + ox + x;
        if (src[q * 4 + 3] !== 0 && !isOutline(q) && !holes.has(q)) {
          filled.push([p, q]);
          break;
        }
      }
    }
    if (filled.length === 0) break;
    for (const [p, q] of filled) {
      copyPixel(src, q * 4, src, p * 4);
      copyPixel(out, q * 4, out, p * 4);
      holes.delete(p);
    }
  }
  // Outline: an erased pixel next to the body becomes the body's edge. Loose bits of the old weapon's outline go.
  for (const p of mine) {
    if (src[p * 4 + 3] !== 0) continue;
    const x = p % width - ox;
    const y = Math.floor(p / width);
    const touches = NEIGHBORS.some(([dx, dy]) => {
      if (!solid(x + dx, y + dy)) return false;
      const q = (y + dy) * width + ox + x + dx;
      return !isOutline(q);
    });
    if (touches) {
      put(src, p * 4, outline);
      put(out, p * 4, outline);
    }
  }
  pruneOutline(src, out, width, FRAME, ox, outline, mine);
}

/**
 * Removes outline pixels near `removed` that no longer border anything (left over after erasing what they
 * outlined). Only pixels within 2 px of a removed one are looked at, so the body's own outline stays.
 */
function pruneOutline(src: Uint8ClampedArray, out: Uint8ClampedArray, width: number, cell: number, ox: number, outline: string, removed: readonly number[]): void {
  const near = new Set<number>();
  for (const p of removed) {
    const x = (p % width) - ox;
    const y = Math.floor(p / width);
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < cell && ny < cell) near.add(ny * width + ox + nx);
      }
    }
  }
  for (let pass = 0; pass < 3; pass++) {
    const loose: number[] = [];
    for (const p of near) {
      if (out[p * 4 + 3] === 0 || hex(out, p * 4) !== outline) continue;
      const x = (p % width) - ox;
      const y = Math.floor(p / width);
      const keeps = NEIGHBORS.some(([dx, dy]) => {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= cell || ny >= cell) return false;
        const q = (ny * width + ox + nx) * 4;
        return out[q + 3] !== 0 && hex(out, q) !== outline;
      });
      if (!keeps) loose.push(p);
    }
    if (loose.length === 0) return;
    for (const p of loose) {
      out[p * 4 + 3] = 0;
      src[p * 4 + 3] = 0;
    }
  }
}

/** Hair above the brim goes (with the ponytail stamp and the outline it leaves loose), so a covering hat sits on the head. */
function hideHairAbove(out: Uint8ClampedArray, src: Uint8ClampedArray, map: PartMap, width: number, cell: number, f: number, brimY: number, outline: string): void {
  const ox = f * cell;
  const removed: number[] = [];
  for (let y = 0; y < Math.min(cell, brimY); y++) {
    for (let x = 0; x < cell; x++) {
      const p = y * width + ox + x;
      const i = p * 4;
      if (out[i + 3] === 0) continue;
      // Hair pixels, and pixels only the look added (ponytail, long hair) where the sheet itself is empty.
      if (map.part[p] === 2 || src[i + 3] === 0) {
        out[i + 3] = 0;
        src[i + 3] = 0;
        removed.push(p);
      }
    }
  }
  pruneOutline(src, out, width, cell, ox, outline, removed);
}

function recolorBakedHat(
  baked: NonNullable<ClassClothes['bakedHat']>,
  look: HatLook,
  src: Uint8ClampedArray,
  out: Uint8ClampedArray,
  map: PartMap,
  width: number,
  f: number,
  dx: number,
  dy: number,
): void {
  const ox = f * FRAME;
  for (const [x0, y0, x1, y1] of baked.boxes) {
    for (let y = Math.max(0, y0 + dy); y <= Math.min(FRAME - 1, y1 + dy); y++) {
      for (let x = Math.max(0, x0 + dx); x <= Math.min(FRAME - 1, x1 + dx); x++) {
        const p = y * width + ox + x;
        if (src[p * 4 + 3] === 0 || map.part[p] !== 0) continue;
        const slot = baked.slots[hex(src, p * 4)];
        if (!slot) continue;
        const ramp = look[slot[0]];
        put(out, p * 4, ramp[Math.min(slot[1], ramp.length - 1)]);
      }
    }
  }
}

/** Draws a sprite onto frame f with its top-left at (x, y): 'over' covers the body, 'under' only fills empty pixels. */
function stamp(out: Uint8ClampedArray, width: number, cell: number, f: number, sprite: SheetPixels, x: number, y: number, mode: 'over' | 'under'): void {
  const ox = f * cell;
  for (let sy = 0; sy < sprite.height; sy++) {
    for (let sx = 0; sx < sprite.width; sx++) {
      const si = (sy * sprite.width + sx) * 4;
      if (sprite.data[si + 3] < 128) continue;
      const tx = x + sx;
      const ty = y + sy;
      if (tx < 0 || ty < 0 || tx >= cell || ty >= cell) continue;
      const ti = (ty * width + ox + tx) * 4;
      if (mode === 'under' && out[ti + 3] !== 0) continue;
      copyPixel(sprite.data, si, out, ti);
      out[ti + 3] = 255;
    }
  }
}

// ---------------------------------------------------------------------------------------------------
// Turning a weapon: the sprite is enlarged 8× with Scale2x (keeps pixel-art edges clean), then sampled at the
// turned position of every frame pixel (the RotSprite idea), so a sword at 25° still looks hand-drawn.

const SCALE = 8;
const scaledCache = new Map<string, SheetPixels>();

/** The weapon at `k` times its 64 px size (fitArt), then enlarged SCALE× for turning. */
function weaponScaled(id: WeaponLookId, art: GearArt, k: number): SheetPixels {
  const delivered = art.weapon(id);
  const key = `${id}:${delivered ? 'art' : 'code'}:${k}`;
  let scaled = scaledCache.get(key);
  if (!scaled) {
    scaled = scale2x(scale2x(scale2x(fitArt(delivered ?? weaponSprite(id), WEAPON_ART.w, k))));
    scaledCache.set(key, scaled);
  }
  return scaled;
}

/** Scale2x (EPX): doubles a sprite, rounding diagonal steps instead of blowing up square blocks. */
export function scale2x(img: SheetPixels): SheetPixels {
  const { width: w, height: h, data } = img;
  const out = blank(w * 2, h * 2);
  const key = (x: number, y: number): number => {
    if (x < 0 || y < 0 || x >= w || y >= h) return -1;
    const i = (y * w + x) * 4;
    return data[i + 3] < 128 ? -1 : (data[i] << 16) | (data[i + 1] << 8) | data[i + 2];
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const A = key(x, y - 1);
      const B = key(x + 1, y);
      const C = key(x - 1, y);
      const D = key(x, y + 1);
      const pick = [
        C === A && C !== D && A !== B ? [x, y - 1] : [x, y],
        A === B && A !== C && B !== D ? [x + 1, y] : [x, y],
        D === C && D !== B && C !== A ? [x - 1, y] : [x, y],
        B === D && B !== A && D !== C ? [x, y + 1] : [x, y],
      ];
      pick.forEach(([sx, sy], k) => {
        const di = ((y * 2 + (k >> 1)) * w * 2 + x * 2 + (k & 1)) * 4;
        copyPixel(data, (sy * w + sx) * 4, out.data, di);
      });
    }
  }
  return out;
}

/** `scaled` is the weapon at `k` times its 64 px size, enlarged SCALE×; its grip goes on (hx, hy) of frame f. */
function drawRotated(
  out: Uint8ClampedArray,
  width: number,
  cell: number,
  f: number,
  scaled: SheetPixels,
  k: number,
  hx: number,
  hy: number,
  angle: number,
  mode: 'over' | 'under',
): void {
  const ox = f * cell;
  const rad = (angle * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const reach = Math.ceil(Math.hypot(WEAPON_ART.w, WEAPON_ART.h) * k);
  const gx = WEAPON_ART.gripX * k + 0.5;
  const gy = WEAPON_ART.gripY * k + 0.5;
  for (let ty = Math.max(0, hy - reach); ty <= Math.min(cell - 1, hy + reach); ty++) {
    for (let tx = Math.max(0, hx - reach); tx <= Math.min(cell - 1, hx + reach); tx++) {
      // Frame offset from the grip, turned back into the upright sprite.
      const u = tx - hx;
      const v = ty - hy;
      const sx = u * cos + v * sin + gx;
      const sy = -u * sin + v * cos + gy;
      const px = Math.floor(sx * SCALE);
      const py = Math.floor(sy * SCALE);
      if (px < 0 || py < 0 || px >= scaled.width || py >= scaled.height) continue;
      const si = (py * scaled.width + px) * 4;
      if (scaled.data[si + 3] < 128) continue;
      const ti = (ty * width + ox + tx) * 4;
      if (mode === 'under' && out[ti + 3] !== 0) continue;
      copyPixel(scaled.data, si, out, ti);
      out[ti + 3] = 255;
    }
  }
}

// ---------------------------------------------------------------------------------------------------
// Code-drawn stand-ins (same canvas and anchor as the PNG spec, so swapping in Codex's art changes nothing else)

const ITEM_OUTLINE = '#2a1c26';

class Pix {
  readonly img: SheetPixels;
  constructor(w: number, h: number) {
    this.img = blank(w, h);
  }
  set(x: number, y: number, color: string): void {
    if (x < 0 || y < 0 || x >= this.img.width || y >= this.img.height) return;
    put(this.img.data, (y * this.img.width + x) * 4, color);
  }
  rect(x0: number, y0: number, x1: number, y1: number, color: string): void {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.set(x, y, color);
  }
  has(x: number, y: number): boolean {
    if (x < 0 || y < 0 || x >= this.img.width || y >= this.img.height) return false;
    return this.img.data[(y * this.img.width + x) * 4 + 3] !== 0;
  }
  /** A 1 px dark outline around everything drawn so far. */
  outline(color = ITEM_OUTLINE): SheetPixels {
    const { width: w, height: h } = this.img;
    const edge: [number, number][] = [];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (this.has(x, y)) continue;
        if (NEIGHBORS.some(([dx, dy]) => this.has(x + dx, y + dy))) edge.push([x, y]);
      }
    }
    for (const [x, y] of edge) this.set(x, y, color);
    return this.img;
  }
}

const spriteCache = new Map<string, SheetPixels>();

/** The code-drawn weapon: upright, tip up, grip at (12, 30) on a 24×48 canvas. */
export function weaponSprite(id: WeaponLookId): SheetPixels {
  const key = `w:${id}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;
  const look: WeaponLook = WEAPON_LOOKS[id];
  const p = new Pix(WEAPON_ART.w, WEAPON_ART.h);
  const [m0, m1, m2, m3] = look.metal;
  const [g0, g1] = look.grip;
  const [t0, t1] = look.trim;
  const gem = look.gem;
  /** A vertical blade: lit left edge, mid, shaded right edge. */
  const blade = (top: number, bottom: number, x0: number, x1: number) => {
    for (let y = top; y <= bottom; y++) {
      for (let x = x0; x <= x1; x++) p.set(x, y, x === x0 ? m3 : x === x1 ? m1 : m2);
    }
  };
  const grip = (top: number, bottom: number, x0 = 11, x1 = 13) => {
    for (let y = top; y <= bottom; y++) for (let x = x0; x <= x1; x++) p.set(x, y, (y + x) % 2 === 0 ? g1 : g0);
  };
  switch (look.shape) {
    case 'sword':
      p.set(12, 10, m3);
      blade(11, 26, 11, 13);
      p.set(12, 12, m2);
      p.rect(8, 27, 16, 27, t1);
      p.set(8, 28, t0);
      p.set(16, 28, t0);
      if (gem) p.set(12, 27, gem[1]);
      grip(28, 31);
      p.rect(11, 32, 13, 32, t1);
      p.set(12, 33, t0);
      break;
    case 'greatsword':
      p.set(12, 1, m3);
      p.rect(11, 2, 13, 3, m2);
      p.set(11, 2, m3);
      blade(4, 25, 10, 14);
      for (let y = 7; y <= 22; y++) p.set(12, y, m1);
      p.rect(5, 26, 19, 27, t1);
      p.rect(5, 27, 6, 27, t0);
      p.rect(18, 27, 19, 27, t0);
      if (gem) {
        p.set(12, 26, gem[1]);
        p.set(12, 27, gem[0]);
      }
      grip(28, 33);
      p.rect(10, 34, 14, 35, t1);
      p.rect(11, 35, 13, 35, t0);
      break;
    case 'axe': {
      for (let y = 4; y <= 38; y++) {
        p.set(12, y, g1);
        p.set(13, y, g0);
      }
      // Crescent blade on the right, a short spike on the left.
      const reachOf = [3, 5, 6, 7, 7, 7, 7, 7, 6, 5, 4, 3, 2];
      reachOf.forEach((w, k) => {
        const y = 5 + k;
        for (let x = 14; x < 14 + w; x++) p.set(x, y, x === 13 + w ? m3 : k < 4 ? m2 : m1);
      });
      p.rect(8, 9, 11, 11, m1);
      p.rect(9, 9, 11, 9, m2);
      p.rect(11, 4, 14, 4, t1);
      p.rect(11, 18, 14, 18, t1);
      p.rect(11, 39, 14, 39, t0);
      break;
    }
    case 'club':
      for (let y = 6; y <= 36; y++) {
        const half = y < 9 ? 2 : y < 22 ? 3 : y < 28 ? 2 : 1;
        for (let x = 12 - half; x <= 12 + half; x++) p.set(x, y, x === 12 - half ? m3 : x === 12 + half ? m0 : x < 12 ? m2 : m1);
      }
      for (const [x, y] of [[10, 11], [14, 13], [11, 16], [13, 19], [10, 21]] as const) p.set(x, y, t1);
      grip(28, 34, 11, 13);
      break;
    case 'dagger':
      p.set(12, 17, m3);
      blade(18, 26, 11, 13);
      p.rect(9, 27, 15, 27, t1);
      grip(28, 31);
      p.rect(11, 32, 13, 32, t1);
      break;
    case 'wand':
      for (let y = 18; y <= 34; y++) {
        p.set(12, y, m2);
        p.set(13, y, m1);
      }
      p.rect(11, 18, 14, 18, t1);
      p.rect(12, 33, 13, 34, g0);
      gemDiamond(p, 12, 15, gem ?? [m1, m3], 1);
      break;
    case 'staff':
      for (let y = 12; y <= 46; y++) {
        p.set(12, y, y % 5 === 0 ? m3 : m2);
        p.set(13, y, m1);
      }
      p.set(10, 10, t1);
      p.set(10, 11, t0);
      p.set(15, 10, t1);
      p.set(15, 11, t0);
      p.rect(11, 12, 14, 12, t1);
      gemDiamond(p, 12, 8, gem ?? [m1, m3], 2);
      grip(28, 32, 12, 13);
      break;
    case 'mace':
      for (let y = 16; y <= 36; y++) {
        p.set(12, y, g1);
        p.set(13, y, g0);
      }
      for (let y = 9; y <= 15; y++) {
        const half = y === 9 || y === 15 ? 2 : 3;
        for (let x = 12 - half; x <= 12 + half; x++) p.set(x, y, x <= 11 && y <= 12 ? m3 : x >= 14 ? m1 : m2);
      }
      p.set(12, 8, m2);
      p.set(8, 12, m1);
      p.set(16, 12, m1);
      p.rect(11, 16, 14, 16, t1);
      p.rect(11, 37, 14, 37, t1);
      break;
    case 'hammer':
      for (let y = 12; y <= 42; y++) {
        p.set(12, y, g1);
        p.set(13, y, g0);
      }
      for (let y = 4; y <= 11; y++) for (let x = 6; x <= 19; x++) p.set(x, y, y === 4 || x === 6 ? m3 : y === 11 || x === 19 ? m0 : x < 12 ? m2 : m1);
      p.rect(11, 4, 14, 11, t1);
      if (gem) p.set(12, 7, gem[1]);
      p.rect(11, 43, 14, 43, t1);
      break;
    case 'bow':
      for (let y = 14; y <= 46; y++) {
        const bend = Math.round(4 * ((y - 30) / 16) ** 2);
        const x = 12 - bend;
        p.set(x, y, m2);
        p.set(x + 1, y, m1);
      }
      for (let y = 15; y <= 45; y++) p.set(8, y, t1);
      p.set(8, 14, m3);
      p.set(8, 46, m3);
      grip(28, 32, 12, 13);
      break;
  }
  const sprite = p.outline();
  spriteCache.set(key, sprite);
  return sprite;
}

/** A small cut gem centred on (cx, cy): `size` 1 is 3 px across, 2 is 5 px. */
function gemDiamond(p: Pix, cx: number, cy: number, gem: readonly [string, string], size: 1 | 2): void {
  for (let dy = -size; dy <= size; dy++) {
    const half = size - Math.abs(dy);
    for (let dx = -half; dx <= half; dx++) p.set(cx + dx, cy + dy, dx < 0 || dy < 0 ? gem[1] : gem[0]);
  }
  p.set(cx - 1, cy - 1 + (size === 1 ? 1 : 0), '#ffffff');
}

/** The code-drawn hat: facing right 3/4, brim centre at (16, 22) on a 32×32 canvas. */
export function hatSprite(id: HatLookId): SheetPixels {
  const key = `h:${id}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;
  const look: HatLook = HAT_LOOKS[id];
  const p = new Pix(HAT_ART.w, HAT_ART.h);
  const [d, m, l] = look.main;
  const [t0, t1] = look.trim;
  const gem = look.gem;
  const cx = HAT_ART.brimX;
  const by = HAT_ART.brimY;
  /** A dome from the brim up: lit top-left, shaded right. */
  const dome = (top: number, bottom: number, halfAtBottom: number, shiftX = 0) => {
    const height = bottom - top + 1;
    for (let y = top; y <= bottom; y++) {
      const t = (bottom + 0.5 - y) / height;
      const half = Math.round(halfAtBottom * Math.sqrt(Math.max(0, 1 - t * t)));
      for (let x = cx + shiftX - half; x <= cx + shiftX + half; x++) {
        const rel = (x - (cx + shiftX - half)) / Math.max(1, half * 2);
        p.set(x, y, rel < 0.3 && y < top + height * 0.6 ? l : rel > 0.72 ? d : m);
      }
    }
  };
  const band = (y0: number, y1: number, half: number, colors: readonly [string, string]) => {
    for (let y = y0; y <= y1; y++) for (let x = cx - half; x <= cx + half; x++) p.set(x, y, y === y0 ? colors[1] : colors[0]);
  };
  switch (look.shape) {
    case 'helm':
    case 'hornHelm':
      dome(by - 11, by - 1, 11);
      band(by - 2, by - 1, 11, look.trim);
      // Neck guard at the back (left), cheek guard down the side.
      p.rect(cx - 11, by, cx - 8, by + 4, d);
      p.rect(cx - 11, by, cx - 11, by + 4, m);
      p.set(cx - 3, by - 9, l);
      p.set(cx - 2, by - 10, l);
      if (look.shape === 'hornHelm') {
        for (let k = 0; k < 5; k++) {
          p.set(cx - 10 - (k >> 1), by - 7 - k, k > 2 ? t1 : t0);
          p.set(cx - 9 - (k >> 1), by - 7 - k, t1);
          p.set(cx + 9 + (k >> 1), by - 7 - k, k > 2 ? t1 : t0);
          p.set(cx + 10 + (k >> 1), by - 7 - k, t0);
        }
      }
      break;
    case 'headband':
      band(by - 3, by - 1, 11, [m, l]);
      p.rect(cx - 13, by - 2, cx - 12, by + 3, m);
      p.rect(cx - 14, by + 1, cx - 13, by + 5, d);
      break;
    case 'bandana':
      dome(by - 10, by - 1, 11);
      band(by - 2, by - 1, 11, look.trim);
      p.rect(cx - 14, by - 3, cx - 12, by - 1, m);
      p.rect(cx - 15, by - 1, cx - 13, by + 3, d);
      p.set(cx - 16, by + 2, d);
      break;
    case 'circlet':
      band(by - 2, by - 1, 11, look.main.slice(1) as unknown as readonly [string, string]);
      if (gem) gemDiamond(p, cx + 6, by - 2, gem, 1);
      break;
    case 'cap':
      dome(by - 11, by - 1, 13);
      for (const [x, y] of [[cx - 6, by - 8], [cx + 1, by - 10], [cx + 6, by - 5], [cx - 9, by - 3], [cx + 1, by - 4]] as const) {
        p.rect(x, y, x + 1, y + 1, t1);
      }
      band(by - 1, by, 12, look.trim);
      break;
    case 'crown': {
      const top = by - 12;
      p.rect(cx - 8, top + 3, cx + 8, top + 5, m);
      p.rect(cx - 8, top + 3, cx + 8, top + 3, l);
      for (const x of [cx - 8, cx - 4, cx, cx + 4, cx + 8]) {
        p.set(x, top + 2, m);
        p.set(x, top + 1, l);
      }
      if (gem) for (const x of [cx - 5, cx, cx + 5]) p.set(x, top + 4, gem[1]);
      break;
    }
    case 'veil':
      band(by - 2, by - 1, 11, look.trim);
      for (let y = by - 2; y <= by + 9; y++) for (let x = cx - 13; x <= cx - 8; x++) p.set(x, y, x === cx - 13 ? d : (x + y) % 3 === 0 ? l : m);
      if (gem) gemDiamond(p, cx + 6, by - 2, gem, 1);
      break;
    case 'pointHat': {
      // Wide brim, a short cone, and a soft tip folded back over the back of the head: there is no room
      // above the Mage's head for a point that stands up (HAT_ART.maxRise).
      for (let y = by - 1; y <= by + 1; y++) {
        const half = y === by ? 15 : 13;
        for (let x = cx - half; x <= cx + half; x++) p.set(x, y, y === by - 1 ? m : d);
      }
      const top = by - HAT_ART.maxRise + 1;
      for (let y = by - 2; y >= top + 1; y--) {
        const k = by - 2 - y;
        const half = Math.round(9 - k * 0.5);
        const lean = k >> 2;
        const x0 = cx - half - lean;
        const x1 = cx + half - lean;
        for (let x = x0; x <= x1; x++) p.set(x, y, x - x0 < 3 ? l : x > x1 - 3 ? d : m);
      }
      // The fold: over the crown, then down the back (left), lit on top.
      for (let x = cx - 8; x <= cx; x++) p.set(x, top, x < cx - 4 ? l : m);
      for (let x = cx - 11; x <= cx - 6; x++) p.set(x, top + 1, x < cx - 9 ? m : l);
      for (let x = cx - 13; x <= cx - 9; x++) p.set(x, top + 2, x === cx - 13 ? d : m);
      for (let x = cx - 14; x <= cx - 11; x++) p.set(x, top + 3, d);
      p.rect(cx - 14, top + 4, cx - 13, top + 4, d);
      band(by - 4, by - 2, 8, look.trim);
      if (gem) gemDiamond(p, cx + 3, by - 3, gem, 1);
      break;
    }
    case 'brimHat':
      for (let x = cx - 15; x <= cx + 15; x++) {
        p.set(x, by - 1, m);
        p.set(x, by, d);
      }
      for (let y = by - 10; y <= by - 2; y++) for (let x = cx - 8; x <= cx + 8; x++) p.set(x, y, x < cx - 5 ? l : x > cx + 5 ? d : m);
      band(by - 4, by - 2, 8, look.trim);
      if (gem) for (let k = 0; k < 7; k++) p.set(cx - 10 - (k >> 1), by - 5 - k, k % 2 ? gem[0] : gem[1]);
      break;
    case 'featherCap':
      dome(by - 10, by - 1, 10);
      for (let x = cx + 4; x <= cx + 13; x++) p.set(x, by - 1, d);
      for (let k = 0; k < 9; k++) p.set(cx - 9 - (k >> 1), by - 3 - k, k % 2 ? t0 : t1);
      break;
    case 'hood': {
      // A soft cowl: a dome with a point that flops back, cloth down the back of the neck, the face left open.
      dome(by - 11, by - 1, 12, -1);
      for (let k = 0; k < 4; k++) p.rect(cx - 9 - k, by - 10 - (k >> 1), cx - 6 - k, by - 10, k < 2 ? m : d);
      for (let y = by; y <= by + 8; y++) {
        const x0 = cx - 13 + ((y - by) >> 2);
        for (let x = x0; x <= cx - 5; x++) p.set(x, y, x === x0 ? d : x > cx - 7 ? d : m);
      }
      // The opening's edge frames the face: a trim line across the brow and down the cheek.
      for (let x = cx - 4; x <= cx + 11; x++) p.set(x, by - 1, look.trim[1]);
      for (let y = by; y <= by + 5; y++) p.set(cx - 4, y, look.trim[0]);
      // A fold.
      for (let y = by - 8; y <= by - 2; y++) p.set(cx - 2 - ((by - y) >> 2), y, d);
      break;
    }
  }
  const sprite = p.outline();
  spriteCache.set(key, sprite);
  return sprite;
}

/** The code-drawn shield: facing the viewer, centred on (12, 12) of a 24×24 canvas. */
export function shieldSprite(id: OffhandLookId): SheetPixels {
  const key = `o:${id}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;
  const look: OffhandLook = OFFHAND_LOOKS[id];
  const p = new Pix(OFFHAND_ART.w, OFFHAND_ART.h);
  const [d, m, l] = look.main;
  const [t0, t1] = look.trim;
  const emblem = look.emblem ?? look.trim;
  const c = OFFHAND_ART.gripX;
  if (look.shape === 'towerShield') {
    for (let y = 2; y <= 21; y++) {
      const half = y > 17 ? 21 - y + 3 : 7;
      for (let x = c - half; x <= c + half; x++) p.set(x, y, Math.abs(x - c) === half || y === 2 ? t1 : x < c - 3 ? l : x > c + 3 ? d : m);
    }
  } else {
    const r = look.shape === 'buckler' ? 6.5 : 8.5;
    for (let y = 0; y < OFFHAND_ART.h; y++) {
      for (let x = 0; x < OFFHAND_ART.w; x++) {
        const dist = Math.hypot(x + 0.5 - c, y + 0.5 - c);
        if (dist > r) continue;
        p.set(x, y, dist > r - 1.6 ? (x + y < 2 * c ? t1 : t0) : x + y < 2 * c - 4 ? l : x + y > 2 * c + 4 ? d : m);
      }
    }
  }
  // The emblem: our own small sun.
  p.rect(c - 1, c - 1, c, c, emblem[1]);
  for (const [dx, dy] of [[0, -3], [0, 3], [-3, 0], [3, 0]] as const) p.set(c + dx - (dx > 0 ? 1 : 0), c + dy - (dy > 0 ? 1 : 0), emblem[0]);
  const sprite = p.outline();
  spriteCache.set(key, sprite);
  return sprite;
}
