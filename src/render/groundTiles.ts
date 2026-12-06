import type Phaser from 'phaser';
import { Rng } from '../sim/rng';

/**
 * Codex's ground art (art task N5, docs/art-previews/n5-ground-tiles.md): 64×64 tiles whose variants
 * of one material join seamlessly in any order, plus 32×32 see-through decals. The game mixes them into
 * big repeating textures, so the ground never shows an obvious 64 px pattern.
 */
export const GROUND_TILE_KEYS = [
  'tile_grass_a',
  'tile_grass_b',
  'tile_grass_c',
  'tile_grass_dark',
  'tile_forest_a',
  'tile_forest_b',
  'tile_dirt_a',
  'tile_dirt_b',
  'tile_cobble_a',
  'tile_cobble_b',
  'tile_decal_grass_tuft',
  'tile_decal_pebbles',
  'tile_decal_leaves',
  'tile_decal_dirt_edge',
] as const;
export type GroundTileKey = (typeof GROUND_TILE_KEYS)[number];

export function groundTileUrl(key: GroundTileKey): string {
  return `assets/${key}.png`;
}

const TILE = 64;

interface GroundRecipe {
  tiles: GroundTileKey[];
  /** How often each tile is picked (same order as `tiles`); equal when left out. */
  weights?: number[];
  /** Decals scattered per 512×512 px. */
  decals: [GroundTileKey, number][];
  seed: number;
}

/** The mixed ground textures the scenes can use. Key = texture key. */
export const GROUND = {
  meadow: 'ground-meadow',
  forestEdge: 'ground-forest-edge',
  forest: 'ground-forest',
  dirt: 'ground-dirt',
  cobble: 'ground-cobble',
} as const;
export type GroundKind = keyof typeof GROUND;

const RECIPES: Record<GroundKind, GroundRecipe> = {
  meadow: {
    tiles: ['tile_grass_a', 'tile_grass_b', 'tile_grass_c'],
    // Codex's N42 stage kit rule 11: grass C has bright flowers of its own; the kit's patches and daisies bring the flowers now.
    weights: [0.6, 0.4, 0],
    decals: [
      ['tile_decal_grass_tuft', 7],
      ['tile_decal_pebbles', 2],
      ['tile_decal_leaves', 1],
    ],
    seed: 3,
  },
  forestEdge: {
    tiles: ['tile_grass_dark'],
    decals: [
      ['tile_decal_grass_tuft', 6],
      ['tile_decal_leaves', 3],
    ],
    seed: 5,
  },
  forest: {
    tiles: ['tile_forest_a', 'tile_forest_b'],
    decals: [
      ['tile_decal_leaves', 6],
      ['tile_decal_pebbles', 2],
    ],
    seed: 7,
  },
  dirt: { tiles: ['tile_dirt_a', 'tile_dirt_b'], decals: [['tile_decal_pebbles', 5]], seed: 9 },
  cobble: { tiles: ['tile_cobble_a', 'tile_cobble_b'], decals: [], seed: 11 },
};

function pickWeighted(rng: Rng, weights: number[]): number {
  const total = weights.reduce((a, b) => a + b, 0);
  let roll = rng.next() * total;
  for (let i = 0; i < weights.length; i++) {
    roll -= weights[i];
    if (roll < 0) return i;
  }
  return weights.length - 1;
}

/**
 * Makes the mixed ground texture `kind` (size × size px, a whole number of tiles) under `key`, unless it
 * exists already. Returns false when the tile art isn't loaded, so the caller can fall back.
 */
export function makeGround(scene: Phaser.Scene, kind: GroundKind, size = 512, key: string = GROUND[kind]): boolean {
  if (scene.textures.exists(key)) return true;
  const recipe = RECIPES[kind];
  if (!recipe.tiles.every((t) => scene.textures.exists(t))) return false;
  const texture = scene.textures.createCanvas(key, size, size);
  if (!texture) return false;
  const ctx = texture.getContext();
  ctx.imageSmoothingEnabled = false;
  const rng = new Rng(recipe.seed);
  const weights = recipe.weights ?? recipe.tiles.map(() => 1);
  const image = (k: GroundTileKey) => scene.textures.get(k).getSourceImage() as HTMLImageElement;
  const n = size / TILE;
  for (let ty = 0; ty < n; ty++) {
    for (let tx = 0; tx < n; tx++) ctx.drawImage(image(recipe.tiles[pickWeighted(rng, weights)]), tx * TILE, ty * TILE);
  }
  // Decals wrap round the edges, so the texture still repeats without a seam.
  const area = (size * size) / (512 * 512);
  for (const [decal, per512] of recipe.decals) {
    if (!scene.textures.exists(decal)) continue;
    const src = image(decal);
    for (let i = 0; i < Math.round(per512 * area); i++) {
      const x = rng.int(size);
      const y = rng.int(size);
      for (const ox of [0, -size]) {
        for (const oy of [0, -size]) {
          if (x + ox + src.width > 0 && y + oy + src.height > 0) ctx.drawImage(src, x + ox, y + oy);
        }
      }
    }
  }
  texture.refresh();
  return true;
}

/** Reads a loaded tile's pixels (RGBA, little-endian ABGR words) for per-pixel painting such as the hub's roads. */
export function tilePixels(scene: Phaser.Scene, key: GroundTileKey): Uint32Array | null {
  if (!scene.textures.exists(key)) return null;
  const src = scene.textures.get(key).getSourceImage() as HTMLImageElement;
  const canvas = document.createElement('canvas');
  canvas.width = src.width;
  canvas.height = src.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(src, 0, 0);
  const data = ctx.getImageData(0, 0, src.width, src.height).data;
  return new Uint32Array(data.buffer.slice(0));
}
