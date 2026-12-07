import Phaser from 'phaser';
import type { SkillId } from '../data/skills';
import { loadSettings } from '../settings';
import { VFX_QUALITY } from './vfx';

/**
 * Soft light for the prologue's legend effects (owner 2026-12-06, with three reference shots: "smoother and more natural,
 * not so sharp; the top level should feel powerful, wide and hard-hitting; a magic circle under the mage"). Codex's legend
 * sheets are crisp four-frame pixel art; this adds what makes light read as light: soft glows that bloom under each
 * effect, glowing particles (sparks, embers, trails), shockwave rings, the spinning frost saw's motion arcs, and the mage's
 * magic circle. Everything here is drawn in code with added light (ADD), so it never darkens the ground under it.
 *
 * The magic circle is our own design (rings, small glyph marks and the game's sun at the centre), not a star or any
 * real-world symbol (AGENTS.md: all ages, our own sun emblem).
 */

export const LEGEND_TEX = {
  /** A round soft glow, bright in the middle. */
  soft: 'legend-soft',
  /** A small soft particle. */
  dot: 'legend-dot',
  /** A thin soft ring (shockwaves, the frost saw's rim). Its bright edge is at RING_EDGE of the half size. */
  ring: 'legend-ring',
  /** A comet tail along a circle of radius COMET_R round the texture's centre, head at angle 0, tail behind it. */
  comet: 'legend-comet',
  sigilOuter: 'legend-sigil-outer',
  sigilInner: 'legend-sigil-inner',
  /** A four-point sparkle (the Warrior's neon skills throw these). */
  star: 'legend-star',
} as const;

const SOFT = 128;
const DOT = 32;
const RING = 256;
/** Where the ring texture is brightest, as a share of its half size. */
export const RING_EDGE = 0.86;
const COMET = 512;
export const COMET_R = 220;
/** How far round the circle the comet's tail reaches, in radians. */
const COMET_TAIL = 0.62;
const SIGIL = 512;
const STAR = 48;

/** The legend palette: one colour of light per family of skills. */
export const GLOW = {
  arcane: 0xd47bff,
  fire: 0xff8a3a,
  frost: 0x86e4ff,
  storm: 0xaab6ff,
  gold: 0xffc75a,
  /** The Warrior's neon (owner 2026-12-06 round 3: magenta light like the reference, src/render/neonBlade.ts). */
  blade: 0xe055ff,
  pink: 0xff8cee,
  ruby: 0xff4d6d,
} as const;
const COLORS: readonly number[] = Object.values(GLOW);

/** The colour of a skill's light. */
export function skillGlow(skill: SkillId | undefined): number {
  switch (skill) {
    case 'fireball':
    case 'meteor':
      return GLOW.fire;
    case 'frostRing':
    case 'iceLance':
      return GLOW.frost;
    case 'chainLightning':
    case 'thunderStorm':
      return GLOW.storm;
    case 'magicBolt':
    case 'manaShield':
    case 'blink':
      return GLOW.arcane;
    // Every Warrior skill shares the one neon colour.
    default:
      return GLOW.blade;
  }
}

/** Makes the soft textures once per game. They are smooth (LINEAR), not pixel art. */
export function makeLegendTextures(scene: Phaser.Scene): void {
  const canvas = (key: string, size: number, draw: (ctx: CanvasRenderingContext2D) => void): void => {
    if (scene.textures.exists(key)) return;
    const texture = scene.textures.createCanvas(key, size, size);
    if (!texture) return;
    draw(texture.getContext());
    texture.refresh();
    texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    texture.setSmoothPixelArt(false);
  };
  const radial = (ctx: CanvasRenderingContext2D, size: number, stops: readonly [number, number][]): void => {
    const c = size / 2;
    const g = ctx.createRadialGradient(c, c, 0, c, c, c);
    for (const [at, a] of stops) g.addColorStop(at, `rgba(255,255,255,${a})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  };
  canvas(LEGEND_TEX.soft, SOFT, (ctx) => radial(ctx, SOFT, [[0, 1], [0.18, 0.62], [0.45, 0.2], [0.72, 0.06], [1, 0]]));
  canvas(LEGEND_TEX.dot, DOT, (ctx) => radial(ctx, DOT, [[0, 1], [0.3, 0.75], [0.6, 0.22], [1, 0]]));
  canvas(LEGEND_TEX.ring, RING, (ctx) =>
    radial(ctx, RING, [[0, 0], [0.55, 0.05], [0.76, 0.18], [RING_EDGE, 1], [0.93, 0.28], [1, 0]]),
  );
  canvas(LEGEND_TEX.comet, COMET, (ctx) => {
    const c = COMET / 2;
    ctx.lineCap = 'round';
    ctx.shadowColor = 'rgba(255,255,255,0.9)';
    ctx.shadowBlur = 14;
    const steps = 48;
    for (let i = 0; i < steps; i++) {
      const t0 = i / steps;
      const t1 = (i + 1) / steps;
      ctx.strokeStyle = `rgba(255,255,255,${Math.pow(t1, 1.7) * 0.9})`;
      ctx.lineWidth = 3 + 15 * Math.pow(t1, 1.3);
      ctx.beginPath();
      ctx.arc(c, c, COMET_R, -COMET_TAIL * (1 - t0), -COMET_TAIL * (1 - t1));
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
    const hx = c + COMET_R;
    const head = ctx.createRadialGradient(hx, c, 0, hx, c, 22);
    head.addColorStop(0, 'rgba(255,255,255,1)');
    head.addColorStop(0.4, 'rgba(255,255,255,0.55)');
    head.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = head;
    ctx.fillRect(hx - 24, c - 24, 48, 48);
  });
  canvas(LEGEND_TEX.sigilOuter, SIGIL, (ctx) => drawSigilOuter(ctx, SIGIL / 2));
  canvas(LEGEND_TEX.sigilInner, SIGIL, (ctx) => drawSigilInner(ctx, SIGIL / 2));
  canvas(LEGEND_TEX.star, STAR, (ctx) => {
    const c = STAR / 2;
    const s = c - 4;
    const w = s * 0.15;
    ctx.shadowColor = 'rgba(255,255,255,0.9)';
    ctx.shadowBlur = 6;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(c, c - s);
    ctx.quadraticCurveTo(c + w, c - w, c + s, c);
    ctx.quadraticCurveTo(c + w, c + w, c, c + s);
    ctx.quadraticCurveTo(c - w, c + w, c - s, c);
    ctx.quadraticCurveTo(c - w, c - w, c, c - s);
    ctx.closePath();
    ctx.fill();
  });
}

/** The magic circle's outer ring: three rings with a band of our own small glyph marks between them. */
function drawSigilOuter(ctx: CanvasRenderingContext2D, c: number): void {
  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(255,255,255,0.8)';
  ctx.shadowBlur = 8;
  const circle = (r: number, width: number): void => {
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.stroke();
  };
  circle(244, 4);
  circle(230, 1.5);
  circle(198, 2.5);
  // The glyph band: four small marks in turn (a ring, a tick, a diamond, a little sun), 32 round the circle.
  const marks = 32;
  for (let k = 0; k < marks; k++) {
    const a = (k / marks) * Math.PI * 2;
    const r = 214;
    const x = c + Math.cos(a) * r;
    const y = c + Math.sin(a) * r;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a + Math.PI / 2);
    ctx.lineWidth = 2;
    switch (k % 4) {
      case 0:
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.stroke();
        break;
      case 1:
        ctx.beginPath();
        ctx.moveTo(0, -8);
        ctx.lineTo(0, 8);
        ctx.moveTo(-4, -3);
        ctx.lineTo(4, -3);
        ctx.stroke();
        break;
      case 2:
        ctx.beginPath();
        ctx.moveTo(0, -7);
        ctx.lineTo(5, 0);
        ctx.lineTo(0, 7);
        ctx.lineTo(-5, 0);
        ctx.closePath();
        ctx.stroke();
        break;
      default:
        ctx.beginPath();
        ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
        ctx.fill();
        for (let r2 = 0; r2 < 4; r2++) {
          const b = (r2 / 4) * Math.PI * 2;
          ctx.moveTo(Math.cos(b) * 4, Math.sin(b) * 4);
          ctx.lineTo(Math.cos(b) * 8, Math.sin(b) * 8);
        }
        ctx.stroke();
        break;
    }
    ctx.restore();
  }
  // Twelve longer ticks reaching in from the inner ring.
  ctx.lineWidth = 2.5;
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2 + Math.PI / 32;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * 198, c + Math.sin(a) * 198);
    ctx.lineTo(c + Math.cos(a) * 178, c + Math.sin(a) * 178);
    ctx.stroke();
  }
}

/** The magic circle's heart: a ring of small circles, a dashed ring and the game's sun with sixteen rays. */
function drawSigilInner(ctx: CanvasRenderingContext2D, c: number): void {
  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(255,255,255,0.8)';
  ctx.shadowBlur = 8;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(c, c, 158, 0, Math.PI * 2);
  ctx.stroke();
  // Eight small circles riding on that ring.
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(c + Math.cos(a) * 158, c + Math.sin(a) * 158, 11, 0, Math.PI * 2);
    ctx.stroke();
  }
  // A dashed ring.
  ctx.lineWidth = 2.5;
  const dashes = 28;
  for (let k = 0; k < dashes; k++) {
    const a = (k / dashes) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(c, c, 112, a, a + (Math.PI * 2) / dashes / 2);
    ctx.stroke();
  }
  // The sun: a round core and sixteen rays, long and short in turn.
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(c, c, 46, 0, Math.PI * 2);
  ctx.stroke();
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    const long = k % 2 === 0;
    const r1 = 54;
    const r2 = long ? 96 : 74;
    const w = long ? 0.07 : 0.09;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a - w) * r1, c + Math.sin(a - w) * r1);
    ctx.lineTo(c + Math.cos(a) * r2, c + Math.sin(a) * r2);
    ctx.lineTo(c + Math.cos(a + w) * r1, c + Math.sin(a + w) * r1);
    ctx.closePath();
    ctx.fill();
  }
}

interface Flash {
  image: Phaser.GameObjects.Image;
  time: number;
  life: number;
  from: number;
  to: number;
  alpha: number;
}

/**
 * The legend's particles and soft flashes: bursts of sparks, rising embers, trails behind shots, blooming glows and
 * shockwave rings. One emitter per colour and kind; flashes come from a pool. Counts follow the graphics quality setting.
 */
export class LegendLight {
  private readonly scene: Phaser.Scene;
  private readonly add: <T extends Phaser.GameObjects.GameObject>(object: T) => T;
  private readonly sparks = new Map<number, Phaser.GameObjects.Particles.ParticleEmitter>();
  private readonly embers = new Map<number, Phaser.GameObjects.Particles.ParticleEmitter>();
  private readonly stars = new Map<number, Phaser.GameObjects.Particles.ParticleEmitter>();
  private readonly flashes: Flash[] = [];
  private readonly spare: Phaser.GameObjects.Image[] = [];
  /** Share of every burst drawn (graphics quality). */
  readonly share: number;

  constructor(scene: Phaser.Scene, add: <T extends Phaser.GameObjects.GameObject>(object: T) => T, depth: number) {
    this.scene = scene;
    this.add = add;
    this.share = VFX_QUALITY[loadSettings().quality].share;
    const cap = Math.round(220 * this.share);
    for (const color of COLORS) {
      // Sparks: quick, flying out and fading.
      this.sparks.set(
        color,
        add(
          scene.add.particles(0, 0, LEGEND_TEX.dot, {
            emitting: false,
            speed: { min: 90, max: 330 },
            angle: { min: 0, max: 360 },
            lifespan: { min: 260, max: 560 },
            scale: { start: 0.55, end: 0 },
            alpha: { start: 1, end: 0 },
            tint: color,
            blendMode: Phaser.BlendModes.ADD,
            maxAliveParticles: cap,
          }),
        ).setDepth(depth),
      );
      // Embers: slow, drifting up, lasting a little longer.
      this.embers.set(
        color,
        add(
          scene.add.particles(0, 0, LEGEND_TEX.dot, {
            emitting: false,
            speed: { min: 10, max: 60 },
            angle: { min: 200, max: 340 },
            gravityY: -40,
            lifespan: { min: 420, max: 900 },
            scale: { start: 0.42, end: 0.05 },
            alpha: { start: 0.95, end: 0 },
            tint: color,
            blendMode: Phaser.BlendModes.ADD,
            maxAliveParticles: cap,
          }),
        ).setDepth(depth),
      );
    }
    // Sparkles: four-point stars that pop out, turn a little and fade (the Warrior's neon skills).
    for (const color of [GLOW.blade, GLOW.pink]) {
      this.stars.set(
        color,
        add(
          scene.add.particles(0, 0, LEGEND_TEX.star, {
            emitting: false,
            speed: { min: 30, max: 170 },
            angle: { min: 0, max: 360 },
            rotate: { min: -25, max: 25 },
            lifespan: { min: 340, max: 720 },
            scale: { start: 0.62, end: 0 },
            alpha: { start: 1, end: 0.2 },
            tint: [color, 0xffffff],
            blendMode: Phaser.BlendModes.ADD,
            maxAliveParticles: cap,
          }),
        ).setDepth(depth),
      );
    }
  }

  /** A pop of four-point sparkles at x,y (the Warrior's colours; others fall back to sparks). */
  twinkle(x: number, y: number, color: number, count: number): void {
    const n = Math.round(count * this.share);
    if (n <= 0) return;
    const emitter = this.stars.get(color);
    if (emitter) emitter.explode(n, x, y);
    else this.sparks.get(color)?.explode(n, x, y);
  }

  /** A burst of sparks (and some embers) at x,y. */
  burst(x: number, y: number, color: number, count: number, embers = Math.round(count / 2)): void {
    const n = Math.round(count * this.share);
    const m = Math.round(embers * this.share);
    if (n > 0) this.sparks.get(color)?.explode(n, x, y);
    if (m > 0) this.embers.get(color)?.explode(m, x, y);
  }

  /** A few embers left behind a moving thing; call every frame with the frame's seconds. */
  trail(x: number, y: number, color: number, dt: number, perSecond = 40): void {
    const n = dt * perSecond * this.share;
    const whole = Math.floor(n) + (Math.random() < n - Math.floor(n) ? 1 : 0);
    if (whole > 0) this.embers.get(color)?.explode(whole, x, y);
  }

  /** A soft glow that blooms from `from` to `to` world px across and fades over `life` seconds. */
  flash(x: number, y: number, color: number, from: number, to: number, life: number, depth: number, alpha = 0.75): void {
    this.flashImage(LEGEND_TEX.soft, SOFT, x, y, color, from, to, life, depth, alpha);
  }

  /** A shockwave ring growing to `radius` world px. */
  shock(x: number, y: number, color: number, radius: number, life: number, depth: number, alpha = 0.9): void {
    const fit = (RING / 2) * RING_EDGE;
    this.flashImage(LEGEND_TEX.ring, RING, x, y, color, radius * 0.25 * (RING / 2 / fit) * 2, radius * (RING / 2 / fit) * 2, life, depth, alpha);
  }

  private flashImage(key: string, size: number, x: number, y: number, color: number, from: number, to: number, life: number, depth: number, alpha: number): void {
    const image = (this.spare.pop() ?? this.add(this.scene.add.image(0, 0, key)))
      .setTexture(key)
      .setPosition(x, y)
      .setTint(color)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(from / size)
      .setAlpha(alpha)
      .setDepth(depth)
      .setVisible(true);
    this.flashes.push({ image, time: 0, life: Math.max(0.05, life), from: from / size, to: to / size, alpha });
  }

  step(dt: number): void {
    let write = 0;
    for (const f of this.flashes) {
      f.time += dt;
      const k = f.time / f.life;
      if (k >= 1) {
        f.image.setVisible(false);
        this.spare.push(f.image);
        continue;
      }
      this.flashes[write++] = f;
      const e = 1 - Math.pow(1 - k, 3);
      f.image.setScale(f.from + (f.to - f.from) * e).setAlpha(f.alpha * (1 - k) * (1 - k * 0.3));
    }
    this.flashes.length = write;
  }

  destroy(): void {
    for (const e of this.sparks.values()) e.destroy();
    for (const e of this.embers.values()) e.destroy();
    for (const e of this.stars.values()) e.destroy();
    for (const f of this.flashes) f.image.destroy();
    for (const image of this.spare) image.destroy();
    this.sparks.clear();
    this.embers.clear();
    this.stars.clear();
    this.flashes.length = 0;
    this.spare.length = 0;
  }
}
