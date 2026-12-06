#!/usr/bin/env node
/**
 * Turns raw AI images (art/incoming/) into clean pixel art (public/assets/).
 *
 * AI "pixel art" comes out large, with fuzzy blocks that don't follow the grid we asked for, leftover
 * background specks, a light sticker border and far too many colors. For each image this script:
 *   1. removes the background (keeps real transparency, or keys out a flat corner color such as #FF00FF),
 *   2. strips the light sticker border and drops stray specks,
 *   3. shrinks the sprite to the size from docs/01-art-bible.md (e.g. in-game hero 44 px tall), taking the
 *      most common color in each block so fuzzy edges don't leak in,
 *   4. redraws a 1 px dark outline in a dark shade of each edge color,
 *   5. cuts the palette down to a few colors (median cut),
 *   6. places the sprite bottom-centered (feet on the ground) on a fixed square canvas.
 *
 * Sprite sheets (names ending in _2f.png, _4f.png ...) are already pixel-exact square frames in one row,
 * drawn to docs/01-art-bible.md: 64×64 for heroes, 48×48 small monsters, 96×96 large monsters,
 * 128×128 props with damage states (defend cores) and 160×160 bosses. They are checked for size and
 * copied as they are.
 *
 * Images that are an exact whole-number blow-up of a pixel grid (e.g. a 128×128 prop drawn at ×8 as
 * 1024×1024, or a 192×192 showcase at ×5) are shrunk back to their grid without any other change.
 * Props (prop_*) must be exact grids; their grid size is the prop's canvas (art/prompts/04-*.md).
 *
 * Skill icons (icon_skill_*) are painted, not pixel art, and already include their rounded frame. They
 * are shrunk smoothly to ICON_SKILL_SIZE px and the game draws them with smooth filtering.
 *
 * Plain Node 20+ with no dependencies, so it runs the same on every machine and in Codex.
 *
 * Usage:
 *   npm run art                                      every PNG in art/incoming/
 *   npm run art -- art/incoming/mon_slime_green.png  one file
 *   npm run art -- --size=48 --canvas=64 file.png    override the size rules below
 *   other options: --fit=height|longest  --colors=N  --in=DIR  --out=DIR  --min-grid=N (thin exact grids)
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

/**
 * Size rules per file-name pattern; first match wins. `size` is the sprite's height (fit: 'height')
 * or its longest side (fit: 'longest') in game pixels. Keep in sync with docs/01-art-bible.md.
 */
const RULES = [
  { test: /_showcase\.png$/i, canvas: 192, fit: 'height', size: 176, colors: 32 },
  { test: /_ingame\.png$/i, canvas: 80, fit: 'height', size: 64, colors: 24 },
  { test: /^boss_/i, canvas: 160, fit: 'longest', size: 144, colors: 24 },
  { test: /^mon_/i, canvas: 48, fit: 'longest', size: 36, colors: 16 },
  // Passive and in-run item icons (X3): one pixel symbol, no frame.
  { test: /^icon_/i, canvas: 32, fit: 'longest', size: 28, colors: 16 },
];
/** Painted skill icons: shrunk smoothly to this many px square (the HUD shows them at about 40–80 px). */
const ICON_SKILL = /^icon_skill_/i;
const ICON_SKILL_SIZE = 96;
/** Exact pixel grids are detected down to this many px on the short side. */
const MIN_GRID = 16;
/**
 * Thin pieces whose short side is under MIN_GRID: with the usual minimum the script would find a block
 * half the real size and return a grid twice too big. `--min-grid=N` does the same for any file.
 */
const THIN_GRIDS = {
  'ui_bar_frame.png': 8, // X9's bar is 48×8
  'prop_hub_wall_post.png': 14, // N1b's wall post is 14×56
  // N37 HUD kit (art/prompts/47-ui-hud-kit.md): short side 6–14 px
  'ui_bar_fill_hp.png': 6, // 8×6
  'ui_bar_fill_exp.png': 6,
  'ui_bar_fill_mp.png': 6,
  'ui_bar_track.png': 8, // 32×8
  'ui_slider_track.png': 8, // 32×8
  'ui_pill.png': 12, // 32×12
  'ui_toggle_off.png': 12, // 24×12
  'ui_toggle_on.png': 12,
  'ui_slider_knob.png': 12, // 12×14
  'ui_check_off.png': 12, // 12×12
  'ui_check_on.png': 12,
  'ui_plus.png': 12, // N39 (art/prompts/49-ui-select-chests.md) 12×12
};
/** Sprite sheets: frame count in the name, frames are squares of one of SHEET_CELLS px in one row. */
const SHEET = /_(\d+)f\.png$/i;
// 384: the prologue dragon (N54 boss contract, single-density cell drawn at scale 1).
const SHEET_CELLS = [48, 64, 96, 128, 160, 192, 256, 384];
const ALPHA_CUTOFF = 128; // below this a pixel counts as transparent (removes faint halo specks)
const KEY_TOLERANCE = 60; // how far from the background color a pixel may be and still be keyed out
const MIN_SPECK_SHARE = 0.0005; // solid areas smaller than this share of the main body are specks
const OUTLINE_SHADE = 0.4; // outline = edge color times this
const OUTLINE_MAX_LUMA = 70; // edge pixels darker than this already count as outline
const DETAIL_MAX_LUMA = 90; // pixels darker than this are "details" (eyes, outlines) when shrinking
const DETAIL_SHARE = 0.25; // a block keeps its dark detail if at least this share of it is dark

function main() {
  const opts = { in: 'art/incoming', out: 'public/assets', canvas: 0, size: 0, fit: '', colors: 0, 'min-grid': 0 };
  let files = [];
  for (const arg of process.argv.slice(2)) {
    const flag = arg.match(/^--([\w-]+)=(.*)$/);
    if (!flag) files.push(arg);
    else if (flag[1] in opts) opts[flag[1]] = typeof opts[flag[1]] === 'number' ? Number(flag[2]) : flag[2];
    else fail(`unknown option --${flag[1]}`);
  }
  if (files.length === 0) {
    if (!fs.existsSync(opts.in)) fail(`input folder not found: ${opts.in}`);
    files = fs
      .readdirSync(opts.in)
      .filter((name) => name.toLowerCase().endsWith('.png'))
      .map((name) => path.join(opts.in, name));
  }
  if (files.length === 0) fail(`no PNG files in ${opts.in}`);
  fs.mkdirSync(opts.out, { recursive: true });

  let failed = 0;
  for (const file of files) {
    const name = path.basename(file);
    try {
      const sheet = name.match(SHEET);
      if (sheet) {
        console.log(`COPY ${name}: ${copySheet(file, path.join(opts.out, name), Number(sheet[1]))}`);
        continue;
      }
      if (ICON_SKILL.test(name)) {
        const icon = smoothIcon(readPng(file), ICON_SKILL_SIZE);
        writePng(path.join(opts.out, name), icon.width, icon.height, icon.rgba);
        console.log(`OK   ${name}: ${icon.report}`);
        continue;
      }
      const img = readPng(file);
      const minGrid = opts['min-grid'] || THIN_GRIDS[name] || MIN_GRID;
      const grid = opts.size || opts.canvas ? null : exactGrid(img, minGrid);
      if (grid) {
        writePng(path.join(opts.out, name), grid.width, grid.height, grid.rgba);
        console.log(`OK   ${name}: ${img.width}x${img.height} is an exact x${grid.factor} pixel grid -> ${grid.width}x${grid.height}, unchanged otherwise`);
        continue;
      }
      if (/^prop_/i.test(name)) throw new Error('props must be an exact whole-number blow-up of their pixel grid (see art/prompts/04-slime-field-props.md)');
      if (/^ui_/i.test(name)) throw new Error('ui_ images must be an exact whole-number blow-up of their pixel grid (see art/prompts/07-logo-emblems.md)');
      const base = RULES.find((r) => r.test.test(name)) ?? {};
      const rule = {
        canvas: opts.canvas || base.canvas,
        size: opts.size || base.size,
        fit: opts.fit || base.fit || 'longest',
        colors: opts.colors || base.colors || 16,
      };
      if (!rule.canvas || !rule.size) throw new Error('no size rule matches this file name; pass --canvas=N --size=N');
      const result = convert(img, rule);
      writePng(path.join(opts.out, name), result.size, result.size, result.rgba);
      console.log(`OK   ${name}: ${result.report}`);
      for (const warning of result.warnings) console.log(`     warning: ${warning}`);
    } catch (error) {
      failed++;
      console.error(`FAIL ${name}: ${error instanceof Error ? error.message : error}`);
    }
  }
  console.log(`\n${files.length - failed} converted, ${failed} failed -> ${opts.out}`);
  process.exitCode = failed ? 1 : 0;
}

/** Copies a sprite sheet unchanged after checking it is one row of square frames of an allowed size. */
function copySheet(file, outFile, frames) {
  const buf = fs.readFileSync(file);
  if (buf.length < 24 || buf.readUInt32BE(0) !== 0x89504e47) throw new Error('not a PNG file');
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  const cell = height;
  if (!SHEET_CELLS.includes(cell) || width !== frames * cell) {
    const sizes = SHEET_CELLS.map((c) => `${frames * c}x${c}`).join(', ');
    throw new Error(`sheet must be ${frames} square frames in one row (${sizes}), got ${width}x${height}`);
  }
  fs.copyFileSync(file, outFile);
  return `${frames} frames of ${cell}x${cell}, copied unchanged`;
}

function fail(message) {
  console.error(message);
  process.exit(1);
}

// ---------------------------------------------------------------- conversion

function convert(img, rule) {
  const warnings = [];
  const background = removeBackground(img);
  const rim = stripLightRim(img);
  const specks = removeSpecks(img);
  const box = solidBounds(img);
  if (!box) throw new Error('nothing left after removing the background');

  const cell = (rule.fit === 'height' ? box.h : Math.max(box.w, box.h)) / rule.size;
  if (cell < 1) warnings.push('source is smaller than the target size; upscaling blurs nothing but adds no detail');
  const cells = sampleCells(img, box, cell);
  addOutline(cells);
  const colorCount = quantize(cells.rgba, rule.colors);
  const placed = placeOnCanvas(cells, rule.canvas);
  if (placed.size > rule.canvas) warnings.push(`sprite is bigger than the ${rule.canvas}px canvas; canvas grown to ${placed.size}px`);

  const cleaned = [rim && `${rim} border px`, specks && `${specks} speck px`].filter(Boolean).join(', ');
  const report =
    `${img.width}x${img.height} (${background}${cleaned ? `, removed ${cleaned}` : ''}) -> ` +
    `sprite ${placed.box.w}x${placed.box.h} on ${placed.size}x${placed.size}, ${colorCount} colors`;
  return { size: placed.size, rgba: placed.rgba, report, warnings };
}

const solid = (rgba, i) => rgba[i * 4 + 3] >= ALPHA_CUTOFF;
const luma = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;

/** Uses the PNG's own transparency if it has any; otherwise keys out the flat corner color. */
function removeBackground(img) {
  const { width: w, height: h, rgba } = img;
  for (let i = 3; i < rgba.length; i += 4) if (rgba[i] < 255) return 'transparent';

  const corners = [0, w - 1, (h - 1) * w, h * w - 1];
  const bg = [rgba[0], rgba[1], rgba[2]];
  if (!corners.every((i) => distanceTo(rgba, i, bg) < 30)) {
    throw new Error('no transparency and the corners are not one flat color; export on a transparent or #FF00FF background');
  }
  // Flood-fill from the edges so a background-colored detail inside the sprite survives.
  const seen = new Uint8Array(w * h);
  const stack = [];
  for (let x = 0; x < w; x++) stack.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) stack.push(y * w, y * w + w - 1);
  while (stack.length) {
    const i = stack.pop();
    if (seen[i]) continue;
    seen[i] = 1;
    if (distanceTo(rgba, i, bg) > KEY_TOLERANCE) continue;
    rgba[i * 4 + 3] = 0;
    for (const j of neighbours(i, w, h)) if (!seen[j]) stack.push(j);
  }
  return `keyed out #${bg.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

function distanceTo(rgba, i, [r, g, b]) {
  const dr = rgba[i * 4] - r, dg = rgba[i * 4 + 1] - g, db = rgba[i * 4 + 2] - b;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

/** 4-connected neighbour indexes of pixel i. */
function neighbours(i, w, h) {
  const x = i % w;
  const out = [];
  if (x > 0) out.push(i - 1);
  if (x < w - 1) out.push(i + 1);
  if (i >= w) out.push(i - w);
  if (i < (h - 1) * w) out.push(i + w);
  return out;
}

/**
 * Removes a light, low-color border hugging the outside of the sprite (the AI "sticker" edge). It only
 * eats inward from the transparent side and stops at the dark outline, so light details inside survive.
 * The bright rim the art bible wants around the player is drawn by the game instead.
 */
function stripLightRim(img) {
  const { width: w, height: h, rgba } = img;
  const maxDepth = Math.ceil(Math.max(w, h) * 0.016);
  const isLight = (i) => {
    if (!solid(rgba, i)) return false;
    const r = rgba[i * 4], g = rgba[i * 4 + 1], b = rgba[i * 4 + 2];
    return luma(r, g, b) > 185 && Math.max(r, g, b) - Math.min(r, g, b) < 70;
  };
  const depth = new Uint16Array(w * h);
  let queue = [];
  for (let i = 0; i < w * h; i++) {
    if (isLight(i) && neighbours(i, w, h).some((j) => !solid(rgba, j))) {
      depth[i] = 1;
      queue.push(i);
    }
  }
  let removed = 0;
  while (queue.length) {
    const next = [];
    for (const i of queue) {
      rgba[i * 4 + 3] = 0;
      removed++;
      if (depth[i] >= maxDepth) continue;
      for (const j of neighbours(i, w, h)) {
        if (!depth[j] && isLight(j)) {
          depth[j] = depth[i] + 1;
          next.push(j);
        }
      }
    }
    queue = next;
  }
  return removed;
}

/** Clears solid areas much smaller than the main body (leftover background specks). */
function removeSpecks(img) {
  const { width: w, height: h, rgba } = img;
  const label = new Int32Array(w * h).fill(-1);
  const areas = [];
  for (let start = 0; start < w * h; start++) {
    if (label[start] !== -1 || !solid(rgba, start)) continue;
    const id = areas.length;
    const stack = [start];
    label[start] = id;
    let area = 0;
    while (stack.length) {
      const i = stack.pop();
      area++;
      for (const j of neighbours(i, w, h)) {
        if (label[j] === -1 && solid(rgba, j)) {
          label[j] = id;
          stack.push(j);
        }
      }
    }
    areas.push(area);
  }
  const minArea = Math.max(16, Math.max(0, ...areas) * MIN_SPECK_SHARE);
  let removed = 0;
  for (let i = 0; i < w * h; i++) {
    if (label[i] !== -1 && areas[label[i]] < minArea) {
      rgba[i * 4 + 3] = 0;
      removed++;
    }
  }
  return removed;
}

function solidBounds({ width: w, height: h, rgba }) {
  let minX = w, minY = h, maxX = -1, maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!solid(rgba, y * w + x)) continue;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  return maxX < 0 ? null : { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
}

/**
 * One output pixel per `cell`-sized block of the sprite's bounding box: transparent if most of the
 * block's middle is, otherwise the block's most common color. Exception: if a good share of the block
 * is dark (eyes, outlines, belts), the most common dark color wins, so small sprites keep their details.
 */
function sampleCells(img, box, cell) {
  const { width: w, rgba } = img;
  const gw = Math.max(1, Math.round(box.w / cell));
  const gh = Math.max(1, Math.round(box.h / cell));
  const sx = box.w / gw, sy = box.h / gh; // exact block size so the grid covers the box edge to edge
  const out = new Uint8Array(gw * gh * 4);
  for (let gy = 0; gy < gh; gy++) {
    const y0 = Math.floor(box.y + (gy + 0.15) * sy);
    const y1 = Math.max(y0 + 1, Math.ceil(box.y + (gy + 0.85) * sy));
    for (let gx = 0; gx < gw; gx++) {
      const x0 = Math.floor(box.x + (gx + 0.15) * sx);
      const x1 = Math.max(x0 + 1, Math.ceil(box.x + (gx + 0.85) * sx));
      const bins = new Map();
      let total = 0, count = 0, dark = 0;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const i = y * w + x;
          total++;
          if (!solid(rgba, i)) continue;
          count++;
          const r = rgba[i * 4], g = rgba[i * 4 + 1], b = rgba[i * 4 + 2];
          const isDark = luma(r, g, b) < DETAIL_MAX_LUMA;
          if (isDark) dark++;
          const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
          const bin = bins.get(key) ?? { n: 0, r: 0, g: 0, b: 0, dark: isDark };
          bin.n++;
          bin.r += r;
          bin.g += g;
          bin.b += b;
          bins.set(key, bin);
        }
      }
      if (count * 2.5 < total) continue; // keep blocks that are at least 40% solid, so thin parts survive
      const keepDark = dark >= count * DETAIL_SHARE;
      let top = null;
      for (const bin of bins.values()) if ((!keepDark || bin.dark) && (!top || bin.n > top.n)) top = bin;
      // A bin is tagged by its first pixel, so a dark block can end up with no dark-tagged bin.
      if (!top) for (const bin of bins.values()) if (!top || bin.n > top.n) top = bin;
      const o = (gy * gw + gx) * 4;
      out[o] = Math.round(top.r / top.n);
      out[o + 1] = Math.round(top.g / top.n);
      out[o + 2] = Math.round(top.b / top.n);
      out[o + 3] = 255;
    }
  }
  return { w: gw, h: gh, rgba: out };
}

/** Makes every edge pixel a dark shade of its own color: the 1 px outline from the art bible. */
function addOutline(cells) {
  const { w, h, rgba } = cells;
  const edges = [];
  for (let i = 0; i < w * h; i++) {
    if (rgba[i * 4 + 3] === 0) continue;
    const x = i % w, y = Math.floor(i / w);
    const open = x === 0 || x === w - 1 || y === 0 || y === h - 1 || neighbours(i, w, h).some((j) => rgba[j * 4 + 3] === 0);
    if (open && luma(rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]) > OUTLINE_MAX_LUMA) edges.push(i);
  }
  for (const i of edges) for (let c = 0; c < 3; c++) rgba[i * 4 + c] = Math.round(rgba[i * 4 + c] * OUTLINE_SHADE);
}

/** Median cut down to `maxColors`, then maps every pixel to its nearest palette color. */
function quantize(rgba, maxColors) {
  const counts = new Map();
  for (let i = 0; i < rgba.length; i += 4) {
    if (rgba[i + 3] === 0) continue;
    const key = (rgba[i] << 16) | (rgba[i + 1] << 8) | rgba[i + 2];
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  if (counts.size <= maxColors) return counts.size;

  const channel = (key, c) => (key >> (16 - c * 8)) & 0xff;
  const boxes = [[...counts.entries()]];
  while (boxes.length < maxColors) {
    let pick = -1, pickChannel = 0, pickPriority = -1;
    boxes.forEach((box, b) => {
      if (box.length < 2) return;
      const pixels = box.reduce((sum, [, n]) => sum + n, 0);
      for (let c = 0; c < 3; c++) {
        let lo = 255, hi = 0;
        for (const [key] of box) {
          const v = channel(key, c);
          if (v < lo) lo = v;
          if (v > hi) hi = v;
        }
        const priority = (hi - lo) * Math.sqrt(pixels);
        if (priority > pickPriority) [pick, pickChannel, pickPriority] = [b, c, priority];
      }
    });
    if (pick < 0) break;
    const box = boxes[pick].sort((a, b) => channel(a[0], pickChannel) - channel(b[0], pickChannel));
    const half = box.reduce((sum, [, n]) => sum + n, 0) / 2;
    let cut = 1;
    for (let k = 0, seen = 0; k < box.length - 1; k++) {
      seen += box[k][1];
      cut = k + 1;
      if (seen >= half) break;
    }
    boxes.splice(pick, 1, box.slice(0, cut), box.slice(cut));
  }

  const palette = boxes.map((box) => {
    let n = 0, r = 0, g = 0, b = 0;
    for (const [key, count] of box) {
      n += count;
      r += channel(key, 0) * count;
      g += channel(key, 1) * count;
      b += channel(key, 2) * count;
    }
    return [Math.round(r / n), Math.round(g / n), Math.round(b / n)];
  });
  const nearest = new Map();
  for (let i = 0; i < rgba.length; i += 4) {
    if (rgba[i + 3] === 0) continue;
    const key = (rgba[i] << 16) | (rgba[i + 1] << 8) | rgba[i + 2];
    let color = nearest.get(key);
    if (!color) {
      let bestDistance = Infinity;
      for (const p of palette) {
        const d = (p[0] - rgba[i]) ** 2 + (p[1] - rgba[i + 1]) ** 2 + (p[2] - rgba[i + 2]) ** 2;
        if (d < bestDistance) [bestDistance, color] = [d, p];
      }
      nearest.set(key, color);
    }
    [rgba[i], rgba[i + 1], rgba[i + 2]] = color;
  }
  return palette.length;
}

/** Puts the sprite bottom-centered (feet on the ground) on a square canvas. */
function placeOnCanvas(cells, canvas) {
  const { w, h, rgba } = cells;
  const margin = Math.max(1, Math.round(canvas / 32));
  const size = Math.max(canvas, w + 2, h + margin + 1);
  const out = new Uint8Array(size * size * 4);
  const dx = Math.floor((size - w) / 2);
  const dy = size - margin - h;
  for (let y = 0; y < h; y++) out.set(rgba.subarray(y * w * 4, (y + 1) * w * 4), ((y + dy) * size + dx) * 4);
  return { box: { w, h }, size, rgba: out };
}

// ---------------------------------------------------------------- exact grids and painted icons

/**
 * If the image is a pixel grid blown up by a whole number (every k×k block one color), returns the grid
 * at 1:1. Tries the biggest block size first, so a ×8 image is not mistaken for a ×4 one.
 */
function exactGrid(img, minGrid = MIN_GRID) {
  const { width: w, height: h, rgba } = img;
  const px = new Uint32Array(rgba.buffer, rgba.byteOffset, w * h);
  const same = (a, b) => px[a] === px[b] || (rgba[a * 4 + 3] === 0 && rgba[b * 4 + 3] === 0);
  for (let k = Math.floor(Math.min(w, h) / minGrid); k >= 2; k--) {
    if (w % k || h % k) continue;
    let uniform = true;
    for (let y = 0; y < h && uniform; y++) {
      const top = (y - (y % k)) * w;
      for (let x = 0; x < w; x++) {
        if (!same(y * w + x, top + x - (x % k))) { uniform = false; break; }
      }
    }
    if (!uniform) continue;
    const gw = w / k, gh = h / k;
    const out = new Uint8Array(gw * gh * 4);
    for (let y = 0; y < gh; y++) {
      for (let x = 0; x < gw; x++) out.set(rgba.subarray((y * k * w + x * k) * 4, (y * k * w + x * k) * 4 + 4), (y * gw + x) * 4);
    }
    return { factor: k, width: gw, height: gh, rgba: out };
  }
  return null;
}

/** Shrinks a painted image to size×size by averaging the area under each new pixel (alpha-weighted). */
function smoothIcon(img, size) {
  const { width: w, height: h, rgba } = img;
  if (w !== h) throw new Error(`skill icons must be square, got ${w}x${h}`);
  const scale = w / size;
  // Premultiplied sums, then one pass per axis with fractional edge coverage.
  const horiz = new Float64Array(size * h * 4);
  for (let y = 0; y < h; y++) {
    for (let ox = 0; ox < size; ox++) {
      const x0 = ox * scale, x1 = x0 + scale;
      let r = 0, g = 0, b = 0, a = 0;
      for (let x = Math.floor(x0); x < Math.ceil(x1); x++) {
        const cover = Math.min(x + 1, x1) - Math.max(x, x0);
        const i = (y * w + x) * 4;
        const al = (rgba[i + 3] / 255) * cover;
        r += rgba[i] * al; g += rgba[i + 1] * al; b += rgba[i + 2] * al; a += al;
      }
      const o = (y * size + ox) * 4;
      horiz[o] = r; horiz[o + 1] = g; horiz[o + 2] = b; horiz[o + 3] = a;
    }
  }
  const out = new Uint8Array(size * size * 4);
  for (let oy = 0; oy < size; oy++) {
    const y0 = oy * scale, y1 = y0 + scale;
    for (let ox = 0; ox < size; ox++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let y = Math.floor(y0); y < Math.ceil(y1); y++) {
        const cover = Math.min(y + 1, y1) - Math.max(y, y0);
        const i = (y * size + ox) * 4;
        r += horiz[i] * cover; g += horiz[i + 1] * cover; b += horiz[i + 2] * cover; a += horiz[i + 3] * cover;
      }
      const o = (oy * size + ox) * 4;
      const area = scale * scale;
      out[o + 3] = Math.round((a / area) * 255);
      if (a > 0) { out[o] = Math.round(r / a); out[o + 1] = Math.round(g / a); out[o + 2] = Math.round(b / a); }
    }
  }
  return { width: size, height: size, rgba: out, report: `painted ${w}x${h} -> ${size}x${size}, smooth` };
}

// ---------------------------------------------------------------- PNG reading and writing

function readPng(file) {
  const buf = fs.readFileSync(file);
  if (buf.length < 8 || buf.readUInt32BE(0) !== 0x89504e47) throw new Error('not a PNG file');
  let width = 0, height = 0, depth = 0, type = 0, interlace = 0;
  let palette = null, trns = null;
  const idat = [];
  for (let pos = 8; pos + 8 <= buf.length; ) {
    const len = buf.readUInt32BE(pos);
    const name = buf.toString('ascii', pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (name === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      depth = data[8];
      type = data[9];
      interlace = data[12];
    } else if (name === 'PLTE') palette = data;
    else if (name === 'tRNS') trns = data;
    else if (name === 'IDAT') idat.push(data);
    else if (name === 'IEND') break;
    pos += 12 + len;
  }
  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[type];
  if (depth !== 8 || !channels || interlace !== 0 || (type === 3 && !palette)) {
    throw new Error(`unsupported PNG (bit depth ${depth}, color type ${type}); re-save it as a normal 8-bit PNG`);
  }

  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const px = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const src = y * (stride + 1) + 1;
    const row = y * stride;
    for (let x = 0; x < stride; x++) {
      const left = x >= channels ? px[row + x - channels] : 0;
      const up = y > 0 ? px[row - stride + x] : 0;
      const upLeft = x >= channels && y > 0 ? px[row - stride + x - channels] : 0;
      let v = raw[src + x];
      if (filter === 1) v += left;
      else if (filter === 2) v += up;
      else if (filter === 3) v += (left + up) >> 1;
      else if (filter === 4) v += paeth(left, up, upLeft);
      px[row + x] = v & 0xff;
    }
  }

  const rgba = new Uint8Array(width * height * 4);
  // For gray/RGB images, tRNS names one fully transparent color (16-bit values; low byte at 8-bit depth).
  const keyGray = type === 0 && trns ? trns[1] : -1;
  const keyRgb = type === 2 && trns ? [trns[1], trns[3], trns[5]] : null;
  for (let i = 0; i < width * height; i++) {
    const s = i * channels, d = i * 4;
    if (type === 6) {
      rgba[d] = px[s]; rgba[d + 1] = px[s + 1]; rgba[d + 2] = px[s + 2]; rgba[d + 3] = px[s + 3];
    } else if (type === 2) {
      rgba[d] = px[s]; rgba[d + 1] = px[s + 1]; rgba[d + 2] = px[s + 2];
      rgba[d + 3] = keyRgb && px[s] === keyRgb[0] && px[s + 1] === keyRgb[1] && px[s + 2] === keyRgb[2] ? 0 : 255;
    } else if (type === 3) {
      const p = px[s];
      rgba[d] = palette[p * 3]; rgba[d + 1] = palette[p * 3 + 1]; rgba[d + 2] = palette[p * 3 + 2];
      rgba[d + 3] = trns && p < trns.length ? trns[p] : 255;
    } else {
      rgba[d] = rgba[d + 1] = rgba[d + 2] = px[s];
      rgba[d + 3] = type === 4 ? px[s + 1] : px[s] === keyGray ? 0 : 255;
    }
  }
  return { width, height, rgba };
}

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(name, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(name, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

function writePng(file, width, height, rgba) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8; // bit depth
  header[9] = 6; // RGBA
  const rowBytes = width * 4;
  const raw = Buffer.alloc((rowBytes + 1) * height); // filter byte 0 (none) on every row
  for (let y = 0; y < height; y++) raw.set(rgba.subarray(y * rowBytes, (y + 1) * rowBytes), y * (rowBytes + 1) + 1);
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  fs.writeFileSync(
    file,
    Buffer.concat([signature, chunk('IHDR', header), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]),
  );
}

main(); // last, so every constant above is initialized first
