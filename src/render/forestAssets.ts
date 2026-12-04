import type { DecorKind } from '../data/maps';
import type { MonsterId } from '../data/monsters';

/**
 * Art for map 2, the Mushroom Forest. Every picture here has a code-drawn stand-in (src/render/forestArt.ts) so the
 * map is playable before the painted art exists. To swap in the real art, just add the PNG named below to
 * public/assets/ (made by `npm run art`) and restart the dev server: BootScene loads every file that exists, and the
 * stand-in is only drawn for keys that are still missing. The texture key is the file name without ".png".
 *
 * Sizes and feet rows are what the stand-ins use (and what the art prompt should ask Codex for). If the painted
 * file stands on a different row, change `originY` here: it is (feet row + 1) / image height.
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
  /** Lowest painted row (standing pieces), or null for pieces that lie flat on the ground (drawn centred). */
  feet: number | null;
}

export const FOREST_PROPS: Record<Extract<DecorKind, `mf${string}`>, ForestProp> = {
  mfTreeDark: { key: 'prop_mf_tree_dark', w: 128, h: 128, feet: 120 },
  mfTreeDarkB: { key: 'prop_mf_tree_dark_b', w: 128, h: 128, feet: 118 },
  mfMushroomRed: { key: 'prop_mf_mushroom_giant_red', w: 96, h: 96, feet: 88 },
  mfMushroomBlue: { key: 'prop_mf_mushroom_giant_blue', w: 96, h: 96, feet: 88 },
  mfMushroomCluster: { key: 'prop_mf_mushroom_cluster', w: 48, h: 48, feet: 42 },
  mfLog: { key: 'prop_mf_log', w: 96, h: 64, feet: 52 },
  mfStump: { key: 'prop_mf_stump', w: 48, h: 48, feet: 40 },
  mfRockMossy: { key: 'prop_mf_rock_mossy', w: 96, h: 96, feet: 82 },
  mfFern: { key: 'prop_mf_fern', w: 48, h: 48, feet: null },
  mfGlowFlowers: { key: 'prop_mf_glow_flowers', w: 48, h: 48, feet: null },
  mfHollowTree: { key: 'prop_mf_hollow_tree', w: 192, h: 192, feet: 176 },
  mfFairyRing: { key: 'prop_mf_fairy_ring', w: 192, h: 128, feet: null },
  mfGlowPond: { key: 'prop_mf_glow_pond', w: 192, h: 192, feet: null },
  mfRuinedHut: { key: 'prop_mf_ruined_hut', w: 160, h: 144, feet: 130 },
  mfLanternShroom: { key: 'prop_mf_lantern_shroom', w: 48, h: 64, feet: 58 },
};

/** Scenery look for DECOR_LOOK (src/render/assets.ts): texture key and the origin Y that stands the piece on its foot point. */
export const FOREST_DECOR_LOOK = Object.fromEntries(
  Object.entries(FOREST_PROPS).map(([kind, p]) => [kind, { key: p.key, originY: p.feet === null ? 0.5 : (p.feet + 1) / p.h }]),
) as Record<keyof typeof FOREST_PROPS, { key: string; originY: number }>;

/** How a monster is drawn: its picture, the frames to flip through, how high it hovers, and (bosses) the casting picture. */
export interface MonsterView {
  key: string;
  frames: number;
  /** Frames per second. */
  fps: number;
  /** Drawn this many px above its foot point (bats fly). */
  hover?: number;
  /** Used instead of `key` while the boss is casting. */
  castKey?: string;
}

export const FOREST_MONSTER_VIEW: Partial<Record<MonsterId, MonsterView>> = {
  mushroom: { key: 'mon_mushroom_move_2f', frames: 2, fps: 3.5 },
  bat: { key: 'mon_bat_move_2f', frames: 2, fps: 9, hover: 16 },
  wolf: { key: 'mon_wolf_move_2f', frames: 2, fps: 6 },
  mushroomQueen: { key: 'boss_mushroom_queen_move_2f', frames: 2, fps: 2.5, castKey: 'boss_mushroom_queen_cast_2f' },
};

/** File names in public/assets that BootScene may load when present (the key is the file name without ".png"). */
export function forestArtKeys(): string[] {
  return [...FOREST_SHEETS.map((s) => s.key), ...Object.values(FOREST_PROPS).map((p) => p.key)];
}
