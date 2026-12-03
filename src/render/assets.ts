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
} as const;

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

export const SHEET_FRAME = 64;
/** The lowest foot pixel sits on this row of every frame (docs/01-art-bible.md). */
const SHEET_FEET_ROW = 54;
/** Origin Y that puts the bottom of the feet on the sprite's position, on a whole pixel. */
export const SHEET_ORIGIN_Y = (SHEET_FEET_ROW + 1) / SHEET_FRAME;
