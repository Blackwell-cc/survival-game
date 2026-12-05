/// <reference types="vite/client" />

/** File names found in public/assets/ when the dev server or build started (vite.config.ts). */
declare const __PUBLIC_ASSETS__: readonly string[];
/** Per-frame points of the 128 px hero sheets by class, from docs/art-previews/n51-hero-hd-sheets.json (vite.config.ts). */
declare const __HERO_HD_POINTS__: Record<string, unknown>;
/** Per-frame points of the 192 px HERO5 sheets by class and pose, from docs/art-previews/hero5-runtime-v2.json (vite.config.ts). */
declare const __HERO5_POINTS__: Record<string, unknown>;

/** The Node functions vite.config.ts uses (the project has no @types/node). */
declare module 'node:fs' {
  export function readdirSync(path: string): string[];
  export function readFileSync(path: string, encoding: 'utf8'): string;
}
