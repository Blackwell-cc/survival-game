import { readdirSync, readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

/** The file names in public/assets/, so the game only asks for optional art that exists (no 404s; see BootScene). */
function publicAssetNames(): string[] {
  try {
    return readdirSync('public/assets');
  } catch {
    return [];
  }
}

/**
 * Codex's hand and head points for every frame of the 128 px hero sheets (N51, art/prompts/54-hero-hd.md), by
 * class: only the class blocks of the manifest, so its hashes and palettes stay out of the game. {} until the file
 * exists (src/render/heroRigHd.ts then doubles src/data/heroAnchors.ts).
 */
function heroHdPoints(): Record<string, unknown> {
  try {
    const manifest = JSON.parse(readFileSync('docs/art-previews/n51-hero-hd-sheets.json', 'utf8')) as Record<string, unknown>;
    const isRig = (v: unknown) =>
      !!v && typeof v === 'object' && !Array.isArray(v) && Object.values(v).some((frames) => Array.isArray(frames) && frames.some((f) => f && typeof f === 'object' && 'grip' in f));
    return Object.fromEntries(Object.entries(manifest).filter(([, v]) => isRig(v)));
  } catch {
    return {};
  }
}

export default defineConfig({
  // Relative asset paths so the build works from any static host or sub-folder.
  base: './',
  // Side sessions work in git worktrees under .claude/; their edits must not reload this dev server.
  server: { port: 5173, watch: { ignored: ['**/.claude/**'] } },
  define: { __PUBLIC_ASSETS__: JSON.stringify(publicAssetNames()), __HERO_HD_POINTS__: JSON.stringify(heroHdPoints()) },
  build: {
    target: 'es2022',
    // Phaser alone is ~1.5 MB minified; don't warn about it.
    chunkSizeWarningLimit: 2000,
  },
});
