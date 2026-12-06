import { GEAR, GEAR_IDS, MATERIAL_ICON_FILES, RARITY_IDS, type GearBase, type RarityId, type SlotId } from '../data/gear';
import { ITEM_SLOT_KEYS } from '../data/rarityLook';

/**
 * Art that Codex delivers after the code that uses it (docs/tasks.md N9, N11). The game starts either way:
 * every piece listed here has a stand-in (a code-drawn frame, a nearby X8 icon, the gold chest), and the
 * moment the PNG exists in public/assets/ the real one is used. No code change, no flag to flip.
 *
 * `probeOptionalArt()` runs once before the game starts (src/main.ts); the rest ask `hasArt(name)`.
 */

/** Reward chest for boss stages (N9 items 18–19). Until it exists the gold chest sprites stand in. */
export const REWARD_CHEST = { closed: 'prop_chest_reward_closed', open: 'prop_chest_reward_open' } as const;

/**
 * Reward chests by rarity (N39, docs/07-ui.md "หีบรางวัล"): 40×40, closed and open, the same size and spot so they swap
 * cleanly. The result screen shows the one of the best rarity the run earned.
 */
export const RARITY_CHEST: Record<RarityId, { closed: string; open: string }> = Object.fromEntries(
  RARITY_IDS.map((id) => [id, { closed: `ui_chest_${id}_closed`, open: `ui_chest_${id}_open` }]),
) as Record<RarityId, { closed: string; open: string }>;

/** Texture keys and pixel size of the chest to show: the rarity chest, else the N9 boss chest, else the gold stand-in. */
export function chestLook(rarity: RarityId): { closed: string; open: string; size: number } {
  const tier = RARITY_CHEST[rarity];
  if (hasArt(tier.closed) && hasArt(tier.open)) return { ...tier, size: 40 };
  if (hasArt(REWARD_CHEST.closed) && hasArt(REWARD_CHEST.open)) return { ...REWARD_CHEST, size: 64 };
  return { closed: 'chestGold', open: 'chestGoldOpen', size: 48 };
}

/** Empty-slot shadows for the character window (N9): shown on a free equipment slot, replaced by the item's icon when worn. */
export const SLOT_SHADOW: Record<SlotId, string> = {
  rightHand: 'icon_slot_weapon',
  leftHand: 'icon_slot_offhand',
  head: 'icon_slot_hat',
  body: 'icon_slot_armor',
  legs: 'icon_slot_pants',
  feet: 'icon_slot_boots',
  ring: 'icon_slot_ring',
};

/** Every optional file name (without .png). */
export const OPTIONAL_ART: readonly string[] = [
  ...ITEM_SLOT_KEYS,
  ...GEAR_IDS.filter((id) => GEAR[id].iconFallback).map((id) => GEAR[id].icon),
  REWARD_CHEST.closed,
  REWARD_CHEST.open,
  ...Object.values(RARITY_CHEST).flatMap((c) => [c.closed, c.open]),
  ...Object.values(SLOT_SHADOW),
];

const present = new Set<string>();

/** Asks the server which optional files exist. Safe to fail: a missing answer just means "use the stand-in". */
export async function probeOptionalArt(): Promise<void> {
  await Promise.all(
    OPTIONAL_ART.map(async (name) => {
      try {
        const res = await fetch(`assets/${name}.png`, { method: 'HEAD' });
        // The dev server answers an unknown file with the index page (200, text/html): only a real image counts.
        if (res.ok && (res.headers.get('content-type') ?? '').startsWith('image/')) present.add(name);
      } catch {
        /* offline or blocked: keep the stand-in */
      }
    }),
  );
}

export function hasArt(name: string): boolean {
  return present.has(name);
}

/** The icon file to show for a piece of gear: its own art when delivered, else the stand-in. */
export function gearIconFile(base: GearBase): string {
  return base.iconFallback && !hasArt(base.icon) ? base.iconFallback : base.icon;
}

/** Every gear, material and coin icon the game should load as a pixel icon (BootScene). */
export function gearIconFiles(): string[] {
  const files = new Set<string>(MATERIAL_ICON_FILES);
  for (const id of GEAR_IDS) files.add(gearIconFile(GEAR[id]));
  return [...files];
}
