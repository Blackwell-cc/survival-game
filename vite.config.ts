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

type Pair = [number, number];
type Quad = [number, number, number, number];

/**
 * Codex's measured points for every frame of the HERO5 sheets (192 px, art/prompts/58), by class and pose, from
 * docs/art-previews/hero5-runtime-v2.json: only the points the game uses, with boxes made inclusive (the manifest's
 * maxima are exclusive). {} until the file exists (src/render/heroRigHd.ts then scales src/data/heroAnchors.ts).
 */
function hero5Points(): Record<string, unknown> {
  try {
    const runtime = JSON.parse(readFileSync('docs/art-previews/hero5-runtime-v2.json', 'utf8')) as {
      classes?: Record<string, { states?: Record<string, { frames?: Record<string, unknown>[] }> }>;
    };
    const box = (v: unknown): Quad | undefined => (Array.isArray(v) && v.length === 4 ? [v[0], v[1], v[2] - 1, v[3] - 1] : undefined);
    const pair = (v: unknown): Pair | undefined => (Array.isArray(v) && v.length === 2 ? [v[0], v[1]] : undefined);
    const out: Record<string, Record<string, unknown[]>> = {};
    for (const [classId, pack] of Object.entries(runtime.classes ?? {})) {
      out[classId] = {};
      for (const [pose, state] of Object.entries(pack.states ?? {})) {
        out[classId][pose] = (state.frames ?? []).map((f) => ({
          grip: pair(f.grip),
          angle: f.weaponAngleDegrees,
          fist: box(f.fist),
          head: box(f.headBoundsIncludingHat),
          body: box(f.bodyBounds),
          brim: f.brim,
          offhand: pair(f.offhand) ?? null,
          emitter: pair(f.emitter),
          release: f.release === true,
        }));
      }
    }
    return out;
  } catch {
    return {};
  }
}

export default defineConfig({
  // Relative asset paths so the build works from any static host or sub-folder.
  base: './',
  // Side sessions work in git worktrees under .claude/; their edits must not reload this dev server.
  // Free Cloudflare quick tunnels (docs/05-tech.md "เล่นกับเพื่อนผ่านอินเทอร์เน็ต") reach the page under a random
  // *.trycloudflare.com name, which Vite blocks unless it is allowed here.
  server: { port: 5173, watch: { ignored: ['**/.claude/**'] }, allowedHosts: ['.trycloudflare.com'] },
  preview: { port: 4173, allowedHosts: ['.trycloudflare.com'] },
  define: {
    __PUBLIC_ASSETS__: JSON.stringify(publicAssetNames()),
    __HERO_HD_POINTS__: JSON.stringify(heroHdPoints()),
    __HERO5_POINTS__: JSON.stringify(hero5Points()),
  },
  build: {
    target: 'es2022',
    // Phaser alone is ~1.5 MB minified; don't warn about it.
    chunkSizeWarningLimit: 2000,
  },
});
