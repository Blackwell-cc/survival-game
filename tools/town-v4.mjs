// Town reference v4 into the game (docs/art-previews/town-reference-v4-handoff.md, owner 2026-12-06).
//
//   node tools/town-v4.mjs              copy the clean city plate and the reference's UI chrome into public/assets/town/
//   node tools/town-v4.mjs --overlay F  also draw the walk area, blockers, occluders and people of src/data/town.ts over
//                                       the plate into F (a check picture; needs Node 23.6+ to read the TypeScript data)
//
// Nothing is redrawn: every PNG is copied byte for byte from art/source/town-reference-v4, except the minimap ring and
// the portrait ring, which are cut from the reference crops (their chrome masks left the ring out / kept the hat), and
// the mail button and the potion box of the skill dock, whose cut-outs for the sample's badge and count are filled from
// their own mirror image (the game writes the real count; there is no mail yet).
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const SRC = 'art/source/town-reference-v4';
const OUT = 'public/assets/town';

const COPIES = [
  ['city-clean.generated.png', 'town_city.png'],
  ...['player-hud', 'top-notification', 'top-social', 'top-menu', 'town-name', 'channel', 'chat-full', 'menu-dock', 'label-guild', 'label-training', 'label-blacksmith', 'label-potion', 'label-quest'].map((id) => [`runtime-ui/${id}-chrome.png`, `ui_${id}.png`]),
];

function main() {
  const args = process.argv.slice(2);
  fs.mkdirSync(OUT, { recursive: true });
  for (const [from, to] of COPIES) {
    fs.copyFileSync(path.join(SRC, from), path.join(OUT, to));
    console.log(`COPY ${from} -> ${OUT}/${to}`);
  }
  writeMinimapRing();
  writePortraitRing();
  writeMailButton();
  writeSkillDock();
  const overlay = args.indexOf('--overlay');
  if (overlay >= 0) return drawOverlay(args[overlay + 1] ?? 'art/.scratch/town-v4-overlay.png');
}

/**
 * The minimap's gold ring: the reference crop (ui-crops/minimap.png, 171×175) between two circles, plus the north marker.
 * The baked map inside is dropped (the game draws the real town there) and so is the scenery outside.
 */
function writeMinimapRing() {
  const img = readPng(path.join(SRC, 'ui-crops/minimap.png'));
  const { cx, cy, inner, outer } = MINIMAP_RING;
  for (let y = 0; y < img.height; y++) {
    for (let x = 0; x < img.width; x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      const marker = Math.abs(x + 0.5 - cx) <= 9 && y >= 2 && y <= 26;
      if ((d < inner || d > outer) && !marker) img.rgba[(y * img.width + x) * 4 + 3] = 0;
    }
  }
  writePng(path.join(OUT, 'ui_minimap_ring.png'), img.width, img.height, img.rgba);
  console.log(`RING minimap -> ${OUT}/ui_minimap_ring.png (r ${inner}..${outer})`);
}

/** Measured on the crop: the ring's centre and its inner and outer edge. */
const MINIMAP_RING = { cx: 85.5, cy: 88.5, inner: 72, outer: 84.5 };
/** The portrait ring of the player frame (ui-crops/player-hud.png): its centre and edges. */
const PORTRAIT_RING = { cx: 46.5, cy: 46, inner: 38.5, outer: 46.5 };

/**
 * The player frame's round portrait ring. In the reference the sample mage's hat covers its upper left, so that arc is
 * filled from the mirror image of the clean right-hand arc (the ring is symmetric) and the face inside is dropped.
 */
function writePortraitRing() {
  const img = readPng(path.join(SRC, 'ui-crops/player-hud.png'));
  const { cx, cy, inner, outer } = PORTRAIT_RING;
  const size = Math.ceil(outer * 2) + 2;
  const out = Buffer.alloc(size * size * 4);
  const ox = Math.round(cx - size / 2);
  const oy = Math.round(cy - size / 2);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const sx = x + ox;
      const sy = y + oy;
      const d = Math.hypot(sx + 0.5 - cx, sy + 0.5 - cy);
      if (d < inner || d > outer) continue;
      // Upper-left quarter: mirror from the upper right.
      const mx = sx + 0.5 < cx && sy + 0.5 < cy + 8 ? Math.round(2 * cx - sx - 1) : sx;
      if (mx < 0 || sy < 0 || mx >= img.width || sy >= img.height) continue;
      const si = (sy * img.width + mx) * 4;
      const oi = (y * size + x) * 4;
      img.rgba.copy(out, oi, si, si + 4);
      out[oi + 3] = 255;
    }
  }
  writePng(path.join(OUT, 'ui_portrait_ring.png'), size, size, out);
  console.log(`RING portrait -> ${OUT}/ui_portrait_ring.png (${size}x${size}, left arc mirrored)`);
}

/**
 * The mail button's chrome has a hole at its top right where the sample's red unread badge sat (runtime-ui/top-mail:
 * dynamic area [1253,5,1270,25]). There is no mail yet, so the hole is filled from the mirror image of the button's own
 * top-left corner (frame and envelope are symmetric about the button's middle, x 22.5 in the crop).
 */
function writeMailButton() {
  const img = readPng(path.join(SRC, 'runtime-ui/top-mail-chrome.png'));
  const mid = 22.5;
  let filled = 0;
  for (let y = 0; y <= 22; y++) {
    for (let x = 24; x < img.width; x++) {
      const i = (y * img.width + x) * 4;
      if (img.rgba[i + 3] !== 0) continue;
      const mx = Math.round(2 * mid - x);
      if (mx < 0) continue;
      const si = (y * img.width + mx) * 4;
      if (img.rgba[si + 3] === 0) continue;
      img.rgba.copy(img.rgba, i, si, si + 4);
      filled++;
    }
  }
  writePng(path.join(OUT, 'ui_top-mail.png'), img.width, img.height, img.rgba);
  console.log(`MAIL -> ${OUT}/ui_top-mail.png (${filled} badge-hole pixels mirrored)`);
}

/**
 * The skill dock's potion box has a cut-out at its lower right where the sample's "x27" sat (dynamic area
 * [997,987,1041,1007]); it also bites into the flask and the box's frame. Inside the frame it is filled from the mirror
 * image of the box's own left half (the box and flask are symmetric about x 481 in the crop); outside the frame it stays clear.
 * The game draws the real potion count there (src/ui/hubUi.ts).
 */
function writeSkillDock() {
  const img = readPng(path.join(SRC, 'runtime-ui/skill-dock-chrome.png'));
  const mid = 481;
  let filled = 0;
  for (let y = 50; y <= 76; y++) {
    for (let x = 478; x <= 513; x++) {
      const i = (y * img.width + x) * 4;
      if (img.rgba[i + 3] !== 0) continue;
      const si = (y * img.width + Math.round(2 * mid - x)) * 4;
      if (img.rgba[si + 3] === 0) continue;
      img.rgba.copy(img.rgba, i, si, si + 4);
      filled++;
    }
  }
  writePng(path.join(OUT, 'ui_skill-dock.png'), img.width, img.height, img.rgba);
  console.log(`SKILLS -> ${OUT}/ui_skill-dock.png (${filled} potion-count pixels mirrored)`);
}

// ---------------------------------------------------------------- check picture

async function drawOverlay(file) {
  const town = await import(pathUrl('src/data/town.ts'));
  const img = readPng(path.join(SRC, 'city-clean.generated.png'));
  const inShape = (s, x, y) => {
    if (s.ellipse) {
      const [cx, cy, rx, ry] = s.ellipse;
      return ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
    }
    if (s.rect) {
      const [x1, y1, x2, y2] = s.rect;
      return x >= x1 && x <= x2 && y >= y1 && y <= y2;
    }
    return inPoly(s.poly, x, y);
  };
  for (let y = 0; y < img.height; y++) {
    for (let x = 0; x < img.width; x++) {
      const i = (y * img.width + x) * 4;
      const walk = town.TOWN_WALK.some((s) => inShape(s, x + 0.5, y + 0.5));
      const block = town.TOWN_BLOCK.some((s) => inShape(s, x + 0.5, y + 0.5));
      const tint = block && walk ? [255, 40, 40, 0.45] : walk ? [40, 255, 120, 0.28] : null;
      if (tint) for (let c = 0; c < 3; c++) img.rgba[i + c] = img.rgba[i + c] * (1 - tint[3]) + tint[c] * tint[3];
    }
  }
  const dot = (x, y, r, color) => {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (dx * dx + dy * dy > r * r) continue;
      const px = Math.round(x + dx);
      const py = Math.round(y + dy);
      if (px < 0 || py < 0 || px >= img.width || py >= img.height) continue;
      const i = (py * img.width + px) * 4;
      img.rgba[i] = color[0];
      img.rgba[i + 1] = color[1];
      img.rgba[i + 2] = color[2];
    }
  };
  for (const o of town.TOWN_OCCLUDERS) {
    for (let k = 0; k < o.poly.length; k++) {
      const [ax, ay] = o.poly[k];
      const [bx, by] = o.poly[(k + 1) % o.poly.length];
      const n = Math.ceil(Math.hypot(bx - ax, by - ay));
      for (let s = 0; s <= n; s++) dot(ax + ((bx - ax) * s) / n, ay + ((by - ay) * s) / n, 0, [255, 220, 0]);
    }
    for (let x = o.poly.reduce((m, p) => Math.min(m, p[0]), 1e9); x <= o.poly.reduce((m, p) => Math.max(m, p[0]), 0); x += 3) dot(x, o.foot, 0, [255, 120, 0]);
  }
  for (const s of town.TOWN_SPOTS) dot(s.at[0], s.at[1], 4, [40, 120, 255]);
  for (const f of town.TOWN_FOLK) dot(f.at[0], f.at[1], 3, [0, 230, 255]);
  for (const sp of Object.values(town.TOWN_SPAWN)) dot(sp.at[0], sp.at[1], 4, [255, 0, 255]);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  writePng(file, img.width, img.height, img.rgba);
  console.log(`OVERLAY -> ${file}`);
}

function inPoly(poly, x, y) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function pathUrl(file) {
  return new URL(`file:///${path.resolve(file).replace(/\\/g, '/')}`).href;
}

// ---------------------------------------------------------------- PNG (8-bit RGBA / RGB / palette, no interlace)

function readPng(file) {
  const buf = fs.readFileSync(file);
  let pos = 8;
  let width = 0;
  let height = 0;
  let colorType = 0;
  let palette = null;
  let trns = null;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('ascii', pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      if (data[8] !== 8 || data[12] !== 0) throw new Error(`${file}: only 8-bit non-interlaced PNG`);
      colorType = data[9];
    } else if (type === 'PLTE') palette = data;
    else if (type === 'tRNS') trns = data;
    else if (type === 'IDAT') idat.push(data);
    pos += 12 + len;
  }
  const bpp = { 2: 3, 6: 4, 3: 1, 0: 1, 4: 2 }[colorType];
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * bpp;
  const pixels = Buffer.alloc(height * stride);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? pixels[y * stride + x - bpp] : 0;
      const b = y > 0 ? pixels[(y - 1) * stride + x] : 0;
      const c = x >= bpp && y > 0 ? pixels[(y - 1) * stride + x - bpp] : 0;
      let v = line[x];
      if (filter === 1) v += a;
      else if (filter === 2) v += b;
      else if (filter === 3) v += (a + b) >> 1;
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      pixels[y * stride + x] = v & 255;
    }
  }
  const rgba = Buffer.alloc(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    if (colorType === 6) pixels.copy(rgba, i * 4, i * 4, i * 4 + 4);
    else if (colorType === 2) {
      pixels.copy(rgba, i * 4, i * 3, i * 3 + 3);
      rgba[i * 4 + 3] = 255;
    } else if (colorType === 3) {
      const p = pixels[i];
      palette.copy(rgba, i * 4, p * 3, p * 3 + 3);
      rgba[i * 4 + 3] = trns && p < trns.length ? trns[p] : 255;
    } else if (colorType === 0) {
      rgba.fill(pixels[i], i * 4, i * 4 + 3);
      rgba[i * 4 + 3] = 255;
    } else {
      rgba.fill(pixels[i * 2], i * 4, i * 4 + 3);
      rgba[i * 4 + 3] = pixels[i * 2 + 1];
    }
  }
  return { width, height, rgba };
}

function writePng(file, width, height, rgba) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  const chunk = (type, data) => {
    const out = Buffer.alloc(12 + data.length);
    out.writeUInt32BE(data.length, 0);
    out.write(type, 4, 'ascii');
    data.copy(out, 8);
    out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
    return out;
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
}

const CRC = new Int32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
function crc32(buf) {
  let c = -1;
  for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

await main();
