import { readdirSync } from 'node:fs';
import { defineConfig } from 'vite';

/** The file names in public/assets/, so the game only asks for optional art that exists (no 404s; see BootScene). */
function publicAssetNames(): string[] {
  try {
    return readdirSync('public/assets');
  } catch {
    return [];
  }
}

export default defineConfig({
  // Relative asset paths so the build works from any static host or sub-folder.
  base: './',
  server: { port: 5173 },
  define: { __PUBLIC_ASSETS__: JSON.stringify(publicAssetNames()) },
  build: {
    target: 'es2022',
    // Phaser alone is ~1.5 MB minified; don't warn about it.
    chunkSizeWarningLimit: 2000,
  },
});
