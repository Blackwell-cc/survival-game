import { h, iconEl } from './dom';
import './kit.css';

/**
 * The HTML side of the pixel UI kit (docs/07-ui.md). Codex draws the pieces; this file only says which
 * ones exist, so the CSS can use the newest art and fall back to the X9 kit or plain CSS:
 *
 * - `installKit()` (once, src/main.ts) sets `--k-<file>: url(...)` on <html> for every piece in
 *   public/assets/ and adds the class `k-<file>`. CSS then writes
 *   `html.k-ui_menu_btn .hud-dock-btn { border-image: var(--k-ui_menu_btn) 8 fill / 16px; }`.
 * - `artIcon(file, fallback)` gives an <img> of a delivered icon, else the stand-in.
 *
 * Which files exist is known when the dev server starts (`__PUBLIC_ASSETS__`): restart it after new art lands.
 */

/** X9 kit (docs/art-previews/x9-ui-kit.md) and the N9 window pieces: already delivered. */
export const X9_PIECES = [
  'ui_panel_dark',
  'ui_panel_parchment',
  'ui_button_primary',
  'ui_button_primary_pressed',
  'ui_button_secondary',
  'ui_button_secondary_pressed',
  'ui_ribbon',
  'ui_slot_skill',
  'ui_slot_skill_max',
  'ui_bar_frame',
  'ui_icon_frame',
  'ui_window',
  'ui_tooltip',
  'ui_tab',
  'ui_tab_active',
  'ui_close',
  'ui_logo',
  'ui_emblem_sun',
] as const;

/** N37 HUD kit (art/prompts/47-ui-hud-kit.md). */
export const N37_PIECES = [
  'ui_hud_portrait',
  'ui_hud_level',
  'ui_hud_plate',
  'ui_bar_fill_hp',
  'ui_bar_fill_exp',
  'ui_bar_fill_mp',
  'ui_bar_track',
  'ui_skillbar',
  'ui_menu_btn',
  'ui_menu_btn_hover',
  'ui_menu_btn_pressed',
  'ui_minimap_frame',
  'ui_pill',
  'ui_chat_panel',
  'ui_window_header',
  'ui_round_btn',
  'ui_toggle_off',
  'ui_toggle_on',
  'ui_slider_track',
  'ui_slider_knob',
  'ui_check_off',
  'ui_check_on',
  'ui_button_danger',
  'ui_button_danger_pressed',
] as const;

/** N38 coloured object icons (art/prompts/48-ui-menu-icons.md). */
export const N38_ICONS = [
  'icon_menu_character',
  'icon_menu_bag',
  'icon_menu_skills',
  'icon_menu_worldmap',
  'icon_menu_quests',
  'icon_menu_friends',
  'icon_menu_guild',
  'icon_menu_settings',
  'icon_menu_mail',
  'icon_menu_gift',
  'icon_menu_wardrobe',
  'icon_menu_ranking',
  'icon_menu_chat',
  'icon_set_sound_on',
  'icon_set_sound_off',
  'icon_set_music',
  'icon_set_graphics',
  'icon_set_language',
  'icon_set_gameplay',
  'icon_set_account',
  'icon_set_logout',
  'icon_set_fullscreen',
  'icon_hud_hp',
  'icon_hud_exp',
  'icon_hud_power',
  'icon_lock',
] as const;

/** N39 select screen pieces and reward chests (art/prompts/49-ui-select-chests.md). */
export const CHEST_TIERS = ['common', 'good', 'rare', 'epic', 'legendary'] as const;
export const N39_PIECES = [
  'ui_select_pedestal',
  'ui_select_card',
  'ui_select_card_on',
  'ui_select_card_empty',
  'ui_plus',
  ...CHEST_TIERS.flatMap((tier) => [`ui_chest_${tier}_closed`, `ui_chest_${tier}_open`]),
] as const;

/** N41 talk window and town buttons (art/prompts/51-dialog-talk-window.md). */
export const N41_PIECES = [
  'ui_dialog_frame',
  'ui_dialog_nameplate',
  'ui_dialog_portrait_frame',
  'ui_button_town_primary',
  'ui_button_town_primary_hover',
  'ui_button_town_primary_pressed',
  'ui_button_town_secondary',
  'ui_button_town_secondary_hover',
  'ui_button_town_secondary_pressed',
  'ui_button_town_disabled',
  'ui_dialog_choice',
  'ui_dialog_choice_hover',
  'ui_dialog_choice_read',
  'ui_dialog_note',
  'ui_dialog_next',
] as const;

export type KitFile =
  | (typeof X9_PIECES)[number]
  | (typeof N37_PIECES)[number]
  | (typeof N38_ICONS)[number]
  | (typeof N39_PIECES)[number]
  | (typeof N41_PIECES)[number]
  | `ui_class_${string}`;

const present = new Set(__PUBLIC_ASSETS__.filter((f) => f.endsWith('.png')).map((f) => f.slice(0, -4)));

/** True when public/assets/<file>.png was there when the dev server started (or the game was built). */
export function hasKit(file: KitFile | string): boolean {
  return present.has(file);
}

/** The URL of a delivered piece, or null. Absolute, so it also works inside CSS variables in the built game. */
export function kitArt(file: KitFile | string): string | null {
  return present.has(file) ? new URL(`assets/${file}.png`, document.baseURI).href : null;
}

/** Sets the CSS variables and <html> classes for every kit piece that exists. Safe to call twice. */
export function installKit(): void {
  const root = document.documentElement;
  for (const file of [...X9_PIECES, ...N37_PIECES, ...N39_PIECES, ...N38_ICONS, ...N41_PIECES]) {
    const url = kitArt(file);
    if (!url) continue;
    root.style.setProperty(`--k-${file}`, `url("${url}")`);
    root.classList.add(`k-${file}`);
  }
}

/**
 * A delivered pixel icon at `size` px, or the stand-in: an SVG (string from icons.ts), another pixel file
 * (`{ file }`), or any element.
 */
export function artIcon(file: KitFile | string, fallback: string | { file: string } | HTMLElement, size = 24): HTMLElement {
  const url = kitArt(file);
  if (url) return h('img', { class: 'k-icon pixel', src: url, alt: '', draggable: 'false', width: size, height: size });
  if (typeof fallback === 'string') {
    const el = iconEl(fallback, Math.round(size * 0.8));
    el.classList.add('k-icon', 'svg');
    return el;
  }
  if (fallback instanceof HTMLElement) return fallback;
  return h('img', { class: 'k-icon pixel', src: `assets/${fallback.file}.png`, alt: '', draggable: 'false', width: size, height: size });
}
