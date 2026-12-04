import Phaser from 'phaser';
import type { RarityId } from '../data/gear';
import { RARITY_LOOK } from '../data/rarityLook';
import { hasArt } from './optionalArt';

/**
 * One item slot in Phaser (the reward screen): a square whose BACKGROUND and frame carry the rarity
 * (owner 2026-12-05), with a soft glow for Rare and above. The HTML screens get the same look from CSS
 * (src/ui/gearUi.ts applyRarityTheme); both read RARITY_LOOK in src/data/rarityLook.ts.
 *
 * Until Codex delivers `ui_item_slot_<rarity>.png` (32×32, 4 px border, N9) the frame is drawn in code;
 * once the file exists it is drawn as a nine-slice of it instead. Nothing else needs to change.
 */

const OUTLINE = 0x14111c;

function hex(color: string): number {
  return parseInt(color.slice(1), 16);
}

export interface ItemSlot {
  /** Centred on its own origin; add the icon and texts to it. */
  root: Phaser.GameObjects.Container;
  /** The glow behind a Rare-or-better slot (null for the plain ones), for the caller to pulse. */
  glow: Phaser.GameObjects.Graphics | null;
  size: number;
}

/** A slot frame `size` screen pixels wide, drawn with `px` screen pixels per art pixel. */
export function itemSlot(scene: Phaser.Scene, rarity: RarityId, size: number, px: number): ItemSlot {
  const look = RARITY_LOOK[rarity];
  const root = scene.add.container(0, 0);
  const o = size / 2;
  let glow: Phaser.GameObjects.Graphics | null = null;
  if (look.glow) {
    glow = scene.add.graphics();
    const color = hex(look.glow);
    const reach = Math.max(3, Math.round(px * 3));
    for (let k = reach; k >= 1; k -= Math.max(1, Math.floor(reach / 3))) {
      glow.fillStyle(color, 0.07 + (0.2 * (reach - k + 1)) / reach).fillRoundedRect(-o - k, -o - k, size + k * 2, size + k * 2, 4 + k);
    }
    root.add(glow);
  }
  if (hasArt(look.slotKey)) {
    const art = scene.add.nineslice(0, 0, look.slotKey, undefined, Math.max(9, Math.round(size / px)), Math.max(9, Math.round(size / px)), 4, 4, 4, 4);
    root.add(art.setScale(px));
  } else {
    const g = scene.add.graphics();
    const u = Math.max(1, Math.round(px));
    // Dark outline with notched corners, a brass rim tinted by the rarity, then the coloured background.
    g.fillStyle(OUTLINE, 1).fillRect(-o + u, -o, size - u * 2, size).fillRect(-o, -o + u, size, size - u * 2);
    g.fillStyle(hex(look.rim), 1).fillRect(-o + u, -o + u, size - u * 2, size - u * 2);
    g.fillStyle(hex(look.bg), 1).fillRect(-o + u * 2, -o + u * 2, size - u * 4, size - u * 4);
    // A lighter band along the top-left and a darker one along the bottom-right give it a little depth.
    g.fillStyle(hex(look.bgLight), 1).fillRect(-o + u * 2, -o + u * 2, size - u * 4, u * 2).fillRect(-o + u * 2, -o + u * 2, u * 2, size - u * 4);
    g.fillStyle(0x000000, 0.22).fillRect(-o + u * 2, o - u * 4, size - u * 4, u * 2).fillRect(o - u * 4, -o + u * 2, u * 2, size - u * 4);
    root.add(g);
  }
  return { root, glow, size };
}
