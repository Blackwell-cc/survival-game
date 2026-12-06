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
  | 'grassTuft'
  // Map 2, Mushroom Forest: texture key = 'prop_mf_' + the snake_case name (src/render/forestAssets.ts)
  | 'mfTreeDark'
  | 'mfTreeDarkB'
  | 'mfMushroomRed'
  | 'mfMushroomBlue'
  | 'mfMushroomCluster'
  | 'mfLog'
  | 'mfStump'
  | 'mfRockMossy'
  | 'mfFern'
  | 'mfGlowFlowers'
  | 'mfHollowTree'
  | 'mfFairyRing'
  | 'mfGlowPond'
  | 'mfRuinedHut'
  | 'mfLanternShroom'
  // Meadow stage kit (Codex N42): texture keys in src/render/stageKitArt.ts
  | 'mdOak'
  | 'mdBirch'
  | 'mdBerryBush'
  | 'mdFlowerBush'
  | 'mdTallGrass'
  | 'mdReeds'
  | 'mdLog'
  | 'mdStump'
  | 'mdBoulders'
  | 'mdCairn'
  | 'mdSignpost'
  | 'mdFenceBroken'
  | 'mdHayBale'
  | 'mdPatchSun'
  | 'mdPatchSunB'
  | 'mdPatchLush'
  | 'mdPatchClover'
  | 'mdPatchFlowers'
  | 'mdPatchDirt'
  | 'mdPatchDirtB'
  | 'mdDaisies'
  | 'mdTwigs'
  | 'mdPebbles'
  | 'mdShrooms'
  // Mushroom Forest stage kit (Codex N43)
  | 'mfRootArch'
  | 'mfShelfStump'
  | 'mfBushDark'
  | 'mfGlowReeds'
  | 'mfRocks'
  | 'mfRuinPillar'
  | 'mfRuinWall'
  | 'mfSignpost'
  | 'mfPatchMoss'
  | 'mfPatchMossB'
  | 'mfPatchLeaves'
  | 'mfPatchRoots'
  | 'mfPatchGlowMoss'
  | 'mfPuddle'
  | 'mfTinyShrooms'
  | 'mfSpores'
  | 'mfTwigs'
  | 'mfMossPebbles'
  | 'mfLightShaft';

export interface DecorDef {
  /**
   * The footprint nothing can walk through: an oval this wide and deep (half sizes), centred `lift` px
   * above the piece's foot point. Left out = walk over it.
   */
  block?: { rx: number; ry: number; lift: number };
  /** For a piece that stands on separate feet (an arch you walk under): one oval per foot, `dx` px from the foot point. */
  feet?: readonly { dx: number; rx: number; ry: number; lift: number }[];
  /**
   * Lies flat on the ground: drawn under everyone instead of sorted by depth. 'patch' lies under the other flat pieces
   * too (a big patch of sunlit grass, dirt or moss that the flowers and pebbles sit on).
   */
  flat?: boolean | 'patch';
  /** Drawn over everyone as light (a sunbeam through the canopy): never blocks and never hides the hero. */
  light?: boolean;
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
  // ---- Mushroom Forest
  mfTreeDark: { block: { rx: 18, ry: 12, lift: 8 } },
  mfTreeDarkB: { block: { rx: 20, ry: 13, lift: 8 } },
  mfMushroomRed: { block: { rx: 18, ry: 11, lift: 8 } },
  mfMushroomBlue: { block: { rx: 18, ry: 11, lift: 8 } },
  mfMushroomCluster: {},
  mfLog: { block: { rx: 36, ry: 9, lift: 8 } },
  mfStump: { block: { rx: 12, ry: 8, lift: 6 } },
  mfRockMossy: { block: { rx: 28, ry: 17, lift: 14 } },
  mfFern: { flat: true },
  mfGlowFlowers: { flat: true },
  mfHollowTree: { block: { rx: 46, ry: 24, lift: 20 } },
  mfFairyRing: { flat: true },
  mfGlowPond: { block: { rx: 82, ry: 38, lift: 0 }, flat: true },
  mfRuinedHut: { block: { rx: 54, ry: 22, lift: 18 } },
  mfLanternShroom: { block: { rx: 8, ry: 6, lift: 4 } },
  // ---- Meadow stage kit (N42): footprints from each picture's trunk or base, not its leaves
  mdOak: { block: { rx: 20, ry: 12, lift: 8 } },
  mdBirch: { block: { rx: 13, ry: 8, lift: 6 } },
  mdBerryBush: { block: { rx: 17, ry: 10, lift: 7 } },
  mdFlowerBush: { block: { rx: 17, ry: 10, lift: 7 } },
  mdTallGrass: {},
  mdReeds: {},
  mdLog: { block: { rx: 38, ry: 9, lift: 8 } },
  mdStump: { block: { rx: 13, ry: 8, lift: 5 } },
  mdBoulders: { block: { rx: 34, ry: 17, lift: 14 } },
  mdCairn: { block: { rx: 10, ry: 7, lift: 5 } },
  mdSignpost: { block: { rx: 7, ry: 5, lift: 3 } },
  mdFenceBroken: { block: { rx: 26, ry: 6, lift: 6 } },
  mdHayBale: { block: { rx: 15, ry: 9, lift: 6 } },
  mdPatchSun: { flat: 'patch' },
  mdPatchSunB: { flat: 'patch' },
  mdPatchLush: { flat: 'patch' },
  mdPatchClover: { flat: 'patch' },
  mdPatchFlowers: { flat: 'patch' },
  mdPatchDirt: { flat: 'patch' },
  mdPatchDirtB: { flat: 'patch' },
  mdDaisies: { flat: true },
  mdTwigs: { flat: true },
  mdPebbles: { flat: true },
  mdShrooms: { flat: true },
  // ---- Mushroom Forest stage kit (N43). The root arch can be walked under: only its two feet block.
  mfRootArch: { feet: [{ dx: -42, rx: 13, ry: 8, lift: 6 }, { dx: 42, rx: 13, ry: 8, lift: 6 }] },
  mfShelfStump: { block: { rx: 15, ry: 9, lift: 6 } },
  mfBushDark: { block: { rx: 17, ry: 10, lift: 7 } },
  mfGlowReeds: {},
  mfRocks: { block: { rx: 34, ry: 17, lift: 14 } },
  mfRuinPillar: { block: { rx: 13, ry: 8, lift: 5 } },
  mfRuinWall: { block: { rx: 40, ry: 9, lift: 8 } },
  mfSignpost: { block: { rx: 7, ry: 5, lift: 3 } },
  mfPatchMoss: { flat: 'patch' },
  mfPatchMossB: { flat: 'patch' },
  mfPatchLeaves: { flat: 'patch' },
  mfPatchRoots: { flat: 'patch' },
  mfPatchGlowMoss: { flat: 'patch' },
  mfPuddle: { flat: 'patch' },
  mfTinyShrooms: { flat: true },
  mfSpores: { flat: true },
  mfTwigs: { flat: true },
  mfMossPebbles: { flat: true },
  mfLightShaft: { light: true },
};

export type LandmarkId =
  | 'pond'
  | 'windmill'
  | 'flowerField'
  | 'camp'
  | 'stoneCircle'
  // Map 2
  | 'fairyRing'
  | 'hollowTree'
  | 'glowPond'
  | 'logClearing'
  | 'ruinedHut';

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

/**
 * A little group of scenery (Codex's stage kit rule, docs/art-previews/n42-stage-kit.md): one big piece (a tree, a boulder,
 * a ruined pillar) with 2–5 small ones round its foot within 80 px, and often a patch of shady grass or moss under it.
 * Groups keep `space` px of open ground between each other so the field reads as clumps and clearings, not even noise.
 */
export interface ClusterDef {
  count: number;
  anchors: readonly DecorKind[];
  /** Picked at random for the small pieces; repeat a kind to make it more likely. */
  small: readonly DecorKind[];
  /** How many small pieces (inclusive). */
  smallCount: readonly [number, number];
  /** Ground patches that may lie under the big piece (one of them, or none when the roll misses). */
  under?: readonly DecorKind[];
  /** Chance of a patch under the group. */
  underChance?: number;
  /** Open ground kept between groups (edge to edge, each group counted 80 px round). */
  space: number;
}

/** Big flat patches spread over the whole field (sunlit grass, clover, dirt): kinds with their weights, and how many per 512 × 512 px. */
export interface PatchDef {
  kinds: readonly (readonly [DecorKind, number])[];
  per512: number;
}

/** How a map's ground and air look (the renderer reads this; nothing in the rules does). */
export interface MapLook {
  /** Which ground tile repeats over the field. */
  ground: 'meadow' | 'forestFloor';
  /** Colours of the dark floor under the forest round the edge: just outside the walkable edge, and deeper in. */
  floor: { edge: number; deep: number };
  /** 0 = bright day; up to 1 = a dark vignette closing in from the screen's corners. */
  dim: number;
  /** Glowing spores drifting about (how many are in view at once). */
  motes: number;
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
  /** Groups of scenery, placed before the single scattered pieces. */
  clusters?: readonly ClusterDef[];
  /** Flat ground patches, placed last (they never block). */
  patches?: PatchDef;
  scatter: readonly ScatterDef[];
  /** The trees that make the thick forest round the edge (drawn only; the edge itself stops movement). */
  edgeTrees: readonly DecorKind[];
  look: MapLook;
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
        { kind: 'mdPatchLush', dx: -40, dy: 40 },
        { kind: 'pond', dx: 0, dy: 0 },
        { kind: 'rockSmall', dx: -100, dy: 34 },
        { kind: 'rockSmall', dx: 96, dy: -30, flip: true },
        { kind: 'bush', dx: 112, dy: 44 },
        { kind: 'mdReeds', dx: -90, dy: -4 },
        { kind: 'mdReeds', dx: 86, dy: 18, flip: true },
        { kind: 'mdReeds', dx: -40, dy: -30, flip: true },
        { kind: 'grassTuft', dx: -60, dy: 60 },
        { kind: 'grassTuft', dx: 54, dy: 66 },
      ],
    },
    {
      id: 'windmill', x: 1800, y: -1500, clear: 260, chest: [0, 64],
      pieces: [
        { kind: 'mdPatchDirt', dx: 0, dy: 40 },
        { kind: 'windmill', dx: 0, dy: 0 },
        { kind: 'fence', dx: -112, dy: 34 },
        { kind: 'fence', dx: 112, dy: 34, flip: true },
        { kind: 'mdHayBale', dx: -150, dy: -10 },
        { kind: 'mdHayBale', dx: -128, dy: -34, flip: true },
        { kind: 'mdHayBale', dx: 150, dy: -18 },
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
        { kind: 'mdPatchDirtB', dx: 0, dy: 10 },
        { kind: 'tent', dx: -46, dy: -22 },
        { kind: 'campfire', dx: 44, dy: 26 },
        { kind: 'mdLog', dx: 70, dy: 70, flip: true },
        { kind: 'mdSignpost', dx: -160, dy: 96 },
        { kind: 'mdTwigs', dx: 10, dy: 40 },
        { kind: 'grassTuft', dx: -110, dy: 70 },
      ],
      crates: [[-120, 34], [-98, 66], [112, -34], [134, 6], [106, 70], [-22, 104], [62, -72], [-138, -42], [150, 52]],
    },
    {
      id: 'stoneCircle', x: 100, y: -2500, clear: 260, chest: [0, 8],
      pieces: [{ kind: 'mdPatchClover', dx: 0, dy: 0 }, ...STONE_RING, { kind: 'mdCairn', dx: 0, dy: -14 }],
    },
  ],
  // Groups first (Codex N42 stage kit): about 110 clumps of trees or boulders with grass, stumps and bushes round them.
  // Together with the single pieces below there are about as many things to bump into as before (~340 vs 316), so the
  // stage balance the bots measured still holds; only the look changed.
  clusters: [
    {
      count: 70,
      anchors: ['mdOak', 'mdOak', 'mdBirch', 'treeRound'],
      small: ['mdTallGrass', 'mdTallGrass', 'mdTallGrass', 'mdStump', 'mdBerryBush', 'mdFlowerBush', 'mdShrooms', 'rockSmall'],
      smallCount: [3, 5],
      under: ['mdPatchLush'],
      underChance: 0.8,
      space: 140,
    },
    {
      count: 40,
      anchors: ['mdBoulders', 'rockBig'],
      small: ['mdTallGrass', 'mdTallGrass', 'rockSmall', 'rockSmall', 'mdPebbles', 'mdCairn', 'mdDaisies'],
      smallCount: [3, 5],
      under: ['mdPatchDirt', 'mdPatchDirtB', 'mdPatchClover'],
      underChance: 0.5,
      space: 140,
    },
  ],
  // Sunlit grass, clover, flowers and bare dirt break up the field (about 3.5 per 512 × 512 px).
  patches: {
    kinds: [['mdPatchSun', 30], ['mdPatchSunB', 25], ['mdPatchClover', 18], ['mdPatchFlowers', 10], ['mdPatchDirt', 9], ['mdPatchDirtB', 8]],
    per512: 3.5,
  },
  scatter: [
    { kind: 'treeRound', count: 10 },
    { kind: 'pineA', count: 20 },
    { kind: 'pineB', count: 20 },
    { kind: 'rockBig', count: 10 },
    { kind: 'bush', count: 15 },
    { kind: 'fence', count: 6 },
    { kind: 'mdFenceBroken', count: 8 },
    { kind: 'mdHayBale', count: 12 },
    { kind: 'mdLog', count: 14 },
    { kind: 'mdCairn', count: 8 },
    { kind: 'mdSignpost', count: 5 },
    { kind: 'rockSmall', count: 90 },
    { kind: 'flowers', count: 120 },
    { kind: 'mdTallGrass', count: 140 },
    { kind: 'mdDaisies', count: 260 },
    { kind: 'mdTwigs', count: 140 },
    { kind: 'mdPebbles', count: 180 },
    { kind: 'grassTuft', count: 1000 },
  ],
  edgeTrees: ['pineA', 'pineB'],
  look: { ground: 'meadow', floor: { edge: 0x3a7135, deep: 0x2c5a2e }, dim: 0, motes: 0 },
};

/**
 * Map 2: the mushroom forest. Same 9,600 × 9,600 px field as map 1 but roughly twice as many trees, rocks and
 * logs (so the way through is narrower and the crowd bunches up more), a dark mossy floor, and glowing fungus
 * to find your way by. The five landmarks sit 20–30 seconds' walk from the start, in different corners than
 * map 1's so the two maps don't feel like the same map re-skinned.
 */
export const MUSHROOM_FOREST_MAP: MapDef = {
  half: 4800,
  edge: 70,
  forestDepth: 300,
  startClear: 380,
  gap: 60,
  landmarks: [
    {
      // A ring of toadstools in the grass, with a glowing lantern mushroom on either side.
      id: 'fairyRing', x: -1500, y: -1700, clear: 300, chest: [0, 8],
      pieces: [
        { kind: 'mfFairyRing', dx: 0, dy: 0 },
        { kind: 'mfLanternShroom', dx: -122, dy: 22 },
        { kind: 'mfLanternShroom', dx: 126, dy: 18, flip: true },
        { kind: 'mfMushroomCluster', dx: -96, dy: -52 },
        { kind: 'mfMushroomCluster', dx: 100, dy: -48, flip: true },
        { kind: 'mfGlowFlowers', dx: -60, dy: 70 },
        { kind: 'mfGlowFlowers', dx: 70, dy: 74 },
      ],
    },
    {
      // An enormous old tree with a glowing hollow you could walk into.
      id: 'hollowTree', x: 1800, y: -1250, clear: 300, chest: [0, 56],
      pieces: [
        { kind: 'mfHollowTree', dx: 0, dy: 0 },
        { kind: 'mfMushroomCluster', dx: -92, dy: 34 },
        { kind: 'mfMushroomCluster', dx: 98, dy: 40, flip: true },
        { kind: 'mfStump', dx: -140, dy: 58 },
        { kind: 'mfFern', dx: 60, dy: 92 },
        { kind: 'mfFern', dx: -50, dy: 96, flip: true },
      ],
    },
    {
      // A still pool that glows blue-green at night.
      id: 'glowPond', x: -1900, y: 1350, clear: 300, chest: [0, 62],
      pieces: [
        { kind: 'mfGlowPond', dx: 0, dy: 0 },
        { kind: 'mfLanternShroom', dx: -112, dy: 48 },
        { kind: 'mfMushroomCluster', dx: 104, dy: 52, flip: true },
        { kind: 'mfGlowFlowers', dx: -70, dy: 92 },
        { kind: 'mfGlowFlowers', dx: 66, dy: 96, flip: true },
        { kind: 'mfRockMossy', dx: 128, dy: -22 },
      ],
    },
    {
      // Three fallen logs round a sunny gap in the canopy.
      id: 'logClearing', x: 1350, y: 1950, clear: 300, chest: [0, 24],
      pieces: [
        { kind: 'mfLog', dx: -104, dy: 34 },
        { kind: 'mfLog', dx: 100, dy: 12, flip: true },
        { kind: 'mfLog', dx: 6, dy: 104 },
        { kind: 'mfStump', dx: -42, dy: -42 },
        { kind: 'mfStump', dx: 52, dy: -52 },
        { kind: 'mfGlowFlowers', dx: -12, dy: 18 },
        { kind: 'mfMushroomCluster', dx: 140, dy: 74 },
      ],
    },
    {
      // What is left of a woodcutter's hut, with his crates still stacked outside.
      id: 'ruinedHut', x: 150, y: 2650, clear: 300, chest: [0, 78],
      pieces: [
        { kind: 'mfRuinedHut', dx: 0, dy: 0 },
        { kind: 'mfStump', dx: -118, dy: 12 },
        { kind: 'mfStump', dx: 122, dy: 20 },
        { kind: 'mfFern', dx: -70, dy: 62 },
        { kind: 'mfFern', dx: 74, dy: 66, flip: true },
      ],
      crates: [[-112, 44], [-88, 74], [104, 46], [128, 76], [-34, 112], [58, 114]],
    },
  ],
  // Groups first (Codex N43 stage kit): trees and giant mushrooms with bushes, reeds and ferns round them and moss, leaves or
  // roots underneath; and old ruins (pillars, walls, a root arch). About 2.4× as dense as map 1 overall (~770 obstacles,
  // as before the kit), roughly one per 350 × 350 px of ground (map 1: one per 540 × 540).
  clusters: [
    {
      count: 70,
      anchors: ['mfTreeDark', 'mfTreeDarkB', 'mfMushroomRed', 'mfMushroomBlue'],
      small: ['mfBushDark', 'mfShelfStump', 'mfGlowReeds', 'mfGlowReeds', 'mfFern', 'mfFern', 'mfMushroomCluster', 'mfGlowFlowers'],
      smallCount: [3, 5],
      under: ['mfPatchMoss', 'mfPatchMossB', 'mfPatchLeaves', 'mfPatchRoots', 'mfPatchGlowMoss'],
      underChance: 0.85,
      space: 140,
    },
    {
      count: 26,
      anchors: ['mfRocks', 'mfRuinPillar', 'mfRuinWall', 'mfRootArch'],
      small: ['mfFern', 'mfMossPebbles', 'mfGlowReeds', 'mfTinyShrooms', 'mfRuinPillar', 'mfLanternShroom'],
      smallCount: [2, 4],
      under: ['mfPatchMoss', 'mfPatchRoots', 'mfPatchGlowMoss'],
      underChance: 0.7,
      space: 140,
    },
  ],
  // Fallen leaves, puddles and moss between the groups, sparser than on the meadow (moss mostly belongs to the groups).
  patches: {
    kinds: [['mfPatchLeaves', 35], ['mfPatchMossB', 25], ['mfPuddle', 20], ['mfPatchMoss', 20]],
    per512: 1.6,
  },
  scatter: [
    { kind: 'mfTreeDark', count: 220 },
    { kind: 'mfTreeDarkB', count: 160 },
    { kind: 'mfMushroomRed', count: 30 },
    { kind: 'mfMushroomBlue', count: 30 },
    { kind: 'mfLog', count: 32 },
    { kind: 'mfStump', count: 50 },
    { kind: 'mfRockMossy', count: 40 },
    { kind: 'mfLanternShroom', count: 24 },
    { kind: 'mfSignpost', count: 5 },
    { kind: 'mfMushroomCluster', count: 120 },
    { kind: 'mfGlowFlowers', count: 150 },
    { kind: 'mfTinyShrooms', count: 260 },
    { kind: 'mfSpores', count: 200 },
    { kind: 'mfTwigs', count: 200 },
    { kind: 'mfMossPebbles', count: 180 },
    { kind: 'mfLightShaft', count: 190 },
    { kind: 'mfFern', count: 900 },
  ],
  edgeTrees: ['mfTreeDark', 'mfTreeDarkB'],
  look: { ground: 'forestFloor', floor: { edge: 0x25402f, deep: 0x1a2e24 }, dim: 0.4, motes: 26 },
};
