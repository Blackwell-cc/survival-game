import { RARITY_IDS, type MaterialId, type RarityId } from './gear';

/**
 * How each rarity looks wherever an item is shown (owner 2026-12-05: the slot BACKGROUND and frame carry
 * the rarity, not just the name color): grey, green, blue, purple, gold, and gold glows. This is the one
 * place that knows it. Everything that draws an item slot reads it:
 *  - the HTML screens (bag, shops, drop lists) get these as CSS variables (src/ui/gearUi.ts applyRarityTheme),
 *  - the Phaser reward screen draws slots from it (src/render/itemSlot.ts).
 * Codex will deliver pixel frames named `slotKey`.png (32×32, 4 px border, art task N9). While a file is
 * missing the slots are drawn in code with these colors; once it exists the game picks it up on its own
 * (src/render/optionalArt.ts), so dropping the PNGs into public/assets/ is all that is needed.
 */
export interface RarityLook {
  /** Slot background. The N9 art prompt uses the same hex values. */
  bg: string;
  /** A lighter band along the top-left edge. */
  bgLight: string;
  /** The frame (brass rim with a tint of the rarity). */
  rim: string;
  /** Soft glow around the slot; null = none. Rare and above glow, gold the most. */
  glow: string | null;
  /** Texture key / file name of the pixel frame (public/assets/<slotKey>.png). */
  slotKey: string;
}

export const RARITY_LOOK: Record<RarityId, RarityLook> = {
  common: { bg: '#5a5866', bgLight: '#6e6c7c', rim: '#cfc9b8', glow: null, slotKey: 'ui_item_slot_common' },
  good: { bg: '#2f7a43', bgLight: '#3f9457', rim: '#a4e6b0', glow: null, slotKey: 'ui_item_slot_good' },
  rare: { bg: '#2d5fa8', bgLight: '#4078c6', rim: '#b3d8ff', glow: '#5ab4ff', slotKey: 'ui_item_slot_rare' },
  epic: { bg: '#6b3aa0', bgLight: '#8450bd', rim: '#dcb8ff', glow: '#c98aff', slotKey: 'ui_item_slot_epic' },
  legendary: { bg: '#c7861f', bgLight: '#e8a93a', rim: '#ffe08a', glow: '#ffcf4a', slotKey: 'ui_item_slot_legendary' },
};

export const ITEM_SLOT_KEYS: readonly string[] = RARITY_IDS.map((id) => RARITY_LOOK[id].slotKey);

/** The pixel frame's texture key for a rarity (whether or not the art exists yet). */
export function itemSlotKey(rarity: RarityId): string {
  return RARITY_LOOK[rarity].slotKey;
}

/** Which slot colour the non-gear rewards sit in (the reward screen): coins and jellies plain, stones green, the boss shard blue. */
export const MATERIAL_RARITY: Record<MaterialId, RarityId> = {
  jellyGreen: 'common',
  jellyPurple: 'common',
  enhanceStone: 'good',
  crownShard: 'rare',
  wolfPelt: 'common',
  banditBadge: 'common',
  wagonPart: 'good',
  mushroomCap: 'common',
  batWing: 'common',
  queenSpore: 'rare',
};
export const COIN_RARITY: RarityId = 'common';
