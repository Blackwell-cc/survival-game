import type { Appearance } from './appearance';

/**
 * The hub village, หมู่บ้านรุ่งอรุณ (docs/03-stages-monsters.md "หมู่บ้านกลาง"). The town sits in the
 * top half of the map inside a wooden palisade; the forest where a new character wakes up fills the
 * bottom half. The forest road leads to the south gate; the north gate opens the world map.
 *
 * World pixels with (0, 0) at the top-left corner; the hero stands 46 px tall, the same scale as a run.
 * Buildings face south (the camera's side): x is the middle of the front wall and y its bottom edge,
 * where it meets the ground. src/sim/hub.ts turns this into collision shapes; src/render/hubArt.ts
 * draws every piece.
 */

export const HUB_W = 3000;
export const HUB_H = 3400;

/** The palisade round the town. */
export const TOWN = { left: 400, right: 2600, top: 300, bottom: 1900 } as const;
/** Middle of the town gates (both on the x of the main avenue). */
export const GATE_X = 1500;
/** Half the width of a gatehouse; the wall stops here. */
export const GATE_HALF = 120;
/** Half the width of the passage between the gate towers. */
export const GATE_PASSAGE = 52;

export type HubPieceKind =
  // buildings
  | 'house'
  | 'houseBlue'
  | 'inn'
  | 'potionShop'
  | 'smithy'
  | 'guildHall'
  | 'gate'
  | 'wardrobeTent'
  | 'stallRed'
  | 'stallBlue'
  | 'stallGreen'
  | 'questBoard'
  | 'marketBoard'
  | 'fountain'
  // town props
  | 'wallH'
  | 'wallPost'
  | 'lamp'
  | 'bench'
  | 'planter'
  | 'dummy'
  | 'anvil'
  | 'weaponRack'
  | 'well'
  | 'signpost'
  | 'hay'
  // field props (the same art as the run map)
  | 'crate'
  | 'barrel'
  | 'pineA'
  | 'pineB'
  | 'treeRound'
  | 'bush'
  | 'rockBig'
  | 'rockSmall'
  | 'flowers'
  | 'grassTuft'
  | 'pond'
  | 'tent'
  | 'campfire'
  | 'fence'
  | 'standingStone';

/**
 * What blocks the hero: a box `w` wide reaching `d` px back from the piece's foot line, or an oval
 * (half sizes rx, ry) centred `lift` px above the foot point. Left out = walk over it.
 */
export type HubBlock = { box: { w: number; d: number } } | { oval: { rx: number; ry: number; lift: number } };

export interface HubPieceDef {
  block?: HubBlock;
  /** Lies flat on the ground: drawn under everyone instead of sorted by depth. */
  flat?: boolean;
}

export const HUB_PIECES: Record<HubPieceKind, HubPieceDef> = {
  house: { block: { box: { w: 118, d: 64 } } },
  houseBlue: { block: { box: { w: 118, d: 64 } } },
  inn: { block: { box: { w: 172, d: 70 } } },
  potionShop: { block: { box: { w: 134, d: 66 } } },
  smithy: { block: { box: { w: 186, d: 66 } } },
  guildHall: { block: { box: { w: 234, d: 86 } } },
  // The gate's towers block (see gateBlocks in src/sim/hub.ts); the passage between them is open.
  gate: {},
  wardrobeTent: { block: { box: { w: 112, d: 48 } } },
  stallRed: { block: { box: { w: 96, d: 22 } } },
  stallBlue: { block: { box: { w: 96, d: 22 } } },
  stallGreen: { block: { box: { w: 96, d: 22 } } },
  questBoard: { block: { box: { w: 66, d: 12 } } },
  marketBoard: { block: { box: { w: 74, d: 12 } } },
  fountain: { block: { oval: { rx: 84, ry: 34, lift: 26 } } },
  wallH: { block: { box: { w: 64, d: 18 } } },
  wallPost: { block: { box: { w: 14, d: 12 } } },
  lamp: { block: { oval: { rx: 5, ry: 4, lift: 2 } } },
  bench: { block: { box: { w: 40, d: 10 } } },
  planter: { block: { box: { w: 38, d: 10 } } },
  dummy: { block: { oval: { rx: 7, ry: 5, lift: 3 } } },
  anvil: { block: { box: { w: 26, d: 10 } } },
  weaponRack: { block: { box: { w: 38, d: 10 } } },
  well: { block: { oval: { rx: 25, ry: 13, lift: 10 } } },
  signpost: { block: { oval: { rx: 5, ry: 4, lift: 2 } } },
  hay: { block: { box: { w: 30, d: 12 } } },
  crate: { block: { box: { w: 26, d: 12 } } },
  barrel: { block: { oval: { rx: 11, ry: 7, lift: 5 } } },
  pineA: { block: { oval: { rx: 17, ry: 12, lift: 8 } } },
  pineB: { block: { oval: { rx: 20, ry: 13, lift: 8 } } },
  treeRound: { block: { oval: { rx: 20, ry: 13, lift: 8 } } },
  bush: { block: { oval: { rx: 17, ry: 11, lift: 8 } } },
  rockBig: { block: { oval: { rx: 31, ry: 19, lift: 16 } } },
  rockSmall: {},
  flowers: { flat: true },
  grassTuft: { flat: true },
  pond: { block: { oval: { rx: 80, ry: 38, lift: 0 } }, flat: true },
  tent: { block: { oval: { rx: 36, ry: 18, lift: 14 } } },
  campfire: { block: { oval: { rx: 13, ry: 8, lift: 6 } } },
  fence: { block: { box: { w: 54, d: 12 } } },
  standingStone: { block: { oval: { rx: 13, ry: 8, lift: 5 } } },
};

export interface HubPiece {
  kind: HubPieceKind;
  x: number;
  y: number;
  flip?: boolean;
}

/** Buildings and props placed by hand. Trees in the forest and round the walls are scattered by src/sim/hub.ts. */
export const HUB_LAYOUT: readonly HubPiece[] = [
  // ---- gates
  { kind: 'gate', x: GATE_X, y: TOWN.top },
  { kind: 'gate', x: GATE_X, y: TOWN.bottom },

  // ---- north row (homes and the inn)
  { kind: 'house', x: 720, y: 640 },
  { kind: 'inn', x: 1080, y: 650 },
  { kind: 'houseBlue', x: 1930, y: 640 },
  { kind: 'house', x: 2290, y: 640 },
  { kind: 'planter', x: 1080, y: 672 },
  { kind: 'bench', x: 1185, y: 676 },
  { kind: 'barrel', x: 2370, y: 662 },
  { kind: 'crate', x: 2398, y: 668 },

  // ---- potion shop (west of the plaza) and a home next to it
  { kind: 'potionShop', x: 900, y: 1000 },
  { kind: 'houseBlue', x: 640, y: 1000 },
  { kind: 'planter', x: 830, y: 1020 },
  { kind: 'barrel', x: 990, y: 1016 },

  // ---- quest board and the plaza
  { kind: 'fountain', x: 1500, y: 1110 },
  { kind: 'questBoard', x: 1660, y: 962 },
  { kind: 'bench', x: 1330, y: 948 },
  { kind: 'bench', x: 1330, y: 1222 },
  { kind: 'bench', x: 1672, y: 1222 },
  { kind: 'lamp', x: 1352, y: 1004 },
  { kind: 'lamp', x: 1648, y: 1004 },
  { kind: 'lamp', x: 1352, y: 1178 },
  { kind: 'lamp', x: 1648, y: 1178 },

  // ---- class guild hall (east of the plaza) and its training yard
  { kind: 'guildHall', x: 2130, y: 1004 },
  { kind: 'dummy', x: 2336, y: 1040 },
  { kind: 'dummy', x: 2392, y: 1056 },
  { kind: 'weaponRack', x: 2446, y: 1020 },

  // ---- smithy (south-west)
  { kind: 'smithy', x: 850, y: 1480 },
  { kind: 'anvil', x: 984, y: 1512 },
  { kind: 'weaponRack', x: 716, y: 1500 },
  { kind: 'barrel', x: 1010, y: 1494 },
  { kind: 'crate', x: 690, y: 1520 },

  // ---- wardrobe tent (south of the plaza, west of the avenue)
  { kind: 'wardrobeTent', x: 1210, y: 1470 },
  { kind: 'planter', x: 1300, y: 1494 },

  // ---- market square (south-east)
  { kind: 'stallRed', x: 1900, y: 1440 },
  { kind: 'stallBlue', x: 2080, y: 1440 },
  { kind: 'stallGreen', x: 2260, y: 1440 },
  { kind: 'marketBoard', x: 2420, y: 1430 },
  { kind: 'crate', x: 1820, y: 1452 },
  { kind: 'barrel', x: 1835, y: 1474 },
  { kind: 'crate', x: 2340, y: 1456 },
  { kind: 'hay', x: 2470, y: 1480 },

  // ---- south row (homes, well, a little garden)
  { kind: 'house', x: 720, y: 1840 },
  { kind: 'houseBlue', x: 1010, y: 1850 },
  { kind: 'house', x: 2010, y: 1850 },
  { kind: 'houseBlue', x: 2280, y: 1840 },
  { kind: 'well', x: 1220, y: 1760 },
  { kind: 'fence', x: 1770, y: 1716 },
  { kind: 'fence', x: 1824, y: 1716 },
  { kind: 'hay', x: 1884, y: 1730 },

  // ---- lamps along the avenue
  { kind: 'lamp', x: 1452, y: 420 },
  { kind: 'lamp', x: 1548, y: 420 },
  { kind: 'lamp', x: 1452, y: 700 },
  { kind: 'lamp', x: 1548, y: 700 },
  { kind: 'lamp', x: 1452, y: 1640 },
  { kind: 'lamp', x: 1548, y: 1640 },
  { kind: 'lamp', x: 1452, y: 1850 },
  { kind: 'lamp', x: 1548, y: 1850 },

  // ---- trees and bushes inside the town
  { kind: 'treeRound', x: 520, y: 470 },
  { kind: 'treeRound', x: 2490, y: 480 },
  { kind: 'treeRound', x: 1300, y: 520 },
  { kind: 'treeRound', x: 1720, y: 540, flip: true },
  { kind: 'treeRound', x: 520, y: 1250 },
  { kind: 'treeRound', x: 2500, y: 1250, flip: true },
  { kind: 'treeRound', x: 560, y: 1700 },
  { kind: 'treeRound', x: 2460, y: 1700, flip: true },
  { kind: 'treeRound', x: 1660, y: 1760 },
  { kind: 'treeRound', x: 780, y: 830 },
  { kind: 'treeRound', x: 2240, y: 830, flip: true },
  { kind: 'treeRound', x: 1240, y: 850 },
  { kind: 'treeRound', x: 1060, y: 1270 },
  { kind: 'treeRound', x: 1950, y: 1230, flip: true },
  { kind: 'bush', x: 470, y: 1110 },
  { kind: 'bush', x: 2540, y: 880 },
  { kind: 'bush', x: 1380, y: 1330 },
  { kind: 'bush', x: 1620, y: 1330 },
  { kind: 'bush', x: 1120, y: 1866 },
  { kind: 'bush', x: 2140, y: 1866 },
  { kind: 'bush', x: 880, y: 1250 },
  { kind: 'bush', x: 2120, y: 1240 },

  // ---- the forest camp where a new character wakes up
  { kind: 'tent', x: 960, y: 3060 },
  { kind: 'campfire', x: 1080, y: 3110 },
  { kind: 'crate', x: 880, y: 3104 },
  { kind: 'barrel', x: 904, y: 3130 },
  { kind: 'signpost', x: 1210, y: 2990 },
  // a pond and some old stones deeper in the forest
  { kind: 'pond', x: 2150, y: 2760 },
  { kind: 'rockBig', x: 2280, y: 2720 },
  { kind: 'rockSmall', x: 2040, y: 2690 },
  { kind: 'standingStone', x: 640, y: 2420 },
  { kind: 'standingStone', x: 700, y: 2380 },
  { kind: 'standingStone', x: 760, y: 2430 },
];

/** Ground surfaces drawn over the grass (src/render/hubGround.ts). Widths and radii in px. */
export type GroundShape =
  | { mat: GroundMat; line: readonly (readonly [number, number])[]; width: number }
  | { mat: GroundMat; circle: readonly [number, number]; r: number }
  | { mat: GroundMat; rect: readonly [x: number, y: number, w: number, h: number] };
export type GroundMat = 'dirt' | 'cobble';

/** The forest road, from the camp to the south gate. */
export const FOREST_ROAD: readonly (readonly [number, number])[] = [
  [1080, 3170],
  [1170, 2960],
  [1340, 2790],
  [1630, 2640],
  [1700, 2440],
  [1570, 2230],
  [1510, 2060],
  [GATE_X, 1930],
];

export const HUB_GROUND: readonly GroundShape[] = [
  // forest: the road, the camp clearing and the ground round the pond
  { mat: 'dirt', line: FOREST_ROAD, width: 58 },
  { mat: 'dirt', circle: [1010, 3110], r: 120 },
  // town: dirt yards first, so the cobbles lie on top
  { mat: 'dirt', rect: [640, 1440, 400, 110] },
  { mat: 'dirt', rect: [2260, 1010, 230, 80] },
  { mat: 'dirt', rect: [1780, 1300, 720, 230] },
  { mat: 'cobble', line: [[GATE_X, 1960], [GATE_X, 240]], width: 76 },
  { mat: 'cobble', line: [[520, 1080], [2480, 1080]], width: 68 },
  { mat: 'cobble', line: [[560, 1570], [2440, 1570]], width: 60 },
  { mat: 'cobble', line: [[600, 700], [2400, 700]], width: 52 },
  { mat: 'cobble', circle: [1500, 1080], r: 212 },
  // walkways from the doors to the streets
  { mat: 'cobble', rect: [880, 996, 40, 60] },
  { mat: 'cobble', rect: [2108, 1000, 44, 60] },
  { mat: 'cobble', rect: [830, 1476, 40, 70] },
  { mat: 'cobble', rect: [700, 636, 40, 50] },
  { mat: 'cobble', rect: [1060, 646, 40, 40] },
  { mat: 'cobble', rect: [1910, 636, 40, 50] },
  { mat: 'cobble', rect: [2270, 636, 40, 50] },
  { mat: 'cobble', rect: [620, 996, 40, 60] },
  { mat: 'cobble', rect: [700, 1590, 40, 250] },
  { mat: 'cobble', rect: [990, 1590, 40, 260] },
  { mat: 'cobble', rect: [1990, 1590, 40, 260] },
  { mat: 'cobble', rect: [2260, 1590, 40, 250] },
];

/** Places the hero can talk to or use. Each one is an NPC, a board or the gate. */
export type HubSpotId = 'guard' | 'potion' | 'smith' | 'merchant' | 'market' | 'quest' | 'trainer' | 'wardrobe' | 'elder' | 'inn' | 'guild';

/** NPC bodies: the hero sheets re-coloured, until NPC art exists (art/prompts/10-hub-village.md). */
export interface NpcLook {
  body: 'warrior' | 'mage' | 'novice';
  appearance?: Partial<Appearance>;
}

export interface HubSpot {
  id: HubSpotId;
  x: number;
  y: number;
  /** How close the hero must be to talk. */
  reach: number;
  /** An NPC stands at x, y; boards and the gate have none. */
  npc?: NpcLook;
  /** The NPC faces left (sprites face right). */
  faceLeft?: boolean;
}

export const HUB_SPOTS: readonly HubSpot[] = [
  { id: 'guard', x: 1418, y: 352, reach: 64, npc: { body: 'warrior', appearance: { hairColor: 'black', skin: 'brown' } } },
  { id: 'potion', x: 966, y: 1034, reach: 70, npc: { body: 'mage', appearance: { hairColor: 'green', hairStyle: 'long' } }, faceLeft: true },
  { id: 'quest', x: 1660, y: 975, reach: 66 },
  { id: 'trainer', x: 2240, y: 1046, reach: 70, npc: { body: 'warrior', appearance: { hairColor: 'silver', skin: 'tan' } } },
  { id: 'smith', x: 940, y: 1516, reach: 70, npc: { body: 'warrior', appearance: { hairColor: 'red', skin: 'tan' } } },
  { id: 'wardrobe', x: 1286, y: 1512, reach: 66, npc: { body: 'mage', appearance: { hairColor: 'pink', hairStyle: 'ponytail' } }, faceLeft: true },
  // The painted stall has a solid back, so the merchant stands in front of the counter.
  { id: 'merchant', x: 2080, y: 1468, reach: 74, npc: { body: 'novice' } },
  { id: 'market', x: 2420, y: 1444, reach: 64 },
  { id: 'elder', x: 1372, y: 1250, reach: 66, npc: { body: 'mage', appearance: { hairColor: 'silver', skin: 'light' } } },
  { id: 'inn', x: 1150, y: 690, reach: 60, npc: { body: 'novice' }, faceLeft: true },
];

/** Walking into this box (the north gate's passage) opens the world map. */
export const GATE_TRIGGER = { x1: GATE_X - GATE_PASSAGE + 6, x2: GATE_X + GATE_PASSAGE - 6, y1: TOWN.top - 70, y2: TOWN.top + 8 } as const;

/** Where the hero appears: in the forest camp (first visit), by the fountain, or inside the north gate (back from a run). */
export type HubArrival = 'forest' | 'square' | 'gate';
export const HUB_SPAWN: Record<HubArrival, { x: number; y: number; faceLeft: boolean }> = {
  forest: { x: 1160, y: 3150, faceLeft: false },
  square: { x: 1500, y: 1260, faceLeft: false },
  gate: { x: GATE_X, y: TOWN.top + 80, faceLeft: false },
};

/** Townsfolk who stroll back and forth between two points (no collision, they keep to the streets). */
export const HUB_WALKERS: readonly { from: readonly [number, number]; to: readonly [number, number]; look: NpcLook }[] = [
  { from: [620, 1096], to: [1240, 1096], look: { body: 'novice' } },
  { from: [1860, 1580], to: [2400, 1580], look: { body: 'mage', appearance: { hairColor: 'blue', hairStyle: 'ponytail' } } },
  { from: [1516, 760], to: [1516, 1660], look: { body: 'warrior', appearance: { hairColor: 'blonde', skin: 'light' } } },
];

/** The world map (docs/03-stages-monsters.md "แมป"). Only map 1 exists so far; the rest show as locked. */
export interface WorldMapEntry {
  id: string;
  /** Character level that unlocks it. */
  level: number;
  ready: boolean;
}

export const WORLD_MAPS: readonly WorldMapEntry[] = [
  { id: 'slimeField', level: 1, ready: true },
  { id: 'mushroomForest', level: 10, ready: true },
  { id: 'graveyard', level: 20, ready: false },
  { id: 'rockValley', level: 35, ready: false },
  { id: 'brigandFort', level: 50, ready: false },
];
