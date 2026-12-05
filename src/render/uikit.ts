import type Phaser from 'phaser';

/**
 * The pixel UI kit (art task X9, docs/art-previews/x9-ui-kit.md): frames drawn as nine-slices so the
 * corners keep their shape at any size. Sizes in `slice` are art pixels (left, right, top, bottom);
 * 0 for top and bottom means the piece only stretches sideways. Texture key = file name without '.png'.
 */
export const UI_KIT = {
  ui_panel_dark: [12, 12, 12, 12],
  ui_panel_parchment: [12, 12, 12, 12],
  ui_card_skill: [12, 12, 12, 12],
  ui_card_passive: [12, 12, 12, 12],
  ui_card_heal: [12, 12, 12, 12],
  ui_card_maxform: [12, 12, 12, 12],
  ui_reel_window: [12, 12, 12, 12],
  ui_button_primary: [6, 6, 6, 6],
  ui_button_primary_pressed: [6, 6, 6, 6],
  ui_button_secondary: [6, 6, 6, 6],
  ui_button_secondary_pressed: [6, 6, 6, 6],
  ui_ribbon: [16, 16, 0, 0],
  // Slots and the icon frame are meant to stay square; their thin straight borders still slice cleanly.
  ui_slot_skill: [4, 4, 4, 4],
  ui_slot_skill_max: [6, 6, 6, 6],
  ui_bar_frame: [4, 4, 0, 0],
  ui_icon_frame: [4, 4, 4, 4],
} as const satisfies Record<string, readonly [number, number, number, number]>;

export type KitKey = keyof typeof UI_KIT;

export const UI_KIT_KEYS = Object.keys(UI_KIT) as KitKey[];

export function kitUrl(key: KitKey): string {
  return `assets/${key}.png`;
}

/** Art-pixel sizes of the pieces that keep a fixed height. */
export const KIT_HEIGHT = { ui_ribbon: 16, ui_bar_frame: 8 } as const;
/** Inside the bar frame the fill shows through rows 2–5 and from 2 px in at each end (art pixels). */
export const BAR_INSET = { x: 2, y: 2, h: 4 } as const;
/** The skill slot's border is 4 art pixels; the icon goes inside. */
export const SLOT_BORDER = 4;

/**
 * A kit frame centred on (x, y) and `w` × `h` screen pixels, drawn at `px` screen pixels per art pixel
 * so its borders stay crisp. Pieces that only stretch sideways keep their own height (× px). `texture` draws another
 * texture with the same slices (a recoloured copy, src/render/maxForm.ts).
 */
export function kitFrame(
  scene: Phaser.Scene,
  key: KitKey,
  x: number,
  y: number,
  w: number,
  h: number,
  px: number,
  texture: string = key,
): Phaser.GameObjects.NineSlice {
  const [l, r, t, b] = UI_KIT[key];
  const artW = Math.max(l + r + 1, Math.round(w / px));
  const fixed = t === 0 && b === 0;
  const frameH = fixed ? (KIT_HEIGHT as Record<string, number>)[key] ?? 16 : Math.max(t + b + 1, Math.round(h / px));
  const frame = scene.add.nineslice(Math.round(x), Math.round(y), texture, undefined, artW, frameH, l, r, fixed ? 0 : t, fixed ? 0 : b);
  return frame.setScale(px);
}

/** Screen pixels per art pixel for the kit on a screen whose short side is `unit` px: 2 on phones, 3 on big screens. */
export function kitScale(unit: number): number {
  return unit >= 820 ? 3 : 2;
}
