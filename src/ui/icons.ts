import type { InfoIcon } from '../data/classInfo';

/** Simple 24×24 icons for the menus, drawn in currentColor. Our own shapes; the sun is the game's emblem. */
const svg = (body: string, fill = true) =>
  `<svg viewBox="0 0 24 24" ${fill ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"'}>${body}</svg>`;

const SUN_RAYS = Array.from({ length: 8 }, (_, i) => {
  const a = (i * Math.PI) / 4;
  const x1 = 12 + Math.cos(a) * 7.2;
  const y1 = 12 + Math.sin(a) * 7.2;
  const x2 = 12 + Math.cos(a) * 10.6;
  const y2 = 12 + Math.sin(a) * 10.6;
  return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>`;
}).join('');

export const ICON = {
  heart: svg('<path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.2 3 4.5 6.6 4.5c2.1 0 3.6 1.2 5.4 3.2 1.8-2 3.3-3.2 5.4-3.2 3.6 0 5.7 3.7 4.2 7.2C19.5 16.4 12 21 12 21z"/>'),
  sword: svg('<path d="M19.5 2.5 21.5 4.5 11 15 9 13z"/><path d="M5.5 13.5 10.5 18.5 9 20 7.4 18.4 4.6 21.2 2.8 19.4 5.6 16.6 4 15z"/>'),
  burst: svg('<path d="M12 1.5 14.2 8.2 21 6.3 16.4 11.5 22 15.6 15 15.8 15.6 22.6 12 17 8.4 22.6 9 15.8 2 15.6 7.6 11.5 3 6.3 9.8 8.2z"/>'),
  shield: svg('<path d="M12 2 20.5 5v6.2c0 5.2-3.7 9.1-8.5 10.8C7.2 20.3 3.5 16.4 3.5 11.2V5z"/>'),
  flame: svg('<path d="M12.3 2c.6 3.4-1.2 5.1-2.8 7-1.4 1.6-2.7 3.3-2.7 5.8A5.3 5.3 0 0 0 12 20.5a5.6 5.6 0 0 0 5.4-5.8c0-2.4-1.1-4.1-2.1-5.4-.3 1.5-1 2.5-2.2 3 .9-3.6.4-7.3-.8-10.3z"/>'),
  star: svg('<path d="M12 2.5 14.8 8.8 21.6 9.4 16.5 13.9 18 20.6 12 17.1 6 20.6 7.5 13.9 2.4 9.4 9.2 8.8z"/>'),
  bow: svg('<path d="M6 3c7 2.5 10.5 8 9.5 15.5"/><path d="M6 3 15.5 18.5"/><path d="M4 21l9-9"/><path d="M13 12l3-.5.5-3"/>', false),
  dagger: svg('<path d="M14.5 2.5 21 2.5 21 9 10 20 5.5 15.5z"/><path d="M3.2 17.4 6.6 20.8 4.4 23 1 19.6z"/>'),
  sun: svg(`<circle cx="12" cy="12" r="5"/>${SUN_RAYS}`),
  boot: svg('<path d="M7 2h7v9l5.5 2.5c1.6.7 2.5 2 2.5 3.6V20H3v-4.5L7 13z"/>'),
  gear: svg('<circle cx="12" cy="12" r="3.2"/><path d="M19.4 13.6a7.6 7.6 0 0 0 0-3.2l2.1-1.6-2-3.5-2.5 1a7.7 7.7 0 0 0-2.8-1.6L13.8 2h-4l-.4 2.7a7.7 7.7 0 0 0-2.8 1.6l-2.5-1-2 3.5 2.1 1.6a7.6 7.6 0 0 0 0 3.2l-2.1 1.6 2 3.5 2.5-1a7.7 7.7 0 0 0 2.8 1.6l.4 2.7h4l.4-2.7a7.7 7.7 0 0 0 2.8-1.6l2.5 1 2-3.5z"/>', false),
  back: svg('<path d="M20 12H5"/><path d="M11 5l-7 7 7 7"/>', false),
  next: svg('<path d="M4 12h15"/><path d="M13 5l7 7-7 7"/>', false),
  check: svg('<path d="M4 12.5l5 5L20 6.5"/>', false),
  lock: svg('<path d="M7 10V7.5a5 5 0 0 1 10 0V10h1.5v11h-13V10zm2.5 0h5V7.5a2.5 2.5 0 0 0-5 0z"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>', false),
  dice: svg('<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8" cy="8" r="1.6" fill="currentColor" stroke="none"/><circle cx="16" cy="16" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="16" cy="8" r="1.6" fill="currentColor" stroke="none"/><circle cx="8" cy="16" r="1.6" fill="currentColor" stroke="none"/>', false),
  reset: svg('<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v5h5"/>', false),
  trash: svg('<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/>', false),
  user: svg('<circle cx="12" cy="8" r="4.2"/><path d="M3.5 21c.8-4.4 4.2-7 8.5-7s7.7 2.6 8.5 7z"/>'),
  logout: svg('<path d="M10 4H5v16h5"/><path d="M15 8l4 4-4 4"/><path d="M19 12H9"/>', false),
  close: svg('<path d="M6 6l12 12M18 6 6 18"/>', false),
  play: svg('<path d="M7 4.5v15l12.5-7.5z"/>'),
  flip: svg('<path d="M4 8h13l-3-3"/><path d="M20 16H7l3 3"/>', false),
  run: svg('<circle cx="14.5" cy="4" r="2.2"/><path d="M9 21l2.6-6.2-2.8-2.6 1.6-4.6-3.2 1.2L5.6 12 4 11.2l2-4 6.2-2.1 2.4 1.2 1.6 3.4L19 11l-.8 1.7-3.6-1.4-1.3 3.4 2.6 2.2-1 4.1h-2l.8-3.2-2.2-1.7L10.9 21z"/>'),
  sprout: svg('<path d="M12 21v-8"/><path d="M12 13c0-4 2.8-6.5 7-6.5 0 4-2.8 6.5-7 6.5z"/><path d="M12 15c0-3.3-2.3-5.5-6-5.5 0 3.3 2.3 5.5 6 5.5z"/>', false),
  bag: svg('<path d="M8.5 7V5.8A3.5 3.5 0 0 1 12 2.3a3.5 3.5 0 0 1 3.5 3.5V7h1.7c1.5 0 2.4 1 2.6 2.3l1 8.5c.2 1.7-.9 3.2-2.6 3.2H5.8c-1.7 0-2.8-1.5-2.6-3.2l1-8.5C4.4 8 5.3 7 6.8 7zm2.3 0h2.4V5.8a1.2 1.2 0 0 0-2.4 0z"/>'),
  globe: svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.6 2.6 3.8 5.6 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3z"/>', false),
} as const satisfies { [K in InfoIcon]: string } & Record<string, string>;

export type IconName = keyof typeof ICON;
