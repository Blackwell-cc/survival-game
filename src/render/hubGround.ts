import Phaser from 'phaser';
import { HUB_GROUND, HUB_H, HUB_W, type GroundMat, type GroundShape } from '../data/hub';
import { tilePixels } from './groundTiles';

/**
 * Roads, the plaza and dirt paths over the grass of the hub village, painted pixel by pixel into
 * square chunks so they keep the same crisp pixel look as the sprites. Only chunks that something
 * touches get a texture; the textures stay in memory, so coming back to the village is instant.
 */

const CHUNK = 256;
/** Each chunk texture overlaps its neighbours by 1 px, so smooth filtering never shows a seam between them. */
const SIZE = CHUNK + 2;
const MAT: Record<GroundMat, number> = { dirt: 1, cobble: 2 };

function hash(x: number, y: number, seed: number): number {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function rgba(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  return ((255 << 24) | ((n & 255) << 16) | (n & 0xff00) | ((n >> 16) & 255)) >>> 0;
}

const COBBLE = ['#a8a097', '#b6aea3', '#9b948c', '#aea698'].map(rgba);
const COBBLE_LIGHT = ['#c4bcb0', '#cec6b8', '#b8b0a6', '#c8c0b2'].map(rgba);
const COBBLE_DARK = ['#857d76', '#928a80', '#7e7770', '#8a8278'].map(rgba);
const MORTAR = rgba('#6f6862');
const CURB = rgba('#54504e');
const CURB_LIGHT = rgba('#8c857c');
const DIRT = rgba('#a3824f');
const DIRT_DARK = rgba('#8c6b40');
const DIRT_LIGHT = rgba('#b8975f');
const DIRT_EDGE = rgba('#76593a');
const PEBBLE = rgba('#cfc6b4');

/** Ragged edge for dirt: how far (±px) the border wanders at this spot. */
function wobble(x: number, y: number): number {
  return (hash(x >> 2, y >> 2, 9) - 0.5) * 9;
}

function paintShape(shape: GroundShape, cx: number, cy: number, mat: Uint8Array): void {
  const value = MAT[shape.mat];
  const dirt = shape.mat === 'dirt';
  const fill = (x0: number, y0: number, x1: number, y1: number, inside: (x: number, y: number) => boolean) => {
    const ax = Math.max(cx, Math.floor(x0));
    const ay = Math.max(cy, Math.floor(y0));
    const bx = Math.min(cx + SIZE, Math.ceil(x1));
    const by = Math.min(cy + SIZE, Math.ceil(y1));
    for (let y = ay; y < by; y++) {
      for (let x = ax; x < bx; x++) {
        if (inside(x, y)) mat[(y - cy) * SIZE + (x - cx)] = value;
      }
    }
  };
  const pad = dirt ? 6 : 0;
  if ('line' in shape) {
    const hw = shape.width / 2;
    for (let i = 0; i < shape.line.length - 1; i++) {
      const [ax, ay] = shape.line[i];
      const [bx, by] = shape.line[i + 1];
      const dx = bx - ax;
      const dy = by - ay;
      const len2 = dx * dx + dy * dy || 1;
      fill(Math.min(ax, bx) - hw - pad, Math.min(ay, by) - hw - pad, Math.max(ax, bx) + hw + pad, Math.max(ay, by) + hw + pad, (x, y) => {
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / len2));
        const d = Math.hypot(x - (ax + t * dx), y - (ay + t * dy));
        return d < hw + (dirt ? wobble(x, y) : 0);
      });
    }
  } else if ('circle' in shape) {
    const [ox, oy] = shape.circle;
    const r = shape.r;
    fill(ox - r - pad, oy - r - pad, ox + r + pad, oy + r + pad, (x, y) => Math.hypot(x - ox, y - oy) < r + (dirt ? wobble(x, y) : 0));
  } else {
    const [rx, ry, rw, rh] = shape.rect;
    fill(rx - pad, ry - pad, rx + rw + pad, ry + rh + pad, (x, y) => {
      const w = dirt ? wobble(x, y) : 0;
      return x >= rx - w && x < rx + rw + w && y >= ry - w && y < ry + rh + w;
    });
  }
}

function cobbleColor(x: number, y: number): number {
  const ch = 7;
  const cw = 11;
  const row = Math.floor(y / ch);
  const ox = (row & 1) * 5;
  const col = Math.floor((x + ox) / cw);
  const lx = x + ox - col * cw;
  const ly = y - row * ch;
  if (lx === 0 || ly === 0) return MORTAR;
  if ((lx === 1 || lx === cw - 1) && (ly === 1 || ly === ch - 1)) return MORTAR;
  const tone = Math.floor(hash(col, row, 4) * 4);
  if (ly === 1 || lx === 1) return COBBLE_LIGHT[tone];
  if (ly === ch - 1 || lx === cw - 1) return COBBLE_DARK[tone];
  return COBBLE[tone];
}

function dirtColor(x: number, y: number): number {
  if (hash(x, y, 5) < 0.007) return PEBBLE;
  const h = hash(x >> 1, y >> 1, 6);
  if (h < 0.13) return DIRT_DARK;
  if (h > 0.9) return DIRT_LIGHT;
  return DIRT;
}

/** Codex's dirt and cobble tiles (art task N5) once loaded; the code-drawn colours above are the fallback. */
let tiles: { dirt: Uint32Array[]; cobble: Uint32Array[] } | null = null;

function loadTiles(scene: Phaser.Scene): void {
  if (tiles) return;
  const dirt = [tilePixels(scene, 'tile_dirt_a'), tilePixels(scene, 'tile_dirt_b')];
  const cobble = [tilePixels(scene, 'tile_cobble_a'), tilePixels(scene, 'tile_cobble_b')];
  const ok = (list: (Uint32Array | null)[]): list is Uint32Array[] => list.every((p) => p !== null && p.length === 64 * 64);
  if (ok(dirt) && ok(cobble)) tiles = { dirt, cobble };
}

/** The pixel at world (x, y) of a 64 px tile grid, each cell picking one of the seamless variants. */
function sampleTile(set: Uint32Array[], x: number, y: number, seed: number): number {
  const variant = set[Math.floor(hash(Math.floor(x / 64), Math.floor(y / 64), seed) * set.length)];
  return variant[(y & 63) * 64 + (x & 63)];
}

/** Paints one chunk (with its 1 px border); returns null when nothing touches it. */
function paintChunk(chunkX: number, chunkY: number): Uint32Array | null {
  const cx = chunkX - 1;
  const cy = chunkY - 1;
  const touching = HUB_GROUND.filter((s) => {
    let x0: number, y0: number, x1: number, y1: number;
    if ('line' in s) {
      const xs = s.line.map((p) => p[0]);
      const ys = s.line.map((p) => p[1]);
      x0 = Math.min(...xs) - s.width;
      x1 = Math.max(...xs) + s.width;
      y0 = Math.min(...ys) - s.width;
      y1 = Math.max(...ys) + s.width;
    } else if ('circle' in s) {
      x0 = s.circle[0] - s.r - 8;
      x1 = s.circle[0] + s.r + 8;
      y0 = s.circle[1] - s.r - 8;
      y1 = s.circle[1] + s.r + 8;
    } else {
      x0 = s.rect[0] - 8;
      y0 = s.rect[1] - 8;
      x1 = s.rect[0] + s.rect[2] + 8;
      y1 = s.rect[1] + s.rect[3] + 8;
    }
    return x1 > cx && x0 < cx + SIZE && y1 > cy && y0 < cy + SIZE;
  });
  if (touching.length === 0) return null;
  const mat = new Uint8Array(SIZE * SIZE);
  for (const shape of touching) paintShape(shape, cx, cy, mat);
  const out = new Uint32Array(SIZE * SIZE);
  let any = false;
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= SIZE || y >= SIZE ? -1 : mat[y * SIZE + x]);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const m = mat[y * SIZE + x];
      if (m === 0) continue;
      any = true;
      const wx = cx + x;
      const wy = cy + y;
      // Pixels on the chunk border count their outside neighbours as the same, so chunks join cleanly.
      const up = at(x, y - 1);
      const down = at(x, y + 1);
      const left = at(x - 1, y);
      const right = at(x + 1, y);
      const edge = (n: number) => n !== -1 && n !== m;
      if (m === 2) {
        if (edge(up) || edge(left) || edge(right)) out[y * SIZE + x] = CURB;
        else if (edge(down)) out[y * SIZE + x] = CURB;
        else if (edge(at(x, y + 2))) out[y * SIZE + x] = CURB_LIGHT;
        else out[y * SIZE + x] = tiles ? sampleTile(tiles.cobble, wx, wy, 4) : cobbleColor(wx, wy);
      } else {
        // Dirt under cobbles has no edge of its own.
        const dEdge = (n: number) => n === 0;
        out[y * SIZE + x] = dEdge(up) || dEdge(down) || dEdge(left) || dEdge(right) ? DIRT_EDGE : tiles ? sampleTile(tiles.dirt, wx, wy, 6) : dirtColor(wx, wy);
      }
    }
  }
  return any ? out : null;
}

/** Adds the ground chunks to the scene (making their textures the first time). Returns the images. */
export function addHubGround(scene: Phaser.Scene, depth: number): Phaser.GameObjects.Image[] {
  const images: Phaser.GameObjects.Image[] = [];
  loadTiles(scene);
  for (let cy = 0; cy < HUB_H; cy += CHUNK) {
    for (let cx = 0; cx < HUB_W; cx += CHUNK) {
      const key = `hub-ground-${cx}-${cy}`;
      const empty = `${key}-none`;
      if (scene.registry.get(empty)) continue;
      if (!scene.textures.exists(key)) {
        const pixels = paintChunk(cx, cy);
        if (!pixels) {
          scene.registry.set(empty, true);
          continue;
        }
        const texture = scene.textures.createCanvas(key, SIZE, SIZE);
        if (!texture) continue;
        const image = new ImageData(SIZE, SIZE);
        image.data.set(new Uint8Array(pixels.buffer));
        texture.getContext().putImageData(image, 0, 0);
        texture.refresh();
      }
      images.push(scene.add.image(cx - 1, cy - 1, key).setOrigin(0, 0).setDepth(depth));
    }
  }
  return images;
}
