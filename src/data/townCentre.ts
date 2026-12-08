import type { Pt } from './town';

/**
 * The town centre rebuilt from real pieces (TOWN-V5 Part A, art/prompts/63-town-v5-run-scale.md; task C22): Codex's
 * guild hall, stairs, fountain, plaza ring and small props (docs/art-previews/town-v5-pilot-assets.json) and the round 2
 * ground (cobble and grass tiles, leafy grass edges, tufts: art/source/town-v5/round2/). Every piece is drawn at 2 native
 * px per world unit (draw scale 0.5), as sharp as the heroes at the stage camera. The rest of the town is still the v4
 * plate until Part B; the centre's ground fades into it over FEATHER world units at the edge of CENTRE_AREA.
 *
 * Everything here is in WORLD units (reference px × TOWN_SCALE), unlike src/data/town.ts. Feet are where a piece meets
 * the ground; standing pieces are drawn over whoever stands north of their feet. Shapes are smoothed (Chaikin) before use.
 */

export type CentrePieceId =
  | 'fountain'
  | 'guild_hall'
  | 'guild_stairs'
  | 'banner_pole'
  | 'lamp_post'
  | 'bench'
  | 'flower_bed_curved'
  | 'round_tree'
  | 'planter'
  | 'plaza_ring'
  | 'plaza_star';

/** A footprint relative to the piece's feet, in world units. */
export type Footprint = { ellipse: readonly [dx: number, dy: number, rx: number, ry: number] } | { poly: readonly Pt[] } | { rect: readonly [x1: number, y1: number, x2: number, y2: number] };

export interface CentrePieceArt {
  /** public/assets/town5/<file>.png (converted by `npm run art` from art/incoming/). */
  file: string;
  /** Feet in the native image (pilot manifest anchors.origin). */
  origin: Pt;
  /** Painted into the ground under everyone (plaza ring, star, stairs) instead of standing up. */
  flat?: boolean;
  /** Ground the hero can't walk on, relative to the feet. */
  block?: readonly Footprint[];
}

/** From the pilot manifest (anchors converted to world units relative to the feet). */
export const CENTRE_ART: Record<CentrePieceId, CentrePieceArt> = {
  fountain: { file: 'prop_town5_fountain', origin: [297.479, 628], block: [{ ellipse: [0, -53, 139, 42] }] },
  // The hall's body: nobody walks into the building or round behind it.
  guild_hall: { file: 'prop_town5_guild_hall', origin: [698.523, 942.988], block: [{ rect: [-316, -470, 396, -2] }] },
  // The stairs are walkable; their stone side walls are not.
  guild_stairs: {
    file: 'prop_town5_guild_stairs',
    origin: [303.155, 283.609],
    flat: true,
    block: [{ rect: [-144, -118, -124, 0] }, { rect: [142, -118, 160, 0] }],
  },
  banner_pole: { file: 'prop_town5_banner_pole', origin: [65.143, 368], block: [{ ellipse: [0, -6, 11, 6] }] },
  lamp_post: { file: 'prop_town5_lamp_post', origin: [54.851, 351.603], block: [{ ellipse: [0, -6, 12, 6] }] },
  bench: { file: 'prop_town5_bench', origin: [114.284, 127.402], block: [{ ellipse: [5, -6, 40, 8] }] },
  flower_bed_curved: {
    file: 'prop_town5_flower_bed_curved',
    origin: [193.214, 160],
    block: [{ poly: [[-86.5, -23.6], [-71.8, -15.1], [-51.1, -6.8], [-24.1, -1.3], [3.3, 0], [34.2, -3.3], [62.6, -11], [87.3, -23.5], [83.1, -29.8], [59.7, -19.5], [33.1, -12], [3.4, -8.7], [-24.4, -10.1], [-50.9, -16.2], [-71.9, -24.7], [-84.9, -29.4]] }],
  },
  round_tree: { file: 'prop_town5_round_tree', origin: [220.662, 415.666], block: [{ ellipse: [0, -14, 30, 14] }] },
  planter: { file: 'prop_town5_planter', origin: [193.835, 224], block: [{ poly: [[-87.2, -17.3], [-60, -30], [32, -26], [82.3, -25.1], [86.1, -18.2], [57.6, -0.7], [42.1, 0], [-84.7, -8.7]] }] },
  plaza_ring: { file: 'town5_plaza_ring', origin: [1080, 480], flat: true },
  plaza_star: { file: 'town5_plaza_star', origin: [192, 128], flat: true },
};

/** Where each piece stands (feet, world units). Started from the pilot's placements; the stairs now meet the hall. */
export const CENTRE_PIECES: readonly { id: CentrePieceId; at: Pt; flip?: boolean }[] = [
  { id: 'plaza_ring', at: [1546, 924] },
  { id: 'plaza_star', at: [1534, 1146] },
  { id: 'guild_hall', at: [1540, 496] },
  // Body centred under the hall's door (x 1540), top step against the hall's base.
  { id: 'guild_stairs', at: [1532, 616] },
  { id: 'planter', at: [1290, 618] },
  { id: 'planter', at: [1792, 618], flip: true },
  { id: 'banner_pole', at: [1376, 640] },
  { id: 'banner_pole', at: [1704, 640], flip: true },
  { id: 'fountain', at: [1556, 1006] },
  { id: 'flower_bed_curved', at: [1556, 1078] },
  { id: 'bench', at: [1300, 1080] },
  { id: 'bench', at: [1800, 1080], flip: true },
  { id: 'bench', at: [1285, 835] },
  { id: 'bench', at: [1805, 835], flip: true },
  { id: 'lamp_post', at: [1210, 1035] },
  { id: 'lamp_post', at: [1880, 1035], flip: true },
  { id: 'lamp_post', at: [1275, 760] },
  { id: 'lamp_post', at: [1810, 760], flip: true },
  { id: 'banner_pole', at: [1180, 925] },
  { id: 'banner_pole', at: [1910, 925], flip: true },
  { id: 'round_tree', at: [1056, 712] },
  { id: 'round_tree', at: [2026, 700], flip: true },
  { id: 'round_tree', at: [1060, 1110] },
  { id: 'round_tree', at: [2030, 1110], flip: true },
  // Trees round the hall: either side, where the old picture's towers were, and behind it, over its roof.
  { id: 'round_tree', at: [1150, 430] },
  { id: 'round_tree', at: [1960, 440], flip: true },
  { id: 'round_tree', at: [1120, 250] },
  { id: 'round_tree', at: [1990, 260], flip: true },
  { id: 'round_tree', at: [1270, 150], flip: true },
  { id: 'round_tree', at: [1830, 160] },
  { id: 'round_tree', at: [1420, 40] },
  { id: 'round_tree', at: [1680, 46], flip: true },
];

/** The rebuilt centre: inside it the new ground replaces the v4 plate (smoothed, then faded in over FEATHER at its edge). */
export const CENTRE_AREA: readonly Pt[] = [
  [1084, -60],
  [2008, -60],
  [2018, 470],
  [2080, 536],
  [2112, 640],
  [2110, 800],
  [2100, 924],
  [2116, 1040],
  [2094, 1150],
  [1960, 1186],
  [1712, 1190],
  [1700, 1262],
  [1386, 1262],
  [1374, 1190],
  [1120, 1186],
  [990, 1150],
  [966, 1040],
  [986, 924],
  [980, 800],
  [994, 640],
  [1030, 536],
  [1074, 470],
];

/** World units over which the new ground fades into the v4 plate, inside CENTRE_AREA's edge. */
export const FEATHER = 44;

/**
 * Lawns: grass with a leafy edge (fringe strips laid along the smoothed outline, leaves pointing out over the cobble),
 * tufts scattered along it. Nobody walks on them. Everything else inside CENTRE_AREA is cobble.
 */
export const CENTRE_LAWNS: readonly (readonly Pt[])[] = [
  // Round the guild hall, to the top of the town.
  [[1030, -80], [2070, -80], [2070, 440], [2020, 474], [1950, 490], [1150, 490], [1080, 474], [1030, 440]],
  // North-west and north-east gardens between the plaza ring and the upper paths.
  [[950, 612], [1040, 626], [1130, 648], [1200, 680], [1176, 720], [1110, 752], [1030, 790], [950, 812]],
  [[2136, 612], [2046, 626], [1956, 648], [1886, 680], [1910, 720], [1976, 752], [2056, 790], [2136, 812]],
  // South-west and south-east gardens between the ring and the markets.
  [[950, 1056], [1010, 1040], [1080, 1080], [1160, 1130], [1220, 1176], [1150, 1220], [950, 1220]],
  [[2136, 1056], [2076, 1040], [2006, 1080], [1926, 1130], [1866, 1176], [1936, 1220], [2136, 1220]],
];

