/**
 * Every sprite the game loads, by texture key. The files are made by `npm run art`
 * (tools/pixelate.mjs) into public/assets/; never edit them by hand.
 * Sprites sit bottom-centered on their canvas, so use origin (0.5, 1) to stand them on the ground.
 */
export const SPRITES = {
  heroNovice: 'assets/hero_novice_default_ingame.png',
  heroWarrior: 'assets/hero_warrior_default_ingame.png',
  slimeGreen: 'assets/mon_slime_green.png',
  slimePoison: 'assets/mon_slime_poison.png',
  bossSlimeKing: 'assets/boss_slime_king.png',
} as const;

export type SpriteKey = keyof typeof SPRITES;
