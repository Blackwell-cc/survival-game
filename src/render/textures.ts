import Phaser from 'phaser';
import { Rng } from '../sim/rng';
import { makeGround } from './groundTiles';
import { makePixelTexture } from './pixelTexture';

/**
 * Small textures drawn in code for things that have no art yet: the grass, gems, healing leaves, shots and
 * shadows. Swap any of them for real art later by loading an image under the same key.
 */
export const TEX = {
  grass: 'tex-grass',
  shadow: 'tex-shadow',
  gemSmall: 'tex-gem-small',
  gemMid: 'tex-gem-mid',
  gemBig: 'tex-gem-big',
  /** The legend gem (tier 3): the prologue's rare top-tier EXP gem. */
  gemLegend: 'tex-gem-legend',
  healLeaf: 'tex-heal-leaf',
  /** A small four-point twinkle that flashes on EXP gems now and then. */
  glint: 'tex-glint',
  bolt: 'tex-bolt',
  fireball: 'tex-fireball',
  wave: 'tex-wave',
  iconSlimeGreen: 'tex-icon-slime-green',
  iconSlimePoison: 'tex-icon-slime-poison',
  iconSlimeSticky: 'tex-icon-slime-sticky',
  iconSlimeBoom: 'tex-icon-slime-boom',
  iconCrown: 'tex-icon-crown',
} as const;

/** Small faces for the run progress bar (drawn at 2x or 3x). */
const SLIME_ICON = [
  '....ooo....',
  '..oobbaoo..',
  '.obbaaaaao.',
  '.oaaaaaaao.',
  'oaaeaaaeaao',
  'oaaeaaaeaao',
  'oaaaaaaaaao',
  'oaaaaaaaaco',
  '.ooooooooo.',
];
const CROWN_ICON = [
  '.o...o...o.',
  'oho.oho.oho',
  'oyyoyyyoyyo',
  'oyyyyyyyyyo',
  'ohyyyyyyyyo',
  'oyryyryyryo',
  'oyyyyyyyyyo',
  'ooooooooooo',
];

/**
 * EXP gem, 9×13 (owner 2026-12-06: the old 7×9 gem was lost on the grass): a tall cut crystal with a white spark on its
 * lit face. a light face, b body, c shade, w spark.
 */
const GEM_ROWS = [
  '....o....',
  '...oao...',
  '..oawbo..',
  '.oaabbbo.',
  'oaabbbbco',
  'oawbbbbco',
  'oabbbbbco',
  'oabbbbcco',
  '.obbbbco.',
  '..obbco..',
  '..obcco..',
  '...oco...',
  '....o....',
];

/**
 * The legend gem (owner 2026-12-06: "the last tier of gem, another colour, a bit rare"): a bigger brilliant-cut ruby with a
 * gold girdle, so it reads apart from the blue, gold and violet gems at a glance.
 */
const LEGEND_GEM_ROWS = [
  '....ooooo....',
  '...oawabbo...',
  '..oawabbbco..',
  '.oaawbbbbcco.',
  'ogggggggggggo',
  '.oabbbbbbbco.',
  '..oabbbbbco..',
  '...oabbbco...',
  '....oabco....',
  '.....oco.....',
  '......o......',
];

/**
 * Healing drop (owner 2026-12-06: a leaf that heals instead of a heart): a fresh leaf with a light vein, a short stem and a
 * small pink heart on it, so it reads as healing and doesn't vanish into the grass.
 */
const LEAF_ROWS = [
  '.......ooo.',
  '.....ooaao.',
  '...ooaaabo.',
  '..okhahhvo.',
  '.oahhhhhbo.',
  '.oabhhhbco.',
  'oabbvhbcco.',
  'oabvbbcco..',
  'oavbbcoo...',
  '.ovcoo.....',
  'oo.........',
];

const GLINT_ROWS = ['...w...', '...w...', '..wsw..', 'wwsssww', '..wsw..', '...w...', '...w...'];

export function makeRunTextures(scene: Phaser.Scene): void {
  makeGrass(scene);
  makeShadow(scene);
  makePixelTexture(scene, TEX.gemSmall, GEM_ROWS, { o: '#14234a', a: '#d8f4ff', b: '#4cc4ff', c: '#2a6fd0', w: '#ffffff' });
  // The middle gem is gold, not green, so it doesn't vanish into the grass.
  makePixelTexture(scene, TEX.gemMid, GEM_ROWS, { o: '#4a2a08', a: '#fff4c0', b: '#ffcf3a', c: '#d98a1c', w: '#ffffff' });
  makePixelTexture(scene, TEX.gemBig, GEM_ROWS, { o: '#3a1446', a: '#ffe0ff', b: '#e07cff', c: '#9a3ec4', w: '#ffffff' });
  makePixelTexture(scene, TEX.gemLegend, LEGEND_GEM_ROWS, { o: '#3a0612', a: '#ffd0da', b: '#ff2d55', c: '#a3002e', g: '#ffd35a', w: '#ffffff' });
  makePixelTexture(scene, TEX.healLeaf, LEAF_ROWS, { o: '#14401c', a: '#e2ffb0', b: '#7ee05a', c: '#2f9a44', v: '#f2ffe0', h: '#ff4f86', k: '#ffc4d8' });
  makePixelTexture(scene, TEX.glint, GLINT_ROWS, { w: '#ffffff', s: '#ffffff' });
  makeRadial(scene, TEX.bolt, 9, [
    [4.6, '#3a3f8f'],
    [3.6, '#7f8fff'],
    [2.4, '#c9d3ff'],
    [1.2, '#ffffff'],
  ]);
  makePixelTexture(scene, TEX.iconSlimeGreen, SLIME_ICON, { o: '#173a1c', a: '#5ed36a', b: '#c8f7b0', c: '#2f8f3c', e: '#173a1c' });
  makePixelTexture(scene, TEX.iconSlimePoison, SLIME_ICON, { o: '#2a1238', a: '#a35ad6', b: '#e3c2ff', c: '#6a2f94', e: '#2a1238' });
  makePixelTexture(scene, TEX.iconSlimeSticky, SLIME_ICON, { o: '#0f3340', a: '#4fc9c4', b: '#c6fff6', c: '#23808f', e: '#0f3340' });
  makePixelTexture(scene, TEX.iconSlimeBoom, SLIME_ICON, { o: '#4a1608', a: '#ff8a3d', b: '#ffe0a0', c: '#c8461e', e: '#4a1608' });
  makePixelTexture(scene, TEX.iconCrown, CROWN_ICON, { o: '#4a2a08', y: '#ffc93d', h: '#fff1a8', r: '#e0504b' });
  makeRadial(scene, TEX.fireball, 11, [
    [5.6, '#7a2410'],
    [4.6, '#ff7a2f'],
    [3.2, '#ffc94a'],
    [1.6, '#fff4c2'],
  ]);
  makeWave(scene);
}

/** The meadow ground: Codex's grass tiles mixed (art task N5), else a seamless code-drawn grass tile with tufts and flowers. */
function makeGrass(scene: Phaser.Scene): void {
  if (scene.textures.exists(TEX.grass)) return;
  if (makeGround(scene, 'meadow', 1024, TEX.grass)) return;
  const size = 128;
  const texture = scene.textures.createCanvas(TEX.grass, size, size);
  if (!texture) return;
  const ctx = texture.getContext();
  ctx.fillStyle = '#4c8a3c';
  ctx.fillRect(0, 0, size, size);
  const rng = new Rng(7);
  const dot = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(((x % size) + size) % size, ((y % size) + size) % size, w, h);
  };
  for (let i = 0; i < 26; i++) {
    // soft patches
    const x = rng.int(size);
    const y = rng.int(size);
    dot(x, y, 6, 3, '#477f37');
    dot(x + 2, y + 3, 5, 2, '#477f37');
  }
  for (let i = 0; i < 70; i++) {
    // little tufts: a dark blade with a light tip
    const x = rng.int(size);
    const y = rng.int(size);
    dot(x, y, 1, 2, '#3b7030');
    dot(x + 2, y + 1, 1, 2, '#3b7030');
    dot(x + 1, y - 1, 1, 1, '#67a44f');
  }
  const flowers = ['#f6e27f', '#f2a0b8', '#ffffff'];
  for (let i = 0; i < 7; i++) {
    const x = rng.int(size);
    const y = rng.int(size);
    const color = rng.pick(flowers);
    dot(x, y - 1, 1, 1, color);
    dot(x - 1, y, 3, 1, color);
    dot(x, y + 1, 1, 1, color);
    dot(x, y, 1, 1, '#c98a2e');
  }
  texture.refresh();
}

function makeShadow(scene: Phaser.Scene): void {
  if (scene.textures.exists(TEX.shadow)) return;
  const w = 24;
  const h = 8;
  const texture = scene.textures.createCanvas(TEX.shadow, w, h);
  if (!texture) return;
  const ctx = texture.getContext();
  // A soft oval that fades out at the edge, so characters sit on the grass instead of on a hard stamp.
  ctx.save();
  ctx.scale(1, h / w);
  const c = w / 2;
  const gradient = ctx.createRadialGradient(c, c, 0, c, c, c);
  gradient.addColorStop(0, 'rgba(0,0,0,0.42)');
  gradient.addColorStop(0.5, 'rgba(0,0,0,0.3)');
  gradient.addColorStop(0.8, 'rgba(0,0,0,0.12)');
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, w);
  ctx.restore();
  texture.refresh();
  texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
  texture.setSmoothPixelArt(false);
}

/** A round, pixelated blob made of colour rings (outermost first). */
function makeRadial(scene: Phaser.Scene, key: string, size: number, rings: [radius: number, color: string][]): void {
  if (scene.textures.exists(key)) return;
  const texture = scene.textures.createCanvas(key, size, size);
  if (!texture) return;
  const ctx = texture.getContext();
  const c = size / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x + 0.5 - c, y + 0.5 - c);
      let color: string | null = null;
      for (const [radius, ringColor] of rings) if (d <= radius) color = ringColor;
      if (color) {
        ctx.fillStyle = color;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  texture.refresh();
}

/** A crescent blade pointing right; the game rotates it to the flight direction. */
function makeWave(scene: Phaser.Scene): void {
  if (scene.textures.exists(TEX.wave)) return;
  const w = 10;
  const h = 20;
  const texture = scene.textures.createCanvas(TEX.wave, w, h);
  if (!texture) return;
  const ctx = texture.getContext();
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const d = Math.hypot(x + 0.5, y + 0.5 - h / 2);
      if (d > 9.6 || d < 5.4) continue;
      ctx.fillStyle = d > 8.4 ? '#ffffff' : d > 6.6 ? '#bfe9ff' : '#6fb6e6';
      ctx.fillRect(x, y, 1, 1);
    }
  }
  texture.refresh();
}
