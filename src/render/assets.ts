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

// Keep the approved sheets byte-for-byte. Vite emits versioned asset URLs.
export const HERO_SHEETS = {
  warriorIdle: new URL('../../art/incoming/hero_warrior_default_idle_2f.png', import.meta.url).href,
  warriorRun: new URL('../../art/incoming/hero_warrior_default_run_4f.png', import.meta.url).href,
  mageIdle: new URL('../../art/incoming/hero_mage_default_idle_2f.png', import.meta.url).href,
  mageRun: new URL('../../art/incoming/hero_mage_default_run_4f.png', import.meta.url).href,
} as const;

export type SpriteKey = keyof typeof SPRITES;
