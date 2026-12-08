import Phaser from 'phaser';
import { TOWN_H, TOWN_W, type Pt } from '../data/town';
import { CENTRE_ART, CENTRE_PIECES, FEATHER } from '../data/townCentre';
import { CENTRE_OUTLINE, LAWN_OUTLINES, centreDepth, inPoly } from '../sim/town';

/**
 * Draws the rebuilt town centre (src/data/townCentre.ts) over the v4 plate: one ground canvas at the art's own 2 px per
 * world unit (cobble, lawns with leafy edges and tufts, the plaza ring and star, the guild stairs), faded into the plate
 * at its edge, and the standing pieces sorted by their feet like everyone else.
 *
 * Codex's art reserves pure black (#000000) for floor shadows the code draws see-through (pilot manifest
 * shadowRuntimeOpacity 0.22), so each piece's black pixels get that opacity here.
 */

const DIR = 'assets/town5/';
const key = (file: string) => `town5-${file}`;
/** Native px per world unit. */
const DENSITY = 2;
const SHADOW_ALPHA = Math.round(0.22 * 255);

const COBBLE = ['tile_town5_cobble_a', 'tile_town5_cobble_b'];
const GRASS = ['tile_town5_grass_a', 'tile_town5_grass_b'];
const FRINGE = ['tile_town5_grass_fringe_a', 'tile_town5_grass_fringe_b', 'tile_town5_grass_fringe_c'];
const TUFTS = ['tile_town5_grass_tuft_a', 'tile_town5_grass_tuft_b', 'tile_town5_grass_tuft_c', 'tile_town5_grass_tuft_d'];
/** Tiles are 128 native px = 64 world units. */
const TILE = 64;
/** Fringe strips (256×80 native): solid grass in rows 0–52, leaves to row 74. Row 46 sits on the lawn's outline. */
const FRINGE_EDGE_ROW = 46;
/** World units between fringe strips along an outline (strips are 128 long, so they overlap well round curves). */
const FRINGE_STEP = 84;

export function preloadTownCentre(scene: Phaser.Scene): void {
  const files = new Set<string>([...COBBLE, ...GRASS, ...FRINGE, ...TUFTS, ...Object.values(CENTRE_ART).map((a) => a.file)]);
  for (const file of files) if (!scene.textures.exists(key(file))) scene.load.image(key(file), `${DIR}${file}.png`);
}

/** Small deterministic noise so the town looks the same every visit (and for every player online). */
function hash(a: number, b: number, c = 0): number {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function source(scene: Phaser.Scene, file: string): HTMLImageElement | HTMLCanvasElement {
  return scene.textures.get(key(file)).getSourceImage() as HTMLImageElement | HTMLCanvasElement;
}

/** A copy of a piece with its pure-black shadow pixels made see-through. */
function shadowed(scene: Phaser.Scene, file: string): HTMLCanvasElement {
  const img = source(scene, file);
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = data.data;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 0 && d[i] === 0 && d[i + 1] === 0 && d[i + 2] === 0) d[i + 3] = SHADOW_ALPHA;
  ctx.putImageData(data, 0, 0);
  return canvas;
}

/** The ground canvas's extent in world units (the centre's outline, kept inside the town). */
function groundBounds(): [x: number, y: number, w: number, h: number] {
  const xs = CENTRE_OUTLINE.map((p) => p[0]);
  const ys = CENTRE_OUTLINE.map((p) => p[1]);
  const x1 = Math.max(0, Math.floor(Math.min(...xs) / TILE) * TILE);
  const y1 = Math.max(0, Math.floor(Math.min(...ys) / TILE) * TILE);
  const x2 = Math.min(TOWN_W, Math.ceil(Math.max(...xs)));
  const y2 = Math.min(TOWN_H, Math.ceil(Math.max(...ys)));
  return [x1, y1, x2 - x1, y2 - y1];
}

/** World units per cell of the fade mask. */
const MASK_CELL = 4;
let coverGrid: { x: number; y: number; cols: number; rows: number; a: Float32Array } | null = null;

/** How much (0..1) the new ground covers the v4 plate here: 1 well inside the centre, fading to 0 at its outline. */
export function centreCover(wx: number, wy: number): number {
  if (!coverGrid) {
    const [x, y, w, h] = groundBounds();
    const cols = Math.ceil(w / MASK_CELL) + 1;
    const rows = Math.ceil(h / MASK_CELL) + 1;
    const a = new Float32Array(cols * rows);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const t = Math.min(1, centreDepth(x + c * MASK_CELL, y + r * MASK_CELL) / FEATHER);
        a[r * cols + c] = t * t * (3 - 2 * t);
      }
    }
    coverGrid = { x, y, cols, rows, a };
  }
  const g = coverGrid;
  const fx = (wx - g.x) / MASK_CELL;
  const fy = (wy - g.y) / MASK_CELL;
  if (fx < 0 || fy < 0 || fx >= g.cols - 1 || fy >= g.rows - 1) return 0;
  const c = Math.floor(fx);
  const r = Math.floor(fy);
  const u = fx - c;
  const v = fy - r;
  const at = (cc: number, rr: number) => g.a[rr * g.cols + cc];
  return (at(c, r) * (1 - u) + at(c + 1, r) * u) * (1 - v) + (at(c, r + 1) * (1 - u) + at(c + 1, r + 1) * u) * v;
}

/** Fills the canvas (or the current clip) with 64-unit tiles picked per cell, in world phase. */
function tileFill(ctx: CanvasRenderingContext2D, scene: Phaser.Scene, files: string[], bx: number, by: number, x1: number, y1: number, x2: number, y2: number, salt: number): void {
  for (let ty = Math.floor(y1 / TILE) * TILE; ty < y2; ty += TILE) {
    for (let tx = Math.floor(x1 / TILE) * TILE; tx < x2; tx += TILE) {
      const file = files[Math.floor(hash(tx / TILE, ty / TILE, salt) * files.length)];
      ctx.drawImage(source(scene, file), (tx - bx) * DENSITY, (ty - by) * DENSITY);
    }
  }
}

function tracePath(ctx: CanvasRenderingContext2D, outline: readonly Pt[], bx: number, by: number): void {
  ctx.beginPath();
  outline.forEach(([x, y], i) => (i === 0 ? ctx.moveTo((x - bx) * DENSITY, (y - by) * DENSITY) : ctx.lineTo((x - bx) * DENSITY, (y - by) * DENSITY)));
  ctx.closePath();
}

/** Points every `step` world units along a closed outline, with the way along it there. */
function walkOutline(outline: readonly Pt[], step: number, phase: number): { at: Pt; along: Pt }[] {
  const out: { at: Pt; along: Pt }[] = [];
  let carry = phase;
  for (let i = 0; i < outline.length; i++) {
    const [ax, ay] = outline[i];
    const [bx, by] = outline[(i + 1) % outline.length];
    const len = Math.hypot(bx - ax, by - ay);
    if (len === 0) continue;
    const ux = (bx - ax) / len;
    const uy = (by - ay) / len;
    let d = carry;
    while (d < len) {
      out.push({ at: [ax + ux * d, ay + uy * d], along: [ux, uy] });
      d += step;
    }
    carry = d - len;
  }
  return out;
}

/** Builds the ground (once per scene) and stands the pieces up. `groundDepth` sits just above the v4 plate. */
export function addTownCentre(scene: Phaser.Scene, groundDepth: number): void {
  const [bx, by, bw, bh] = groundBounds();
  const groundKey = 'town5-ground';
  if (!scene.textures.exists(groundKey)) {
    const texture = scene.textures.createCanvas(groundKey, bw * DENSITY, bh * DENSITY);
    if (texture) {
      paintGround(scene, texture.getContext(), bx, by, bw, bh);
      texture.refresh();
      texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    }
  }
  scene.add.image(bx, by, groundKey).setOrigin(0, 0).setScale(1 / DENSITY).setDepth(groundDepth);

  for (const piece of CENTRE_PIECES) {
    const art = CENTRE_ART[piece.id];
    if (art.flat) continue;
    const texKey = `${key(art.file)}-shadowed`;
    if (!scene.textures.exists(texKey)) {
      const added = scene.textures.addCanvas(texKey, shadowed(scene, art.file));
      added?.setFilter(Phaser.Textures.FilterMode.LINEAR);
    }
    const frame = scene.textures.get(texKey).get();
    const flip = piece.flip ?? false;
    const ox = art.origin[0] / frame.width;
    scene.add
      .image(piece.at[0], piece.at[1], texKey)
      .setOrigin(flip ? 1 - ox : ox, art.origin[1] / frame.height)
      .setScale(1 / DENSITY)
      .setFlipX(flip)
      .setDepth(piece.at[1]);
  }
}

function paintGround(scene: Phaser.Scene, ctx: CanvasRenderingContext2D, bx: number, by: number, bw: number, bh: number): void {
  ctx.imageSmoothingEnabled = false;
  // 1. Cobble everywhere.
  tileFill(ctx, scene, COBBLE, bx, by, bx, by, bx + bw, by + bh, 1);

  // 2. Leafy grass edges, then the lawns' grass over their inner half, so only the leaves show past each outline and
  //    the grass inside is in one continuous world phase.
  LAWN_OUTLINES.forEach((outline, li) => {
    const strips = walkOutline(outline, FRINGE_STEP, hash(li, 7) * FRINGE_STEP);
    strips.forEach(({ at, along }, si) => {
      // The outward side: whichever normal leaves the lawn.
      let nx = along[1];
      let ny = -along[0];
      if (inPoly(outline, at[0] + nx * 4, at[1] + ny * 4)) {
        nx = -nx;
        ny = -ny;
      }
      if (centreDepth(at[0], at[1]) <= 0 && centreDepth(at[0] - nx * 30, at[1] - ny * 30) <= 0) return;
      const file = FRINGE[Math.floor(hash(li, si, 3) * FRINGE.length)];
      const img = source(scene, file);
      ctx.save();
      ctx.translate((at[0] - bx) * DENSITY, (at[1] - by) * DENSITY);
      // Strip x runs along the outline, strip y points out of the lawn.
      ctx.transform(along[0], along[1], nx, ny, 0, 0);
      if (hash(li, si, 5) < 0.5) ctx.scale(-1, 1);
      ctx.drawImage(img, -img.width / 2, -FRINGE_EDGE_ROW);
      ctx.restore();
    });
  });
  LAWN_OUTLINES.forEach((outline, li) => {
    const xs = outline.map((p) => p[0]);
    const ys = outline.map((p) => p[1]);
    ctx.save();
    tracePath(ctx, outline, bx, by);
    ctx.clip();
    tileFill(ctx, scene, GRASS, bx, by, Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), 11 + li);
    ctx.restore();
  });

  // 3. Tufts: along each lawn's edge (on both sides of it) and a few out on the lawn.
  const tuft = (x: number, y: number, n: number) => {
    const img = source(scene, TUFTS[Math.floor(hash(n, 17) * TUFTS.length)]);
    ctx.save();
    ctx.translate((x - bx) * DENSITY, (y - by) * DENSITY);
    ctx.rotate(Math.floor(hash(n, 19) * 4) * (Math.PI / 2));
    ctx.drawImage(img, -img.width / 2, -img.height / 2);
    ctx.restore();
  };
  LAWN_OUTLINES.forEach((outline, li) => {
    walkOutline(outline, 58, hash(li, 23) * 58).forEach(({ at, along }, i) => {
      if (hash(li, i, 29) > 0.75) return;
      let nx = along[1];
      let ny = -along[0];
      if (inPoly(outline, at[0] + nx * 4, at[1] + ny * 4)) {
        nx = -nx;
        ny = -ny;
      }
      const out = -14 + hash(li, i, 31) * 34;
      tuft(at[0] + nx * out + along[0] * (hash(li, i, 37) - 0.5) * 30, at[1] + ny * out, li * 1000 + i);
    });
    const xs = outline.map((p) => p[0]);
    const ys = outline.map((p) => p[1]);
    for (let i = 0; i < 40; i++) {
      const x = Math.min(...xs) + hash(li, i, 41) * (Math.max(...xs) - Math.min(...xs));
      const y = Math.min(...ys) + hash(li, i, 43) * (Math.max(...ys) - Math.min(...ys));
      if (inPoly(outline, x, y) && hash(li, i, 47) < 0.45) tuft(x, y, li * 1000 + 500 + i);
    }
  });

  // 4. Flat pieces painted into the ground: plaza ring and star, the guild stairs.
  for (const piece of CENTRE_PIECES) {
    const art = CENTRE_ART[piece.id];
    if (!art.flat) continue;
    const img = shadowed(scene, art.file);
    ctx.drawImage(img, Math.round((piece.at[0] - bx) * DENSITY - art.origin[0]), Math.round((piece.at[1] - by) * DENSITY - art.origin[1]));
  }

  // 5. Fade the edge into the v4 plate.
  const cols = Math.ceil(bw / MASK_CELL) + 1;
  const rows = Math.ceil(bh / MASK_CELL) + 1;
  const mask = document.createElement('canvas');
  mask.width = cols;
  mask.height = rows;
  const mctx = mask.getContext('2d');
  if (!mctx) return;
  const m = mctx.createImageData(cols, rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = (r * cols + c) * 4;
      m.data[i] = m.data[i + 1] = m.data[i + 2] = 255;
      m.data[i + 3] = Math.round(centreCover(bx + c * MASK_CELL, by + r * MASK_CELL) * 255);
    }
  }
  mctx.putImageData(m, 0, 0);
  ctx.save();
  ctx.globalCompositeOperation = 'destination-in';
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(mask, 0, 0, cols, rows, 0, 0, cols * MASK_CELL * DENSITY, rows * MASK_CELL * DENSITY);
  ctx.restore();
}

