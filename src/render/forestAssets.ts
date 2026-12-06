import type { DecorKind } from '../data/maps';

/**
 * Art for map 2, the Mushroom Forest. Every picture here has a code-drawn stand-in (src/render/forestArt.ts) so the
 * map is playable before the painted art exists. To swap in the real art, just add the PNG named below to
 * public/assets/ (made by `npm run art`) and restart the dev server: BootScene loads every file that exists, and the
 * stand-in is only drawn for keys that are still missing. The texture key is the file name without ".png".
 *
 * Painted art is in (Codex N3 monsters and N4 props, 2026-12-05): the sizes and feet rows below are read from those
 * PNGs (docs/art-previews/n3-*.md, n4-*.md on auto/v0.2.0). The code-drawn stand-ins in forestArt.ts stay only as a
 * fallback if a file is ever missing, so a stand-in may stand a few pixels off. If a repainted file stands on a
 * different row, change `feet` here (props) or `originY` in MONSTER_LOOK, src/render/looks.ts (monsters): the origin is (row + 1) / image size.
 */

/** A sprite sheet: one row of `frames` square cells, `cell` px each, facing right. */
export interface ForestSheet {
  key: string;
  cell: number;
  frames: number;
}

export const FOREST_SHEETS: readonly ForestSheet[] = [
  { key: 'mon_mushroom_move_2f', cell: 48, frames: 2 },
  { key: 'mon_bat_move_2f', cell: 48, frames: 2 },
  { key: 'mon_wolf_move_2f', cell: 64, frames: 2 },
  { key: 'boss_mushroom_queen_move_2f', cell: 160, frames: 2 },
  { key: 'boss_mushroom_queen_cast_2f', cell: 160, frames: 2 },
];

/** One single-image prop: its texture key, canvas size, and where it stands on the canvas. */
export interface ForestProp {
  key: string;
  w: number;
  h: number;
  /**
   * The picture row that sits on the foot point: the lowest painted row for standing pieces, or the middle of the
   * ground shape for flat landmarks (the fairy ring and the pond are centred on their landmark).
   */
  feet: number;
}

/** Map 2's first props (Codex N4); the stage kit's later forest pieces (N43) are in src/render/stageKitArt.ts. */
export type ForestPropKind = Extract<
  DecorKind,
  | 'mfTreeDark' | 'mfTreeDarkB' | 'mfMushroomRed' | 'mfMushroomBlue' | 'mfMushroomCluster' | 'mfLog' | 'mfStump' | 'mfRockMossy'
  | 'mfFern' | 'mfGlowFlowers' | 'mfHollowTree' | 'mfFairyRing' | 'mfGlowPond' | 'mfRuinedHut' | 'mfLanternShroom'
>;

export const FOREST_PROPS: Record<ForestPropKind, ForestProp> = {
  mfTreeDark: { key: 'prop_mf_tree_dark', w: 128, h: 128, feet: 127 },
  mfTreeDarkB: { key: 'prop_mf_tree_dark_b', w: 128, h: 128, feet: 127 },
  mfMushroomRed: { key: 'prop_mf_mushroom_giant_red', w: 96, h: 96, feet: 95 },
  mfMushroomBlue: { key: 'prop_mf_mushroom_giant_blue', w: 96, h: 96, feet: 95 },
  mfMushroomCluster: { key: 'prop_mf_mushroom_cluster', w: 48, h: 48, feet: 47 },
  mfLog: { key: 'prop_mf_log', w: 96, h: 48, feet: 47 },
  mfStump: { key: 'prop_mf_stump', w: 48, h: 48, feet: 47 },
  mfRockMossy: { key: 'prop_mf_rock_mossy', w: 64, h: 64, feet: 63 },
  mfFern: { key: 'prop_mf_fern', w: 48, h: 48, feet: 47 },
  mfGlowFlowers: { key: 'prop_mf_glow_flowers', w: 48, h: 48, feet: 47 },
  mfHollowTree: { key: 'prop_mf_hollow_tree', w: 192, h: 192, feet: 191 },
  mfFairyRing: { key: 'prop_mf_fairy_ring', w: 192, h: 192, feet: 143 },
  mfGlowPond: { key: 'prop_mf_glow_pond', w: 192, h: 192, feet: 141 },
  mfRuinedHut: { key: 'prop_mf_ruined_hut', w: 128, h: 128, feet: 127 },
  mfLanternShroom: { key: 'prop_mf_lantern_shroom', w: 32, h: 64, feet: 63 },
};

/** Scenery look for DECOR_LOOK (src/render/assets.ts): texture key and the origin Y that stands the piece on its foot point. */
export const FOREST_DECOR_LOOK = Object.fromEntries(
  Object.entries(FOREST_PROPS).map(([kind, p]) => [kind, { key: p.key, originY: (p.feet + 1) / p.h }]),
) as Record<keyof typeof FOREST_PROPS, { key: string; originY: number }>;

// How each map 2 monster is drawn (frames, fps, feet row, bat hover, Queen cast sheet) lives in MONSTER_LOOK, src/render/looks.ts.
