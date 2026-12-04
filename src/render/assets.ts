import type { ItemId } from '../data/items';
import { PASSIVE_IDS, type PassiveId } from '../data/passives';
import { SKILLS, type SkillId } from '../data/skills';

/**
 * Every sprite the game loads, by texture key. The files are made by `npm run art`
 * (tools/pixelate.mjs) into public/assets/; never edit them by hand.
 * Sprites sit bottom-centered on their canvas, so use origin (0.5, 1) to stand them on the ground.
 */
export const SPRITES = {
  slimeGreen: 'assets/mon_slime_green.png',
  slimePoison: 'assets/mon_slime_poison.png',
  bossSlimeKing: 'assets/boss_slime_king.png',
  chestWood: 'assets/prop_chest_wood_closed.png',
  chestWoodOpen: 'assets/prop_chest_wood_open.png',
  chestGold: 'assets/prop_chest_gold_closed.png',
  chestGoldOpen: 'assets/prop_chest_gold_open.png',
  crate: 'assets/prop_crate.png',
  barrel: 'assets/prop_barrel.png',
} as const;

/**
 * Props sit on a 48 px canvas but not always on its bottom row: the origin Y that puts each one's lowest
 * pixel on the ground (measured from the files).
 */
export const PROP_ORIGIN_Y: Partial<Record<SpriteKey, number>> = {
  chestWood: 46 / 48,
  chestWoodOpen: 46 / 48,
  chestGold: 46 / 48,
  chestGoldOpen: 46 / 48,
  crate: 41 / 48,
  barrel: 39 / 48,
};

export type SpriteKey = keyof typeof SPRITES;

/**
 * Animated sprite sheets: one row of SHEET_FRAME-px square frames, facing right (flip for left).
 * Each sheet is one looping animation, registered under the same key. Copied unchanged by `npm run art`.
 */
export const SHEETS = {
  heroWarriorIdle: { url: 'assets/hero_warrior_default_idle_2f.png', frames: 2, fps: 2 },
  heroWarriorRun: { url: 'assets/hero_warrior_default_run_4f.png', frames: 4, fps: 10 },
  heroMageIdle: { url: 'assets/hero_mage_default_idle_2f.png', frames: 2, fps: 2 },
  heroMageRun: { url: 'assets/hero_mage_default_run_4f.png', frames: 4, fps: 10 },
} as const;

export type SheetKey = keyof typeof SHEETS;

/**
 * Painted skill icons (frame included), shrunk smoothly by `npm run art`. Unlike the pixel sprites they
 * are drawn with smooth filtering, so they look clean at any HUD size. Texture key = 'icon-' + skill id.
 */
export const SKILL_ICON_IDS = Object.keys(SKILLS) as SkillId[];

export function skillIconKey(id: SkillId): string {
  return `icon-${id}`;
}

export function skillIconUrl(id: SkillId): string {
  return `assets/icon_skill_${id.replace(/[A-Z]/g, (c) => '_' + c.toLowerCase())}.png`;
}

/**
 * Pixel-art icons (art task X3) on a PIXEL_ICON_SIZE-px canvas, made by `npm run art`. Unlike the painted
 * skill icons they have no frame of their own and stay crisp: draw them at whole-number scales.
 * Texture key = file name without '.png'.
 */
export const PIXEL_ICON_SIZE = 32;
export const ITEM_ICON_IDS = ['potion', 'bomb', 'big_gem', 'bread'] as const;
export type ItemIconId = (typeof ITEM_ICON_IDS)[number];

export function passiveIconKey(id: PassiveId): string {
  return `icon_passive_${id}`;
}

export function itemIconKey(id: ItemIconId): string {
  return `icon_item_${id}`;
}

/** The icon for an in-run item on the ground (the magnet borrows the magnet passive's icon). */
export function itemTexture(id: ItemId): string {
  switch (id) {
    case 'potion':
      return itemIconKey('potion');
    case 'bigGem':
      return itemIconKey('big_gem');
    case 'bomb':
      return itemIconKey('bomb');
    case 'bread':
      return itemIconKey('bread');
    case 'magnet':
      return passiveIconKey('magnet');
  }
}

/** Texture key -> URL for every pixel icon, for the loader. */
export const PIXEL_ICONS: Record<string, string> = Object.fromEntries(
  [...PASSIVE_IDS.map(passiveIconKey), ...ITEM_ICON_IDS.map(itemIconKey)].map((key) => [key, `assets/${key}.png`]),
);

export const SHEET_FRAME = 64;
/** The lowest foot pixel sits on this row of every frame (docs/01-art-bible.md). */
const SHEET_FEET_ROW = 54;
/** Origin Y that puts the bottom of the feet on the sprite's position, on a whole pixel. */
export const SHEET_ORIGIN_Y = (SHEET_FEET_ROW + 1) / SHEET_FRAME;
