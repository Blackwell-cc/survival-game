import type { StageIconKey } from '../data/zones';
import { h } from './dom';

/**
 * Pictures for the world map UI: each is an `<img>` of the painted file in public/assets/, with a small inline-SVG
 * stand-in shown instead when the file is missing or fails to load, so absent art never breaks a screen.
 * Files: ui_worldmap, ui_zonemap_<zone>, ui_stage_node, ui_stage_node_boss, icon_stage_<key> (art/prompts/17, 11).
 */

const svg = (body: string) => `<svg viewBox="0 0 24 24" fill="currentColor" stroke="none">${body}</svg>`;

/** Stand-in symbols, drawn in currentColor. Our own shapes. */
const FALLBACK: Record<StageIconKey | 'locked' | 'cleared', string> = {
  survive: svg('<path d="M4 3l7 7-1.6 1.6L3 5zM20 3l-7 7 1.6 1.6L21 5z"/><path d="M8 12l2 2-4 5-2-2zm8 0l-2 2 4 5 2-2z"/>'),
  escort: svg('<path d="M3 9h14v7H3z"/><path d="M5 9c0-4 3-6 5-6s5 2 5 6z" opacity=".75"/><circle cx="7" cy="18.5" r="2.2"/><circle cx="14" cy="18.5" r="2.2"/><path d="M17 12h4v4h-4z"/>'),
  raid: svg('<path d="M3 7c3-2.5 15-2.5 18 0v5c0 4-4 8-9 8s-9-4-9-8z"/><circle cx="8.5" cy="10.5" r="1.6" fill="#241d38"/><circle cx="15.5" cy="10.5" r="1.6" fill="#241d38"/>'),
  wolves: svg('<path d="M3 3l5 4h8l5-4v10c0 4-4 8-9 8s-9-4-9-8z"/><path d="M8 12l3 1M16 12l-3 1" stroke="#241d38" stroke-width="1.8" stroke-linecap="round"/>'),
  defend: svg('<path d="M12 3l8 3v6c0 4.5-3.2 7.8-8 9-4.8-1.2-8-4.5-8-9V6z"/>'),
  slime: svg('<path d="M4 18c-1-5 2-12 8-12s9 7 8 12z"/><circle cx="9.5" cy="13" r="1.4" fill="#241d38"/><circle cx="14.5" cy="13" r="1.4" fill="#241d38"/>'),
  boss: svg('<path d="M3 18V7l4.5 4L12 4l4.5 7L21 7v11z"/><rect x="3" y="19" width="18" height="2" rx=".8"/>'),
  mushroom: svg('<path d="M3 12c0-5 4-9 9-9s9 4 9 9z"/><path d="M9 12h6v7a3 3 0 0 1-6 0z" opacity=".8"/><circle cx="8" cy="8.5" r="1.5" fill="#241d38"/><circle cx="15" cy="7.5" r="1.2" fill="#241d38"/>'),
  bat: svg('<path d="M12 8c1-2 2-3 3-3l1 3c2-1 4-1 5 0-1 1-1 4-3 6-1-1-2-1-3 0l-3 4-3-4c-1-1-2-1-3 0-2-2-2-5-3-6 1-1 3-1 5 0l1-3c1 0 2 1 3 3z"/>'),
  queen: svg('<path d="M3 13c0-4.5 4-8 9-8s9 3.5 9 8z"/><path d="M7 5l2.5 2.5L12 3l2.5 4.5L17 5v3H7z" fill="#ffd84a"/><rect x="9" y="13" width="6" height="7" rx="2" opacity=".8"/>'),
  locked: svg('<path d="M7 10V7.5a5 5 0 0 1 10 0V10h1.5v11h-13V10zm2.5 0h5V7.5a2.5 2.5 0 0 0-5 0z"/>'),
  cleared: svg('<path d="M12 2.5l2.9 6.2 6.7.7-5 4.6 1.5 6.7-6.1-3.5-6.1 3.5 1.5-6.7-5-4.6 6.7-.7z"/>'),
};

/** An image that shows `fallback` (an element) in its place when the file is missing. */
export function artImg(file: string, className: string, fallback: () => HTMLElement): HTMLElement {
  const holder = h('span', { class: `art-holder ${className}` });
  const img = h('img', { class: className, src: `assets/${file}.png`, alt: '', draggable: 'false' });
  img.addEventListener('error', () => holder.replaceChildren(fallback()), { once: true });
  holder.append(img);
  return holder;
}

/** A stage symbol: icon_stage_<key>.png, or the stand-in shape. */
export function stageIcon(key: StageIconKey | 'locked' | 'cleared', className = 'wm-icon'): HTMLElement {
  return artImg(`icon_stage_${key}`, className, () => h('span', { class: `${className} wm-icon-fallback`, html: FALLBACK[key], 'aria-hidden': 'true' }));
}
