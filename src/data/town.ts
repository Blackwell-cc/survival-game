import type { HubArrival, HubSpotId } from './hub';

/**
 * The town (docs/03-stages-monsters.md "หมู่บ้านกลาง", town reference v4, owner 2026-12-06): one painted city plate
 * (art/source/town-reference-v4/city-clean.generated.png, 1536×1024) laid out exactly like the owner's reference picture.
 * Everything here is in REFERENCE pixels of that picture (docs/art-previews/town-reference-v4.json "units"); the world is
 * the picture at ×2 (TOWN_SCALE), so heroes and NPCs, drawn at half size from their 192 px cells, stand 75 world units
 * tall = 37.5 reference px, like the people in the reference. The town camera shows the whole picture at zoom 0.5 on a
 * 1536×1024 screen.
 *
 * Ground positions are feet: where a person stands or where an object meets the ground. The walk area was traced by
 * hand over the plate (the v4 JSON's navigation is only a draft); checked with tools/town-v4.mjs --overlay.
 */

export const TOWN_REF_W = 1536;
export const TOWN_REF_H = 1024;
/** World units per reference pixel. */
export const TOWN_SCALE = 2;
export const TOWN_W = TOWN_REF_W * TOWN_SCALE;
export const TOWN_H = TOWN_REF_H * TOWN_SCALE;

export type Pt = readonly [number, number];
export type Shape =
  | { poly: readonly Pt[] }
  | { ellipse: readonly [cx: number, cy: number, rx: number, ry: number] }
  | { rect: readonly [x1: number, y1: number, x2: number, y2: number] };

/** Ground the hero may stand on: paved plaza, paths, the guild stairs, the markets, the gate passage and the bridge. */
export const TOWN_WALK: readonly Shape[] = [
  // Central plaza round the fountain.
  { ellipse: [773, 462, 270, 120] },
  // North approach and the guild hall stairs up to the doors.
  { poly: [[742, 204], [818, 204], [846, 284], [862, 300], [862, 356], [688, 356], [688, 300], [702, 284]] },
  // Upper path west: training school steps to the plaza.
  { poly: [[402, 262], [470, 258], [530, 262], [602, 277], [702, 280], [702, 306], [600, 306], [532, 300], [530, 352], [500, 360], [474, 308], [402, 298]] },
  // The paved bend from the training school's forecourt down past the tree garden into the plaza.
  { poly: [[486, 330], [528, 330], [534, 352], [560, 374], [604, 380], [606, 400], [560, 416], [528, 424], [510, 400], [500, 372]] },
  // Upper path east and the lane up to the blacksmith's yard.
  { poly: [[846, 284], [968, 282], [985, 236], [1032, 226], [1040, 300], [1030, 306], [862, 306]] },
  // The blacksmith's yard in front of the forge and the shed.
  { poly: [[1018, 250], [1068, 286], [1190, 304], [1300, 316], [1318, 340], [1410, 344], [1412, 356], [1290, 360], [1180, 352], [1060, 344], [1030, 320]] },
  // Steps from the smithy yard down to the plaza's east side.
  { poly: [[1030, 320], [1062, 344], [1048, 400], [1030, 400]] },
  // In front of the quest board, east of the plaza.
  { poly: [[1030, 470], [1120, 484], [1300, 482], [1322, 506], [1196, 514], [1060, 520], [1030, 510]] },
  // Steps and the lane down to the crystal plaza.
  { poly: [[1150, 506], [1196, 510], [1200, 556], [1150, 560]] },
  { poly: [[1000, 520], [1062, 508], [1150, 548], [1120, 650], [1066, 640], [1040, 600], [1004, 580]] },
  // The crystal plaza, south-east.
  { ellipse: [1300, 624, 202, 82] },
  // In front of the potion shop, west of the plaza.
  { poly: [[252, 490], [430, 488], [508, 470], [522, 520], [470, 538], [372, 540], [300, 536], [252, 522]] },
  // The lane from the potion shop down to the social corner, and the social corner itself.
  { poly: [[372, 520], [470, 520], [482, 600], [470, 650], [420, 700], [360, 700], [350, 560]] },
  { ellipse: [240, 640, 178, 72] },
  // The markets either side of the south road.
  // (Each overlaps the south road a little so there is no seam between them.)
  { poly: [[498, 640], [612, 600], [712, 590], [712, 734], [500, 734]] },
  { poly: [[832, 590], [960, 596], [1096, 630], [1096, 728], [832, 728]] },
  // The south road, the gate passage and the bridge out of town.
  { poly: [[700, 560], [846, 560], [836, 736], [810, 790], [810, 858], [824, 858], [824, 1024], [716, 1024], [716, 858], [724, 858], [724, 790], [702, 736]] },
];

/** What stands on that ground: the hero walks round these. */
export const TOWN_BLOCK: readonly Shape[] = [
  // The fountain with its flower beds, benches and steps.
  { ellipse: [775, 462, 142, 70] },
  // Garden beds with trees and benches north of the plaza ring.
  // (The west bed leaves the paved strip behind it, y 277-300, as the way from the training school to the guild stairs.)
  { poly: [[532, 304], [600, 300], [688, 304], [688, 352], [600, 370], [560, 366], [530, 342]] },
  { poly: [[862, 300], [960, 294], [1026, 290], [1030, 350], [870, 354]] },
  // Planters with banners either side of the guild stairs.
  { rect: [600, 228, 700, 276] },
  { rect: [846, 244, 898, 286] },
  // Lamp posts and banner poles standing on the paving (their feet).
  { ellipse: [520, 478, 7, 4] },
  { ellipse: [597, 520, 8, 5] },
  { ellipse: [930, 520, 8, 5] },
  { ellipse: [1007, 478, 7, 4] },
  { ellipse: [520, 660, 7, 4] },
  { ellipse: [655, 652, 8, 5] },
  { ellipse: [680, 676, 7, 4] },
  { ellipse: [845, 676, 7, 4] },
  { ellipse: [870, 646, 8, 5] },
  { ellipse: [1035, 630, 7, 4] },
  { ellipse: [1075, 700, 7, 4] },
  { ellipse: [1197, 576, 7, 4] },
  { ellipse: [1287, 470, 8, 5] },
  { ellipse: [365, 610, 7, 4] },
  { ellipse: [285, 578, 8, 5] },
  { ellipse: [85, 664, 7, 4] },
  { ellipse: [62, 668, 8, 5] },
  // Market stalls (their counters).
  { rect: [524, 668, 613, 704] },
  { rect: [608, 688, 673, 710] },
  { rect: [857, 688, 953, 718] },
  { rect: [917, 648, 1009, 674] },
  { rect: [1003, 652, 1067, 686] },
  // Blacksmith: anvil and work bench, the shed, crates by the lane.
  { rect: [1206, 288, 1264, 312] },
  { rect: [1254, 316, 1302, 344] },
  { rect: [1318, 300, 1410, 338] },
  { rect: [1032, 236, 1076, 284] },
  // Quest board stall and crates.
  { rect: [1036, 448, 1106, 484] },
  { rect: [1220, 450, 1262, 484] },
  // Crystal plaza: the crystal's ring, the bench, the fence.
  { ellipse: [1338, 600, 52, 27] },
  { rect: [1218, 534, 1270, 558] },
  { rect: [1212, 684, 1332, 716] },
  // Social corner: the tent stage, sunshade tables and round tables.
  { ellipse: [170, 594, 92, 32] },
  { ellipse: [137, 652, 40, 15] },
  { ellipse: [318, 592, 30, 12] },
  { ellipse: [222, 660, 30, 13] },
  { ellipse: [326, 638, 26, 11] },
  // Gate towers either side of the passage, and the bridge rails.
  { rect: [690, 840, 722, 868] },
  { rect: [812, 840, 846, 868] },
];

/**
 * Pieces of the plate the hero can walk behind: drawn again over the hero while the hero's feet are above (north of)
 * `foot`. `key` drops the plate's paving inside the outline, for objects with ground showing through (statue, poles,
 * trees), so the hero's feet are not painted over by the street behind them.
 */
export interface Occluder {
  id: string;
  poly: readonly Pt[];
  foot: number;
  key?: boolean;
}

export const TOWN_OCCLUDERS: readonly Occluder[] = [
  { id: 'fountain', poly: [[700, 292], [818, 292], [850, 380], [912, 410], [918, 500], [868, 540], [684, 540], [632, 500], [638, 410], [700, 380]], foot: 467, key: true },
  { id: 'gardenNW', poly: [[525, 270], [612, 240], [690, 296], [690, 356], [540, 358], [522, 330]], foot: 354, key: true },
  { id: 'gardenNE', poly: [[860, 290], [945, 248], [970, 248], [1030, 280], [1032, 354], [868, 356]], foot: 354, key: true },
  { id: 'stairsW', poly: [[598, 180], [700, 180], [700, 288], [598, 288]], foot: 286, key: true },
  { id: 'stairsE', poly: [[846, 196], [900, 196], [900, 290], [846, 290]], foot: 288, key: true },
  { id: 'lampW', poly: [[508, 390], [532, 390], [532, 482], [508, 482]], foot: 478, key: true },
  { id: 'bannerW', poly: [[574, 402], [622, 402], [622, 524], [574, 524]], foot: 520, key: true },
  { id: 'bannerE', poly: [[906, 402], [954, 402], [954, 524], [906, 524]], foot: 520, key: true },
  { id: 'lampE', poly: [[994, 390], [1020, 390], [1020, 482], [994, 482]], foot: 478, key: true },
  { id: 'marketW', poly: [[486, 590], [700, 590], [700, 720], [486, 720]], foot: 704, key: true },
  { id: 'marketE', poly: [[836, 590], [1090, 590], [1090, 720], [836, 720]], foot: 704, key: true },
  { id: 'crystal', poly: [[1280, 500], [1396, 500], [1396, 630], [1280, 630]], foot: 604, key: true },
  { id: 'crystalBench', poly: [[1186, 510], [1272, 510], [1272, 560], [1186, 560]], foot: 556, key: true },
  { id: 'questBoard', poly: [[1030, 380], [1300, 380], [1300, 486], [1030, 486]], foot: 484 },
  { id: 'potionShop', poly: [[240, 300], [520, 300], [520, 490], [240, 490]], foot: 490 },
  { id: 'socialTent', poly: [[60, 450], [420, 450], [420, 680], [60, 680]], foot: 640, key: true },
  { id: 'smithy', poly: [[1060, 150], [1420, 150], [1420, 346], [1060, 346]], foot: 314, key: true },
  // The south gate: the hero walks under the arch; its roof and towers cover the passage.
  { id: 'gate', poly: [[686, 708], [854, 708], [854, 870], [812, 870], [812, 786], [722, 786], [722, 870], [686, 870]], foot: 860 },
  { id: 'gateArch', poly: [[722, 760], [812, 760], [812, 800], [722, 800]], foot: 858, key: true },
];

/**
 * The town's people. Shopkeepers stand where the reference shows them (v4 JSON "actors"); `sheet` is their 192 px idle
 * sheet. Boards (quest, market) have no sheet. `talk` is how close (reference px) the hero must be to talk.
 */
export interface TownSpot {
  id: HubSpotId;
  at: Pt;
  talk: number;
  sheet?: NpcSheetId;
  faceLeft?: boolean;
}

export type NpcSheetId = 'guard' | 'trainer' | 'blacksmith' | 'apothecary' | 'elder' | 'innkeeper' | 'stylist' | 'merchant';

/** File (without .png) and the head square for the talk window, in the sheet's own pixels (town-reference-v4-npc.json portraitCropNative). */
export const NPC_SHEETS: Record<NpcSheetId, { file: string; head: readonly [x1: number, y1: number, x2: number, y2: number] }> = {
  guard: { file: 'npc_guard_idle_2f', head: [54, 19, 135, 83] },
  trainer: { file: 'npc_trainer_idle_2f', head: [51, 19, 139, 85] },
  blacksmith: { file: 'npc_blacksmith_idle_2f', head: [57, 19, 132, 80] },
  apothecary: { file: 'npc_apothecary_idle_2f', head: [47, 19, 140, 94] },
  elder: { file: 'npc_elder_idle_2f', head: [60, 19, 138, 94] },
  innkeeper: { file: 'npc_innkeeper_idle_2f', head: [50, 19, 137, 90] },
  stylist: { file: 'npc_stylist_idle_2f', head: [42, 19, 143, 99] },
  merchant: { file: 'npc_merchant_idle_2f', head: [48, 19, 144, 88] },
};

export const TOWN_SPOTS: readonly TownSpot[] = [
  // The south road's gate guard opens the world map (the reference has a guard there); the bridge does too.
  { id: 'guard', at: [750, 668], talk: 34, sheet: 'guard' },
  { id: 'guild', at: [745, 272], talk: 30, sheet: 'guard', faceLeft: true },
  { id: 'trainer', at: [482, 305], talk: 32, sheet: 'trainer', faceLeft: true },
  { id: 'smith', at: [1079, 311], talk: 32, sheet: 'blacksmith' },
  { id: 'potion', at: [383, 529], talk: 32, sheet: 'apothecary' },
  { id: 'quest', at: [1174, 517], talk: 34, sheet: 'elder', faceLeft: true },
  { id: 'elder', at: [664, 391], talk: 30, sheet: 'elder' },
  // The reference has the innkeeper up on the stage (176, 589); they stand at its front step so the hero can reach them.
  { id: 'inn', at: [196, 630], talk: 36, sheet: 'innkeeper' },
  { id: 'wardrobe', at: [281, 640], talk: 32, sheet: 'stylist', faceLeft: true },
  { id: 'merchant', at: [626, 717], talk: 32, sheet: 'merchant' },
  { id: 'market', at: [968, 722], talk: 32 },
];

/** Townsfolk standing about, as in the reference (v4 JSON actors townfolk-0..27): no talk, they just fill the town. */
export const TOWN_FOLK: readonly { sheet: NpcSheetId; at: Pt }[] = [
  { sheet: 'guard', at: [143, 309] },
  { sheet: 'merchant', at: [212, 300] },
  { sheet: 'stylist', at: [549, 222] },
  { sheet: 'trainer', at: [808, 235] },
  { sheet: 'innkeeper', at: [1055, 312] },
  { sheet: 'guard', at: [525, 403] },
  { sheet: 'merchant', at: [515, 348] },
  { sheet: 'stylist', at: [889, 407] },
  { sheet: 'trainer', at: [552, 540] },
  { sheet: 'innkeeper', at: [619, 577] },
  { sheet: 'guard', at: [977, 525] },
  { sheet: 'merchant', at: [433, 609] },
  { sheet: 'stylist', at: [431, 537] },
  { sheet: 'trainer', at: [207, 666] },
  { sheet: 'innkeeper', at: [306, 672] },
  { sheet: 'merchant', at: [799, 715] },
  { sheet: 'stylist', at: [979, 715] },
  { sheet: 'trainer', at: [1155, 600] },
  { sheet: 'innkeeper', at: [1200, 558] },
  { sheet: 'guard', at: [1260, 586] },
  { sheet: 'merchant', at: [1236, 640] },
  { sheet: 'stylist', at: [1261, 681] },
  { sheet: 'trainer', at: [1294, 689] },
  { sheet: 'innkeeper', at: [1370, 690] },
  { sheet: 'guard', at: [1410, 653] },
  { sheet: 'merchant', at: [1456, 656] },
  { sheet: 'stylist', at: [1175, 703] },
];

/**
 * The five place signs of the reference (runtime-ui/label-*-chrome.png): the frame and icon are the reference's own
 * pixels, the name in the blank is ours (t()). `rect` is where the sign sits on the reference; `text` is the blank.
 */
export const TOWN_SIGNS: readonly { id: string; key: string; rect: readonly [number, number, number, number]; text: readonly [number, number, number, number] }[] = [
  { id: 'guild', key: 'hub.place.guildHall', rect: [694, 80, 861, 128], text: [43, 8, 158, 38] },
  { id: 'training', key: 'hub.place.training', rect: [332, 162, 529, 212], text: [47, 8, 188, 40] },
  { id: 'blacksmith', key: 'hub.place.smithy', rect: [1114, 184, 1284, 230], text: [49, 8, 161, 37] },
  { id: 'potion', key: 'hub.place.potion', rect: [328, 351, 484, 401], text: [44, 9, 148, 40] },
  { id: 'quest', key: 'hub.place.quest', rect: [1071, 359, 1265, 413], text: [47, 10, 161, 41] },
];

/** Walking off the bottom of the bridge leaves town: the world map opens (the old north-gate passage). */
export const TOWN_EXIT = { x1: 712, x2: 828, y1: 1004, y2: 1030 } as const;

/** Where the hero appears (reference px): on the bridge coming in, by the fountain, or just inside the gate after a run. */
export const TOWN_SPAWN: Record<HubArrival, { at: Pt; faceLeft: boolean }> = {
  forest: { at: [770, 975], faceLeft: false },
  square: { at: [778, 560], faceLeft: false },
  gate: { at: [770, 930], faceLeft: false },
};

/** Where the first visit's arrow leads: up the bridge, through the gate, to the fountain. */
export const TOWN_GUIDE: readonly Pt[] = [
  [770, 880],
  [770, 760],
  [770, 640],
  [778, 560],
];

/** The reference's fountain, for its sparkle. */
export const TOWN_FOUNTAIN = { pool: [775, 440, 62, 18] as const, jets: [[742, 418], [775, 404], [808, 418]] as const };
