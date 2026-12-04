/**
 * The look and layout of a map (docs/03-stages-monsters.md "หน้าตาแมป"): a square field with a pine
 * forest all round the edge, obstacles, and five fixed landmarks where treasure chests appear.
 * Landmarks are fixed here; trees, rocks, bushes and crates around them are scattered from the run's
 * seed, so the map feels familiar but never exactly the same. Distances are world pixels; the hero
 * stands 46 px tall. (0, 0) is the middle of the map, where the hero starts.
 */

/** Scenery pieces. The renderer picks the picture for each (src/render/assets.ts). */
export type DecorKind =
  | 'pineA'
  | 'pineB'
  | 'treeRound'
  | 'bush'
  | 'rockBig'
  | 'rockSmall'
  | 'fence'
  | 'pond'
  | 'windmill'
  | 'flowers'
  | 'standingStone'
  | 'tent'
  | 'campfire'
  | 'grassTuft';

export interface DecorDef {
  /**
   * The footprint nothing can walk through: an oval this wide and deep (half sizes), centred `lift` px
   * above the piece's foot point. Left out = walk over it.
   */
  block?: { rx: number; ry: number; lift: number };
  /** Lies flat on the ground: drawn under everyone instead of sorted by depth. */
  flat?: boolean;
}

export const DECOR: Record<DecorKind, DecorDef> = {
  pineA: { block: { rx: 17, ry: 12, lift: 8 } },
  pineB: { block: { rx: 20, ry: 13, lift: 8 } },
  treeRound: { block: { rx: 20, ry: 13, lift: 8 } },
  bush: { block: { rx: 17, ry: 11, lift: 8 } },
  rockBig: { block: { rx: 31, ry: 19, lift: 16 } },
  rockSmall: {},
  fence: { block: { rx: 27, ry: 7, lift: 8 } },
  // The pond's foot point is its middle (it lies flat), so its water is centred there.
  pond: { block: { rx: 80, ry: 38, lift: 0 }, flat: true },
  windmill: { block: { rx: 38, ry: 20, lift: 16 } },
  flowers: { flat: true },
  standingStone: { block: { rx: 13, ry: 8, lift: 5 } },
  tent: { block: { rx: 36, ry: 18, lift: 14 } },
  campfire: { block: { rx: 13, ry: 8, lift: 6 } },
  grassTuft: { flat: true },
};

export type LandmarkId = 'pond' | 'windmill' | 'flowerField' | 'camp' | 'stoneCircle';

export interface LandmarkDef {
  id: LandmarkId;
  x: number;
  y: number;
  /** Nothing random is scattered within this distance, so the landmark stays easy to read. */
  clear: number;
  /** Where its treasure chest appears (from the landmark's middle). */
  chest: readonly [number, number];
  pieces: readonly { kind: DecorKind; dx: number; dy: number; flip?: boolean }[];
  /** Crates and barrels that always stand here at the start (the camp has lots). */
  crates?: readonly (readonly [number, number])[];
}

export interface ScatterDef {
  kind: DecorKind;
  count: number;
}

export interface MapDef {
  /** Half the map's width and height: the field runs from -half to +half both ways. */
  half: number;
  /** How far in from the edge the forest stops the hero and monsters. */
  edge: number;
  /** How deep the drawn forest band goes past the edge (the camera never shows beyond it). */
  forestDepth: number;
  /** Kept clear of random obstacles around the start. */
  startClear: number;
  /** Smallest gap between two obstacles, so there is always a way through (no walls, no dead ends). */
  gap: number;
  landmarks: readonly LandmarkDef[];
  scatter: readonly ScatterDef[];
}

const STONE_RING = Array.from({ length: 7 }, (_, k) => {
  const angle = (k / 7) * Math.PI * 2 - Math.PI / 2;
  return { kind: 'standingStone' as const, dx: Math.round(Math.cos(angle) * 108), dy: Math.round(Math.sin(angle) * 78), flip: k % 2 === 1 };
});

/**
 * Map 1: the slime field. 9,600 × 9,600 px, about 43 seconds' walk from the middle to the edge (owner
 * 2026-12-05: much wider than the first 3,200 px, with fewer trees and rocks so the first map feels open
 * and friendly). The landmarks sit 15–25 seconds' walk from the start, in every direction.
 */
export const SLIME_FIELD_MAP: MapDef = {
  half: 4800,
  edge: 70,
  forestDepth: 300,
  startClear: 420,
  gap: 72,
  landmarks: [
    {
      id: 'pond', x: -1700, y: -1250, clear: 260, chest: [0, 76],
      pieces: [
        { kind: 'pond', dx: 0, dy: 0 },
        { kind: 'rockSmall', dx: -100, dy: 34 },
        { kind: 'rockSmall', dx: 96, dy: -30, flip: true },
        { kind: 'bush', dx: 112, dy: 44 },
        { kind: 'grassTuft', dx: -60, dy: 60 },
        { kind: 'grassTuft', dx: 54, dy: 66 },
      ],
    },
    {
      id: 'windmill', x: 1800, y: -1500, clear: 260, chest: [0, 64],
      pieces: [
        { kind: 'windmill', dx: 0, dy: 0 },
        { kind: 'fence', dx: -112, dy: 34 },
        { kind: 'fence', dx: 112, dy: 34, flip: true },
        { kind: 'flowers', dx: -62, dy: 84 },
        { kind: 'flowers', dx: 70, dy: 92 },
      ],
    },
    {
      id: 'flowerField', x: -1600, y: 1700, clear: 260, chest: [10, 40],
      pieces: [
        ...([[-90, -50], [0, -80], [86, -36], [-110, 30], [-30, 6], [64, 44], [-50, 96], [104, 98], [24, 128], [-128, 104]] as const).map(
          ([dx, dy], k) => ({ kind: 'flowers' as const, dx, dy, flip: k % 2 === 0 }),
        ),
        { kind: 'bush', dx: -168, dy: -12 },
        { kind: 'bush', dx: 160, dy: 24 },
      ],
    },
    {
      id: 'camp', x: 1900, y: 1400, clear: 260, chest: [0, 76],
      pieces: [
        { kind: 'tent', dx: -46, dy: -22 },
        { kind: 'campfire', dx: 44, dy: 26 },
        { kind: 'grassTuft', dx: -110, dy: 70 },
      ],
      crates: [[-120, 34], [-98, 66], [112, -34], [134, 6], [106, 70], [-22, 104], [62, -72], [-138, -42], [150, 52]],
    },
    {
      id: 'stoneCircle', x: 100, y: -2500, clear: 260, chest: [0, 8],
      pieces: STONE_RING,
    },
  ],
  // About a third as dense as the first draft: roughly one tree, rock or bush per 300 × 300 px.
  scatter: [
    { kind: 'treeRound', count: 90 },
    { kind: 'pineA', count: 45 },
    { kind: 'pineB', count: 45 },
    { kind: 'rockBig', count: 40 },
    { kind: 'bush', count: 80 },
    { kind: 'fence', count: 16 },
    { kind: 'rockSmall', count: 110 },
    { kind: 'flowers', count: 160 },
    { kind: 'grassTuft', count: 1300 },
  ],
};
