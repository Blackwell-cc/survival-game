import Phaser from 'phaser';

/**
 * The Warrior's legend skills in the look the owner picked (2026-12-06, round 3, with a reference shot of a cartoon witch
 * game: "I like light and colour like this, not so sharp; ours looks like Chinese brush effects, I don't like it"):
 * bold rounded neon shapes, a white-hot core inside pink and magenta, a deep violet rim, a soft glow round it all, and
 * little four-point sparkles. Drawn in code (no image files) as four-frame strips, so LegendFx cross-fades them like
 * Codex's sheets. Our own shapes: nothing is traced from the reference.
 */

export const NEON = {
  /** A crescent slash round the cell's centre, its centre line at SLASH_R, pointing right (angle 0), head at +angles. */
  slash: 'neon-slash',
  /** Three spiralling crescents round the centre: the whirlwind (it is spun in code). */
  whirl: 'neon-whirl',
  /** A sword pointing down, its tip at SWORD_TIP. */
  sword: 'neon-sword',
  /** The sword wave in flight, bulging to the right (its direction of travel). */
  wave: 'neon-wave',
  /** A column of light rising from the cell's bottom (PILLAR_BASE). */
  pillar: 'neon-pillar',
  /** A blow on the ground seen from above: a violet pool with curling tendrils, a ring of light and a white-hot centre. */
  impact: 'neon-impact',
  /** A small pop of light on a struck monster. */
  hit: 'neon-hit',
  /** One small neon flame (on the sword's tip). */
  wisp: 'neon-wisp',
} as const;

type Pair = [number, number];

/** Every strip's cell size and the point that goes on the target. */
export const NEON_SHEETS: Record<string, { cell: number; origin: Pair }> = {
  [NEON.slash]: { cell: 384, origin: [192, 192] },
  [NEON.whirl]: { cell: 384, origin: [192, 192] },
  [NEON.sword]: { cell: 256, origin: [128, 238] },
  [NEON.wave]: { cell: 256, origin: [128, 128] },
  [NEON.pillar]: { cell: 384, origin: [192, 356] },
  [NEON.impact]: { cell: 384, origin: [192, 192] },
  [NEON.hit]: { cell: 128, origin: [64, 64] },
  [NEON.wisp]: { cell: 128, origin: [64, 96] },
};

/** How far out the slash reaches from its centre at full size, in texture px. */
export const SLASH_REACH = 176;
/** How far out the whirl's blades reach, in texture px. */
export const WHIRL_REACH = 172;
/** The impact's reach (ring and tendrils), in texture px. */
export const IMPACT_REACH = 168;
/** The pillar's height above its base, in texture px. */
export const PILLAR_HEIGHT = 340;

const SLASH_R = 148;
const SLASH_T = 56;
const WHIRL_R = 146;
const WHIRL_T = 46;

// The palette (warm magenta light on a deep violet rim, like the reference's beams).
const INK = '#3b0f70';
const RIM = '#7c27d8';
const BODY = '#cc3ff3';
const HOT = '#ff86f1';
const CORE = '#fff4ff';
const GLOW_RGB = '214, 72, 255';

/** Makes every strip once per game (smooth, not pixel art). */
export function makeNeonTextures(scene: Phaser.Scene): void {
  strip(scene, NEON.slash, (ctx, f) => drawSlash(ctx, f));
  strip(scene, NEON.whirl, (ctx, f) => drawWhirl(ctx, f));
  strip(scene, NEON.sword, (ctx, f) => drawSword(ctx, f));
  strip(scene, NEON.wave, (ctx, f) => drawWave(ctx, f));
  strip(scene, NEON.pillar, (ctx, f) => drawPillar(ctx, f));
  strip(scene, NEON.impact, (ctx, f) => drawImpact(ctx, f));
  strip(scene, NEON.hit, (ctx, f) => drawHit(ctx, f));
  strip(scene, NEON.wisp, (ctx, f) => drawWisp(ctx, f));
}

/** A four-frame strip: each frame drawn in its own cell (clipped), named 0–3. */
function strip(scene: Phaser.Scene, key: string, draw: (ctx: CanvasRenderingContext2D, frame: number) => void): void {
  if (scene.textures.exists(key)) return;
  const cell = NEON_SHEETS[key].cell;
  const texture = scene.textures.createCanvas(key, cell * 4, cell);
  if (!texture) return;
  const ctx = texture.getContext();
  for (let f = 0; f < 4; f++) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(f * cell, 0, cell, cell);
    ctx.clip();
    ctx.translate(f * cell, 0);
    draw(ctx, f);
    ctx.restore();
    texture.add(f, 0, f * cell, 0, cell, cell);
  }
  texture.refresh();
  texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
  texture.setSmoothPixelArt(false);
}

// ---------------------------------------------------------------- drawing helpers

/** A tiny seeded random (the same sparkles every time). */
function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Fills a shape in the neon look: a soft glow, the deep violet rim, then violet, magenta, pink and a white-hot core, each a
 * little thinner. `shape(inset)` builds the path at that share of its full thickness.
 */
function neon(ctx: CanvasRenderingContext2D, shape: (inset: number) => void, glow = 30): void {
  ctx.save();
  ctx.shadowColor = `rgba(${GLOW_RGB},0.95)`;
  ctx.shadowBlur = glow;
  ctx.fillStyle = INK;
  shape(1);
  ctx.fill();
  ctx.shadowBlur = glow * 0.45;
  ctx.fill();
  ctx.shadowBlur = 0;
  const layers: readonly [string, number][] = [
    [RIM, 0.84],
    [BODY, 0.68],
    [HOT, 0.44],
    [CORE, 0.2],
  ];
  for (const [color, inset] of layers) {
    ctx.fillStyle = color;
    shape(inset);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * A crescent along a circle round cx,cy from angle a0 (u = 0) to a1 (u = 1): its centre line at radius(u), its thickness
 * thick(u) times `w`, pointed at both ends.
 */
function crescentPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: (u: number) => number,
  a0: number,
  a1: number,
  thick: (u: number) => number,
  w: number,
  steps = 56,
): void {
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const a = a0 + (a1 - a0) * u;
    const r = radius(u) + (thick(u) * w) / 2;
    ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  for (let i = steps; i >= 0; i--) {
    const u = i / steps;
    const a = a0 + (a1 - a0) * u;
    const r = radius(u) - (thick(u) * w) / 2;
    ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  ctx.closePath();
}

/** A four-point sparkle with soft curved sides. */
function sparkle(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, alpha = 1): void {
  if (size <= 0.5 || alpha <= 0.01) return;
  const w = size * 0.16;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.shadowColor = `rgba(${GLOW_RGB},1)`;
  ctx.shadowBlur = size * 1.1;
  ctx.fillStyle = CORE;
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.quadraticCurveTo(x + w, y - w, x + size, y);
  ctx.quadraticCurveTo(x + w, y + w, x, y + size);
  ctx.quadraticCurveTo(x - w, y + w, x - size, y);
  ctx.quadraticCurveTo(x - w, y - w, x, y - size);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** A round soft light (additive-looking on its own: bright centre, fading out). */
function bloom(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, stops: readonly [number, string][]): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  for (const [at, color] of stops) g.addColorStop(at, color);
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

/** A neon ring (stroke) at radius r, `width` thick at full. */
function neonRing(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, width: number, alpha = 1): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  const layers: readonly [string, number, number][] = [
    [INK, 1, 26],
    [RIM, 0.82, 0],
    [BODY, 0.62, 0],
    [HOT, 0.4, 0],
    [CORE, 0.18, 0],
  ];
  for (const [color, share, glow] of layers) {
    ctx.shadowColor = `rgba(${GLOW_RGB},0.95)`;
    ctx.shadowBlur = glow;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1, width * share);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** Thin dark slivers inside a crescent (the reference's cartoon cracks), from angle a0 to a1 near radius r. */
function slivers(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, a0: number, a1: number, width: number, rand: () => number, count: number): void {
  ctx.save();
  ctx.fillStyle = INK;
  ctx.globalAlpha = 0.75;
  for (let k = 0; k < count; k++) {
    const start = a0 + (a1 - a0) * (0.15 + 0.6 * rand());
    const length = (a1 - a0) * (0.12 + 0.14 * rand());
    const off = (rand() - 0.5) * width * 0.5;
    crescentPath(ctx, cx, cy, () => r + off, start, start + length, (u) => width * 0.16 * Math.sin(Math.PI * u), 1, 16);
    ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- the strips

function drawSlash(ctx: CanvasRenderingContext2D, f: number): void {
  const c = 192;
  const span = [0.85, 1.2, 1.22, 1.15][f];
  const w = [0.82, 1, 0.92, 0.6][f];
  // Thickest a little past the middle, a long tapering tail and a short rounded head.
  const thick = (u: number): number => SLASH_T * Math.pow(Math.sin(Math.PI * Math.pow(u, 1.35)), 0.7);
  const radius = (): number => SLASH_R;
  // A wide soft wake behind the blade.
  ctx.save();
  ctx.globalAlpha = [0.3, 0.42, 0.36, 0.22][f];
  ctx.shadowColor = `rgba(${GLOW_RGB},1)`;
  ctx.shadowBlur = 36;
  ctx.fillStyle = BODY;
  crescentPath(ctx, c, c, () => SLASH_R - 6, -span - 0.25, span * 0.55, (u) => SLASH_T * 1.5 * Math.sin(Math.PI * u), w);
  ctx.fill();
  ctx.restore();
  neon(ctx, (inset) => crescentPath(ctx, c, c, radius, -span, span, thick, w * inset));
  const rand = seeded(11 + f * 7);
  if (f >= 1) slivers(ctx, c, c, SLASH_R, -span, span * 0.8, SLASH_T * w, rand, 3);
  // Sparkles thrown off the edge, further out in the later frames.
  const sparks = [3, 6, 8, 7][f];
  for (let k = 0; k < sparks; k++) {
    const a = -span + 2 * span * (0.35 + 0.65 * rand());
    const r = SLASH_R + SLASH_T * (0.3 + 0.5 * rand()) + f * 9 * rand();
    sparkle(ctx, c + Math.cos(a) * r, c + Math.sin(a) * r, 5 + 8 * rand(), f === 3 ? 0.7 : 1);
  }
}

function drawWhirl(ctx: CanvasRenderingContext2D, f: number): void {
  const c = 192;
  // A faint full ring of light where the blades run.
  ctx.save();
  ctx.globalAlpha = 0.42;
  ctx.shadowColor = `rgba(${GLOW_RGB},1)`;
  ctx.shadowBlur = 24;
  ctx.strokeStyle = BODY;
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(c, c, WHIRL_R, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  const swell = [1, 0.93, 1.04, 0.95][f];
  const thick = (u: number): number => WHIRL_T * swell * Math.pow(Math.sin(Math.PI * Math.pow(u, 1.3)), 0.7);
  // Each blade spirals out from inside the ring to its edge: a vortex, not three still arcs.
  const radius = (u: number): number => WHIRL_R * (0.78 + 0.22 * u);
  const turn = f * 0.07;
  for (let k = 0; k < 3; k++) {
    const a0 = (k / 3) * Math.PI * 2 + turn;
    neon(ctx, (inset) => crescentPath(ctx, c, c, radius, a0, a0 + 1.75, thick, inset), 26);
  }
  const rand = seeded(29 + f * 13);
  for (let k = 0; k < 3; k++) {
    const a0 = (k / 3) * Math.PI * 2 + turn;
    slivers(ctx, c, c, WHIRL_R * 0.95, a0 + 0.4, a0 + 1.5, WHIRL_T, rand, 1);
  }
  for (let k = 0; k < 9; k++) {
    const a = rand() * Math.PI * 2;
    const r = WHIRL_R * (0.9 + 0.3 * rand());
    sparkle(ctx, c + Math.cos(a) * r, c + Math.sin(a) * r, 4 + 7 * rand());
  }
}

function drawSword(ctx: CanvasRenderingContext2D, f: number): void {
  const x = 128;
  const glow = [26, 32, 38, 32][f];
  // The parts as paths at a share of their thickness: blade, guard (curving down like wings), grip, pommel gem.
  const blade = (w: number): void => {
    const hw = 16 * w;
    ctx.beginPath();
    ctx.moveTo(x - hw, 80);
    ctx.lineTo(x - hw * 0.86, 196);
    ctx.quadraticCurveTo(x - hw * 0.5, 224, x, 238 - (1 - w) * 14);
    ctx.quadraticCurveTo(x + hw * 0.5, 224, x + hw * 0.86, 196);
    ctx.lineTo(x + hw, 80);
    ctx.closePath();
  };
  const guard = (w: number): void => {
    const h = 9 * w;
    ctx.beginPath();
    ctx.moveTo(x - 46 + (1 - w) * 12, 70 + 8);
    ctx.quadraticCurveTo(x - 24, 70 - h, x, 72 - h);
    ctx.quadraticCurveTo(x + 24, 70 - h, x + 46 - (1 - w) * 12, 70 + 8);
    ctx.quadraticCurveTo(x + 24, 72 + h, x, 74 + h);
    ctx.quadraticCurveTo(x - 24, 72 + h, x - 46 + (1 - w) * 12, 70 + 8);
    ctx.closePath();
  };
  const grip = (w: number): void => {
    const hw = 6.5 * w;
    ctx.beginPath();
    ctx.rect(x - hw, 30, hw * 2, 40);
  };
  const pommel = (w: number): void => {
    ctx.beginPath();
    ctx.arc(x, 24, 11 * w, 0, Math.PI * 2);
  };
  const parts = [grip, blade, guard, pommel];
  ctx.save();
  ctx.shadowColor = `rgba(${GLOW_RGB},0.95)`;
  ctx.shadowBlur = glow;
  ctx.fillStyle = INK;
  for (const part of parts) {
    part(1);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  const layers: readonly [string, number][] = [
    [RIM, 0.8],
    [BODY, 0.62],
    [HOT, 0.4],
    [CORE, 0.18],
  ];
  for (const [color, inset] of layers) {
    ctx.fillStyle = color;
    for (const part of parts) {
      part(inset);
      ctx.fill();
    }
  }
  ctx.restore();
  // A sparkle running down the blade and one at the tip.
  sparkle(ctx, x + 4, 96 + f * 32, 9, 0.9);
  sparkle(ctx, x, 236, [8, 12, 15, 11][f]);
}

function drawWave(ctx: CanvasRenderingContext2D, f: number): void {
  const cx = 62;
  const cy = 128;
  const R = 92;
  const T = 34;
  const thick = (u: number): number => T * Math.pow(Math.sin(Math.PI * u), 0.6);
  // Two fading echoes behind it: the wave's own speed.
  for (const [back, alpha] of [
    [34, 0.18],
    [17, 0.34],
  ] as const) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.shadowColor = `rgba(${GLOW_RGB},1)`;
    ctx.shadowBlur = 20;
    ctx.fillStyle = HOT;
    crescentPath(ctx, cx - back, cy, () => R, -0.95, 0.95, thick, 0.8);
    ctx.fill();
    ctx.restore();
  }
  const swell = [1, 1.08, 0.96, 1.04][f];
  neon(ctx, (inset) => crescentPath(ctx, cx, cy, () => R, -1.05, 1.05, thick, swell * inset), 24);
  const rand = seeded(53 + f * 5);
  slivers(ctx, cx, cy, R, -0.8, 0.8, T, rand, 2);
  for (let k = 0; k < 4; k++) {
    const a = (rand() - 0.5) * 1.8;
    const r = R - 20 - 40 * rand();
    sparkle(ctx, cx + Math.cos(a) * r - f * 6, cy + Math.sin(a) * r, 4 + 6 * rand());
  }
}

function drawPillar(ctx: CanvasRenderingContext2D, f: number): void {
  const x = 192;
  const base = 356;
  const top = base - PILLAR_HEIGHT;
  const half = 52;
  // The column: violet at the edges to a white core, a little narrower at the top.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - half, base);
  ctx.lineTo(x - half * 0.72, top);
  ctx.lineTo(x + half * 0.72, top);
  ctx.lineTo(x + half, base);
  ctx.closePath();
  const across = ctx.createLinearGradient(x - half, 0, x + half, 0);
  across.addColorStop(0, 'rgba(124,39,216,0)');
  across.addColorStop(0.16, 'rgba(204,63,243,0.75)');
  across.addColorStop(0.36, 'rgba(255,134,241,0.95)');
  across.addColorStop(0.5, 'rgba(255,244,255,1)');
  across.addColorStop(0.64, 'rgba(255,134,241,0.95)');
  across.addColorStop(0.84, 'rgba(204,63,243,0.75)');
  across.addColorStop(1, 'rgba(124,39,216,0)');
  ctx.fillStyle = across;
  ctx.fill();
  // Light bands rising up the column (each frame a quarter further, so the cross-fade flows upward).
  ctx.clip();
  ctx.strokeStyle = 'rgba(255,244,255,0.85)';
  ctx.lineCap = 'round';
  for (let k = 0; k < 3; k++) {
    const t = (k / 3 + f / 12) % 1;
    const y = base - 30 - t * (PILLAR_HEIGHT - 40);
    ctx.lineWidth = 7 - 3 * t;
    ctx.beginPath();
    ctx.ellipse(x, y, half * (1 - 0.25 * t), 9, 0, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }
  ctx.restore();
  // Fade toward the top.
  ctx.save();
  ctx.globalCompositeOperation = 'destination-in';
  const up = ctx.createLinearGradient(0, top, 0, base);
  up.addColorStop(0, 'rgba(0,0,0,0)');
  up.addColorStop(0.45, 'rgba(0,0,0,0.75)');
  up.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.fillStyle = up;
  ctx.fillRect(0, 0, 384, 384);
  ctx.restore();
  // The bright foot where it meets the ground.
  ctx.save();
  ctx.translate(x, base - 4);
  ctx.scale(1, 0.4);
  bloom(ctx, 0, 0, half * 1.5, [
    [0, 'rgba(255,244,255,1)'],
    [0.35, 'rgba(255,134,241,0.8)'],
    [0.7, 'rgba(204,63,243,0.3)'],
    [1, 'rgba(204,63,243,0)'],
  ]);
  ctx.restore();
  const rand = seeded(71 + f * 3);
  for (let k = 0; k < 4; k++) sparkle(ctx, x + (rand() - 0.5) * half * 2.2, base - 40 - rand() * 220 - f * 12, 4 + 7 * rand());
}

function drawImpact(ctx: CanvasRenderingContext2D, f: number): void {
  const c = 192;
  const R = 150;
  const grow = [0.62, 0.9, 1, 1.03][f];
  const fade = [1, 1, 0.85, 0.55][f];
  const rand = seeded(97);
  // The violet pool with curling tendrils (the reference's dark pools), each a curved thorn with a rounded side.
  ctx.save();
  ctx.globalAlpha = 0.6 * fade;
  ctx.shadowColor = `rgba(${GLOW_RGB},0.8)`;
  ctx.shadowBlur = 22;
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(c, c, R * 0.6 * grow, 0, Math.PI * 2);
  ctx.fill();
  const tendrils = 10;
  for (let k = 0; k < tendrils; k++) {
    const a = (k / tendrils) * Math.PI * 2 + rand() * 0.3;
    const reach = R * grow * (0.88 + 0.22 * rand());
    const width = 0.2 + 0.08 * rand();
    const bend = 0.32;
    const inner = R * 0.5 * grow;
    const tip: Pair = [c + Math.cos(a + bend) * reach, c + Math.sin(a + bend) * reach];
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a - width) * inner, c + Math.sin(a - width) * inner);
    ctx.quadraticCurveTo(c + Math.cos(a) * reach * 0.8, c + Math.sin(a) * reach * 0.8, tip[0], tip[1]);
    ctx.quadraticCurveTo(c + Math.cos(a + width + 0.1) * reach * 0.68, c + Math.sin(a + width + 0.1) * reach * 0.68, c + Math.cos(a + width) * inner, c + Math.sin(a + width) * inner);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // The ring of light running out.
  const ring = [0.34, 0.6, 0.8, 0.92][f];
  neonRing(ctx, c, c, R * ring, [30, 24, 16, 9][f], fade);
  // The white-hot centre.
  const core = [0.52, 0.4, 0.24, 0.12][f];
  bloom(ctx, c, c, R * core, [
    [0, `rgba(255,244,255,${fade})`],
    [0.4, `rgba(255,134,241,${0.8 * fade})`],
    [1, 'rgba(204,63,243,0)'],
  ]);
  const sparks = seeded(131 + f * 17);
  for (let k = 0; k < 7; k++) {
    const a = sparks() * Math.PI * 2;
    const r = R * (0.3 + 0.75 * sparks()) * (0.6 + 0.15 * f);
    sparkle(ctx, c + Math.cos(a) * r, c + Math.sin(a) * r, 5 + 9 * sparks(), fade);
  }
}

function drawHit(ctx: CanvasRenderingContext2D, f: number): void {
  const c = 64;
  const fade = [1, 1, 0.8, 0.45][f];
  bloom(ctx, c, c, [26, 30, 24, 16][f], [
    [0, `rgba(255,244,255,${fade})`],
    [0.45, `rgba(255,134,241,${0.7 * fade})`],
    [1, 'rgba(204,63,243,0)'],
  ]);
  if (f >= 1) neonRing(ctx, c, c, [0, 26, 38, 46][f], [0, 13, 9, 5][f], fade);
  sparkle(ctx, c, c, [24, 30, 20, 10][f], fade);
  const rand = seeded(7 + f);
  if (f >= 2) for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + rand();
    const r = [0, 0, 44, 54][f];
    sparkle(ctx, c + Math.cos(a) * r, c + Math.sin(a) * r, 6, fade);
  }
}

/**
 * A flame tongue standing on x0,y0 (its round foot), `len` tall, `width` wide, its tip leaning `sway` px. At `inset` < 1
 * it is thinner and shorter, from the same foot (the inner layers of the neon look).
 */
function tonguePath(ctx: CanvasRenderingContext2D, x0: number, y0: number, len: number, width: number, sway: number, inset: number): void {
  const w = (width * inset) / 2;
  const l = len * (0.45 + 0.55 * inset);
  const tx = x0 + sway * (0.6 + 0.4 * inset);
  const ty = y0 - l;
  // A rounded tip (a soft cartoon flame, not a spike: owner 2026-12-06 "not so sharp").
  const r = Math.max(1.5, w * 0.42);
  ctx.beginPath();
  ctx.moveTo(x0 - w, y0);
  ctx.bezierCurveTo(x0 - w * 1.05, y0 - l * 0.4, tx - r * 1.2, ty + l * 0.35, tx - r, ty + r);
  ctx.arc(tx, ty + r, r, Math.PI, 0);
  ctx.bezierCurveTo(tx + r * 1.2, ty + l * 0.35, x0 + w * 1.05, y0 - l * 0.4, x0 + w, y0);
  ctx.arc(x0, y0, w, 0, Math.PI);
  ctx.closePath();
}

/**
 * Fills several shapes as one neon body: every shape's glow and rim first, then every shape's next layer, so where they
 * overlap they merge into one silhouette instead of showing each other's rims.
 */
function neonGroup(ctx: CanvasRenderingContext2D, shapes: readonly ((inset: number) => void)[], glow: number): void {
  ctx.save();
  ctx.shadowColor = `rgba(${GLOW_RGB},0.95)`;
  ctx.shadowBlur = glow;
  ctx.fillStyle = INK;
  for (const shape of shapes) {
    shape(1);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  const layers: readonly [string, number][] = [
    [RIM, 0.84],
    [BODY, 0.66],
    [HOT, 0.42],
    [CORE, 0.18],
  ];
  for (const [color, inset] of layers) {
    ctx.fillStyle = color;
    for (const shape of shapes) {
      shape(inset);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** One small neon flame for the sword's tip, flickering. */
function drawWisp(ctx: CanvasRenderingContext2D, f: number): void {
  const phase = (f / 4) * Math.PI * 2;
  ctx.save();
  ctx.translate(64, 96 - 4);
  ctx.scale(1, 0.5);
  bloom(ctx, 0, 0, 34, [
    [0, 'rgba(255,244,255,0.9)'],
    [0.5, 'rgba(255,134,241,0.45)'],
    [1, 'rgba(204,63,243,0)'],
  ]);
  ctx.restore();
  const shapes = [
    (inset: number) => tonguePath(ctx, 64, 90, 66 + 8 * Math.sin(phase), 30, 6 * Math.sin(phase + 1), inset),
    (inset: number) => tonguePath(ctx, 52, 92, 34 + 6 * Math.sin(phase + 2), 16, -6, inset),
    (inset: number) => tonguePath(ctx, 76, 92, 38 + 6 * Math.sin(phase + 4), 16, 7, inset),
  ];
  neonGroup(ctx, shapes, 16);
  sparkle(ctx, 64 + 10 * Math.sin(phase), 22 - 4 * f, 6, 0.9);
}
