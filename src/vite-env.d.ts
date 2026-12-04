/// <reference types="vite/client" />

/** File names found in public/assets/ when the dev server or build started (vite.config.ts). */
declare const __PUBLIC_ASSETS__: readonly string[];

/** The one Node function vite.config.ts uses (the project has no @types/node). */
declare module 'node:fs' {
  export function readdirSync(path: string): string[];
}
