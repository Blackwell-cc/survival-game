import type { ItemId } from '../data/items';
import { FOREST_DECOR_LOOK } from './forestAssets';
import { STAGE_KIT_DECOR_LOOK } from './stageKitArt';
import type { DecorKind } from '../data/maps';
import { PASSIVES, PASSIVE_IDS, type PassiveId } from '../data/passives';
import { SKILLS, type SkillId } from '../data/skills';
import { PENDING_SKILL_ICONS } from './pendingSkillIcons';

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
  pineA: 'assets/prop_tree_pine_a.png',
  pineB: 'assets/prop_tree_pine_b.png',
  treeRound: 'assets/prop_tree_round.png',
  bush: 'assets/prop_bush.png',
  rockBig: 'assets/prop_rock_big.png',
  rockSmall: 'assets/prop_rock_small.png',
  fence: 'assets/prop_fence.png',
  pond: 'assets/prop_pond.png',
  windmill: 'assets/prop_windmill.png',
  windmillSails: 'assets/prop_windmill_sails.png',
  flowers: 'assets/prop_flowers.png',
  standingStone: 'assets/prop_standing_stone.png',
  tent: 'assets/prop_camp_tent.png',
  campfire: 'assets/prop_campfire.png',
  grassTuft: 'assets/prop_grass_tuft.png',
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
 * Map scenery (src/data/maps.ts): the sprite for each piece and the origin Y that stands its lowest pixel
 * on the piece's foot point (measured from the files). Flat pieces (pond, flowers, grass) are centred.
 */
export const DECOR_LOOK: Record<DecorKind, { key: string; originY: number }> = {
  pineA: { key: 'pineA', originY: 120 / 128 },
  pineB: { key: 'pineB', originY: 112 / 128 },
  treeRound: { key: 'treeRound', originY: 114 / 128 },
  bush: { key: 'bush', originY: 50 / 64 },
  rockBig: { key: 'rockBig', originY: 81 / 96 },
  rockSmall: { key: 'rockSmall', originY: 35 / 48 },
  fence: { key: 'fence', originY: 50 / 64 },
  pond: { key: 'pond', originY: 0.5 },
  windmill: { key: 'windmill', originY: 171 / 192 },
  flowers: { key: 'flowers', originY: 0.5 },
  standingStone: { key: 'standingStone', originY: 60 / 64 },
  tent: { key: 'tent', originY: 82 / 96 },
  campfire: { key: 'campfire', originY: 37 / 48 },
  grassTuft: { key: 'grassTuft', originY: 0.5 },
  // Map 2 (texture keys are file names: see forestAssets.ts)
  ...FOREST_DECOR_LOOK,
  // The stage kits N42 and N43 (texture keys are file names: see stageKitArt.ts)
  ...STAGE_KIT_DECOR_LOOK,
};

/** The windmill's sail hub sits this many px above its foot point (measured from prop_windmill.png). */
export const WINDMILL_HUB = 85;

/**
 * Animated sprite sheets: one row of square frames, facing right (flip for left). Each sheet is one animation,
 * registered under the same key; it loops unless `once` is set (a `once` sheet stops on its last frame). Copied
 * unchanged by `npm run art`.
 *
 * The heroes are the HERO5 set the owner picked (docs/01 "ตัวละครหลักทั้งห้า", art/prompts/58): 192 px frames
 * drawn at half size, with Codex's frame counts and speeds (docs/art-previews/hero5-runtime-v2.json).
 * Walk and idle are motion v2, owner pass 2026-12-06: the first long-stride run and swaying idle were rejected. The walk is
 * 4 frames (step, passing, step, passing again) at 6.25 fps; the idle is the neutral pose held still (2 identical frames).
 */
type SheetDef = { url: string; frames: number; fps: number; once?: boolean };
export type SheetKey =
  | 'heroWarriorIdle' | 'heroWarriorRun' | 'heroWarriorAttack' | 'heroWarriorCast' | 'heroWarriorHurt' | 'heroWarriorDeath'
  | 'heroMageIdle' | 'heroMageRun' | 'heroMageAttack' | 'heroMageCast' | 'heroMageHurt' | 'heroMageDeath';

export const SHEETS: Record<string, SheetDef> & Record<SheetKey, SheetDef> = {
  heroWarriorIdle: { url: 'assets/hero_warrior_default_idle_2f.png', frames: 2, fps: 1 },
  heroWarriorRun: { url: 'assets/hero_warrior_default_run_4f.png', frames: 4, fps: 6.25 },
  heroWarriorAttack: { url: 'assets/hero_warrior_default_attack_6f.png', frames: 6, fps: 15, once: true },
  heroWarriorCast: { url: 'assets/hero_warrior_default_cast_6f.png', frames: 6, fps: 15, once: true },
  heroWarriorHurt: { url: 'assets/hero_warrior_default_hurt_2f.png', frames: 2, fps: 10, once: true },
  heroWarriorDeath: { url: 'assets/hero_warrior_default_death_6f.png', frames: 6, fps: 10, once: true },
  heroMageIdle: { url: 'assets/hero_mage_default_idle_2f.png', frames: 2, fps: 1 },
  heroMageRun: { url: 'assets/hero_mage_default_run_4f.png', frames: 4, fps: 6.25 },
  heroMageAttack: { url: 'assets/hero_mage_default_attack_6f.png', frames: 6, fps: 15, once: true },
  heroMageCast: { url: 'assets/hero_mage_default_cast_6f.png', frames: 6, fps: 15, once: true },
  heroMageHurt: { url: 'assets/hero_mage_default_hurt_2f.png', frames: 2, fps: 10, once: true },
  heroMageDeath: { url: 'assets/hero_mage_default_death_6f.png', frames: 6, fps: 10, once: true },
};

/**
 * How far the hero travels during one loop of the v2 walk (two steps), in world px at the half-size draw scale: the
 * distance between the two boots at each step pose (sheet rows 158-169), measured 2026-12-06. Classes that aren't
 * playable yet use the average.
 */
const HERO_WALK_STRIDE: Record<string, number> = { warrior: 51, mage: 47.5 };
const HERO_WALK_LOOP_SECONDS = 4 / 6.25;

/**
 * Animation speed for the walk so the feet keep up with the ground: at the owner-approved 6.25 fps one loop covers
 * only ~75 px/s, slower than heroes move (110-150 px/s), and the hero would seem to slide. Faster movement plays the same
 * steps faster (never slower than 6.25 fps, at most twice that).
 */
export function walkTimeScale(classId: string, speed: number): number {
  const stride = HERO_WALK_STRIDE[classId] ?? 49;
  return Math.min(2, Math.max(1, (speed * HERO_WALK_LOOP_SECONDS) / stride));
}

/**
 * Monster and boss sheets (art task X6 and later maps): one row of square frames of `frame` px. The run
 * scene picks the frame from the clock (no Phaser animation), so each monster can be out of step.
 */
export const MONSTER_SHEETS = {
  slimeGreenMove: { url: 'assets/mon_slime_green_move_2f.png', frame: 48 },
  slimePoisonMove: { url: 'assets/mon_slime_poison_move_2f.png', frame: 48 },
  bossSlimeKingMove: { url: 'assets/boss_slime_king_move_2f.png', frame: 160 },
  bossSlimeKingJump: { url: 'assets/boss_slime_king_jump_2f.png', frame: 160 },
} as const;

export type MonsterSheetKey = keyof typeof MONSTER_SHEETS;

/**
 * Painted skill icons (frame included), shrunk smoothly by `npm run art`. Unlike the pixel sprites they
 * are drawn with smooth filtering, so they look clean at any HUD size. Texture key = 'icon-' + skill id.
 */
/** Skills with a painted icon file; the others get a code-drawn stand-in (src/render/pendingSkillIcons.ts). */
export const SKILL_ICON_IDS = (Object.keys(SKILLS) as SkillId[]).filter((id) => !PENDING_SKILL_ICONS.includes(id));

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

/** A passive's icon: its own pixel icon, or the gear icon it borrows until it has one (PassiveDef.icon). */
export function passiveIconKey(id: PassiveId): string {
  return PASSIVES[id].icon ?? `icon_passive_${id}`;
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
  // Passives that borrow a gear icon are left out: the gear icons load on their own (BootScene).
  [...PASSIVE_IDS.filter((id) => !PASSIVES[id].icon).map(passiveIconKey), ...ITEM_ICON_IDS.map(itemIconKey)].map((key) => [key, `assets/${key}.png`]),
);

export const SHEET_FRAME = 64;
/** The lowest foot pixel sits on this row of every 64 px frame (docs/01-art-bible.md). */
const SHEET_FEET_ROW = 54;
/** Origin Y that puts the bottom of the feet on the sprite's position, on a whole pixel. */
export const SHEET_ORIGIN_Y = (SHEET_FEET_ROW + 1) / SHEET_FRAME;

/**
 * How hero (and hero-bodied NPC) sheets of each frame size are drawn: the world scale and the row the lowest foot
 * pixel sits on. 64 px: the first sheets, 1:1. 128 px: N51, twice as sharp at half size, same size in the world.
 * 192 px: HERO5 (docs/01 "ตัวละครหลักทั้งห้า"), body 150 px with the ground pivot at (96, 168), drawn at half size
 * so the hero is 75 world px tall (about 126 screen px at Full HD), the bigger size the owner picked.
 */
const HERO_SHEET_DRAW: Record<number, { scale: number; feetRow: number }> = {
  64: { scale: 1, feetRow: SHEET_FEET_ROW },
  128: { scale: 0.5, feetRow: 108 },
  192: { scale: 0.5, feetRow: 168 },
};

function heroDraw(cell: number): { scale: number; feetRow: number } {
  return HERO_SHEET_DRAW[cell] ?? { scale: SHEET_FRAME / cell, feetRow: Math.round((SHEET_FEET_ROW * cell) / SHEET_FRAME) };
}

/** World px per sheet px for hero sheets with `cell` px frames. */
export function heroSheetScale(cell: number): number {
  return heroDraw(cell).scale;
}

/** The row the lowest foot pixel sits on in hero sheets with `cell` px frames. */
export function sheetFeetRow(cell: number): number {
  return heroDraw(cell).feetRow;
}

/** Origin Y that stands hero sheets with `cell` px frames on their feet (HERO5: 169/192, its ground pivot). */
export function sheetOriginY(cell: number): number {
  return (heroDraw(cell).feetRow + 1) / cell;
}
