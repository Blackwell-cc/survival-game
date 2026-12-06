import Phaser from 'phaser';
import type { MonsterId } from '../data/monsters';
import { MAX_SKILL_LEVEL, type SkillId } from '../data/skills';
import type { Effect, Projectile, ProjectileKind } from '../sim/types';
import { DT } from '../sim/constants';
import { ORBIT_SPEED, orbitBlades } from '../sim/skills';
import type { World } from '../sim/world';
import { MONSTER_SPLASH, SKILL_COLOR } from './looks';
import { MAGE_FX } from './mageFxArt';
import { loadSettings, type Quality } from '../settings';

/**
 * Skill effects drawn in code: particles, soft glows, shock rings, ground marks and afterimages.
 * Everything here is looks only; the sim (src/sim) decides what hits. Skills look bigger and brighter
 * as they level up, and a skill at its top level gets a "max form" with gold colours and an extra layer.
 */

/** Shots and swings are drawn this far above the ground point, at chest height. */
export const LIFT = 18;

export const VFX_TEX = { glow: 'vfx-glow' } as const;

const GLOW_SIZE = 64;
/**
 * Effect budgets per graphics quality (Settings → Graphics): how many particles, soft glows and afterimages
 * may be alive at once, and what share of each burst is drawn. High is the game as designed.
 */
export const VFX_QUALITY: Record<Quality, { particles: number; glows: number; ghosts: number; share: number }> = {
  high: { particles: 1100, glows: 140, ghosts: 24, share: 1 },
  medium: { particles: 650, glows: 70, ghosts: 12, share: 0.65 },
  low: { particles: 280, glows: 24, ghosts: 4, share: 0.35 },
};
/** Hit sparks and kill bursts per frame; criticals always get theirs. */
const MAX_HITS_PER_FRAME = 10;
/** Critical hit bursts are bigger; they get their own allowance so a crit storm on a big horde stays cheap. */
const MAX_CRIT_HITS_PER_FRAME = 8;
const MAX_KILLS_PER_FRAME = 12;
const GOLD = 0xffd34d;
const WHITE = 0xffffff;
/** Depth just above the ground tiles and below every shadow (see RunScene DEPTH). */
const GROUND_DEPTH = -1.9e6;
const TOP_DEPTH = 1e7;

const SHOT_SKILL: Record<ProjectileKind, SkillId> = { bolt: 'magicBolt', fireball: 'fireball', wave: 'swordWave', lance: 'iceLance' };

type Shape = 'square' | 'streak' | 'star' | 'circle' | 'shard' | 'spikes';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  drag: number;
  life: number;
  maxLife: number;
  size: number;
  endSize: number;
  color: number;
  endColor: number;
  alpha: number;
  add: boolean;
  shape: Shape;
}

interface BurstOptions {
  count: number;
  x: number;
  y: number;
  /** Random offset of each start point. */
  jitter?: number;
  speed: [number, number];
  /** Centre direction in radians; with `spread`, particles fly inside that cone. Full circle otherwise. */
  angle?: number;
  spread?: number;
  life: [number, number];
  size: [number, number];
  /** End size as a share of the start size (default 0.3; above 1 grows, e.g. smoke). */
  endSize?: number;
  colors: number[];
  endColor?: number;
  gravity?: number;
  drag?: number;
  /** Extra upward start speed. */
  rise?: number;
  add?: boolean;
  shape?: Shape;
  alpha?: number;
}

interface Glow {
  image: Phaser.GameObjects.Image;
  life: number;
  maxLife: number;
  radius: number;
  grow: number;
  alpha: number;
  sx: number;
  sy: number;
}

interface Ring {
  x: number;
  y: number;
  r0: number;
  r1: number;
  width: number;
  color: number;
  alpha: number;
  delay: number;
  life: number;
  maxLife: number;
}

interface Mark {
  kind: 'scorch' | 'cracks' | 'frost';
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  /** Crack polylines as flat x,y lists. */
  lines: number[][];
  hot: boolean;
}

interface Ghost {
  sprite: Phaser.GameObjects.Sprite;
  life: number;
  maxLife: number;
}

export interface VfxFrame {
  /** Interpolation between the last two sim ticks, as RunScene draws everything else. */
  alpha: number;
  /** Seconds since the last frame; 0 while paused or choosing (everything holds still). */
  dt: number;
  clock: number;
  hx: number;
  hy: number;
}

export function makeVfxTextures(scene: Phaser.Scene): void {
  if (scene.textures.exists(VFX_TEX.glow)) return;
  const texture = scene.textures.createCanvas(VFX_TEX.glow, GLOW_SIZE, GLOW_SIZE);
  if (!texture) return;
  const ctx = texture.getContext();
  const c = GLOW_SIZE / 2;
  const gradient = ctx.createRadialGradient(c, c, 0, c, c, c);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.25, 'rgba(255,255,255,0.55)');
  gradient.addColorStop(0.6, 'rgba(255,255,255,0.15)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, GLOW_SIZE, GLOW_SIZE);
  texture.refresh();
  // A soft glow wants smooth edges even in a pixel-art game.
  texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
  texture.setSmoothPixelArt(false);
}

export class Vfx {
  private readonly scene: Phaser.Scene;
  private readonly world: World;
  private readonly hero: Phaser.GameObjects.Sprite;
  private readonly add: <T extends Phaser.GameObjects.GameObject>(object: T) => T;
  /** Under every sprite: scorch marks, cracks, frost marks. */
  private readonly groundG: Phaser.GameObjects.Graphics;
  /** On top, normal colours: slash bodies, smoke, debris, droplets. */
  private readonly fxG: Phaser.GameObjects.Graphics;
  /** On top, added light: sparks, flames, lightning, edges. */
  private readonly addG: Phaser.GameObjects.Graphics;
  private particles: Particle[] = [];
  private spare: Particle[] = [];
  private glows: Glow[] = [];
  private spareGlows: Phaser.GameObjects.Image[] = [];
  private rings: Ring[] = [];
  private marks: Mark[] = [];
  private ghosts: Ghost[] = [];
  private spareGhosts: Phaser.GameObjects.Sprite[] = [];
  private shotGlows: Phaser.GameObjects.Image[] = [];
  /** Glows that follow the hero: War Cry, Mana Shield. */
  private buffGlow: Phaser.GameObjects.Image;
  private shieldGlow: Phaser.GameObjects.Image;
  private seen = new WeakSet<Effect>();
  /** Skills the prologue's legend art draws instead (src/render/prologueArt.ts): their code-drawn effects are skipped. */
  legendSkills: ReadonlySet<SkillId> = new Set();
  private hitsThisFrame = 0;
  private critHitsThisFrame = 0;
  private killsThisFrame = 0;
  private ghostTimer = 0;
  private readonly budget = VFX_QUALITY[loadSettings().quality];

  constructor(
    scene: Phaser.Scene,
    world: World,
    hero: Phaser.GameObjects.Sprite,
    add: <T extends Phaser.GameObjects.GameObject>(object: T) => T,
  ) {
    this.scene = scene;
    this.world = world;
    this.hero = hero;
    this.add = add;
    makeVfxTextures(scene);
    this.groundG = add(scene.add.graphics()).setDepth(GROUND_DEPTH);
    this.fxG = add(scene.add.graphics()).setDepth(TOP_DEPTH - 2);
    this.addG = add(scene.add.graphics()).setDepth(TOP_DEPTH - 1).setBlendMode(Phaser.BlendModes.ADD);
    this.buffGlow = this.makeGlowImage(GROUND_DEPTH + 1);
    this.shieldGlow = this.makeGlowImage(TOP_DEPTH - 3);
  }

  /** The level of a skill the hero owns (1 when not owned, e.g. a monster's blast). */
  levelOf(id: SkillId | undefined): number {
    if (!id) return 1;
    const p = this.world.player;
    if (p.basic.id === id) return p.basic.level;
    return p.skills.find((s) => s.id === id)?.level ?? 1;
  }

  /** Shot sprites grow a little with their skill's level. */
  shotScale(kind: ProjectileKind): number {
    const level = this.levelOf(SHOT_SKILL[kind]);
    return 1 + 0.1 * (level - 1) + (level >= MAX_SKILL_LEVEL ? 0.15 : 0);
  }

  update(frame: VfxFrame): void {
    this.hitsThisFrame = 0;
    this.critHitsThisFrame = 0;
    this.killsThisFrame = 0;
    this.groundG.clear();
    this.fxG.clear();
    this.addG.clear();
    for (const fx of this.world.effects) {
      if (this.legendSkills.size > 0 && coveredByLegend(fx, this.legendSkills)) continue;
      if (!this.seen.has(fx)) {
        this.seen.add(fx);
        this.spawnEffect(fx);
      }
      this.drawEffect(fx);
    }
    this.drawShots(frame);
    this.drawStrikes(frame);
    this.drawHeroAuras(frame);
    this.stepMarks(frame.dt);
    this.stepRings(frame.dt);
    this.stepGlows(frame.dt);
    this.stepGhosts(frame.dt);
    this.stepParticles(frame.dt);
  }

  // ---------------------------------------------------------------- events from RunScene

  /** Sparks where a monster was hit; a critical also leaves a red-orange splat. */
  hit(x: number, y: number, crit: boolean): void {
    if (crit ? this.critHitsThisFrame++ >= MAX_CRIT_HITS_PER_FRAME : this.hitsThisFrame++ >= MAX_HITS_PER_FRAME) return;
    const cy = y + 10;
    this.burst({
      count: crit ? 7 : 3, x, y: cy, jitter: 4, speed: crit ? [120, 220] : [80, 170], life: [0.12, 0.24], size: [2, 3],
      colors: crit ? [0xffe08a, 0xffb347, WHITE] : [WHITE, 0xfff2b0], add: true, shape: 'streak', drag: 4,
    });
    this.glow(x, cy, crit ? 0xffa040 : 0xfff2c0, crit ? 18 : 10, crit ? 0.14 : 0.08, { alpha: crit ? 0.9 : 0.6 });
    if (crit) {
      this.burst({
        count: 1, x, y: cy, speed: [0, 0], life: [0.16, 0.16], size: [14, 14], endSize: 1.25,
        colors: [0xff5a2a], shape: 'spikes', alpha: 0.8,
      });
    }
  }

  /** A monster pops into droplets of its own colour. */
  kill(x: number, y: number, scale: number, monster: MonsterId): void {
    if (scale < 2 && this.killsThisFrame++ >= MAX_KILLS_PER_FRAME) return;
    const colors = MONSTER_SPLASH[monster];
    const big = Math.sqrt(scale);
    this.burst({
      count: Math.min(40, Math.round(6 + 3 * scale)), x, y: y - 6, jitter: 4 * big, speed: [50 * big, 130 * big], rise: 90,
      gravity: 380, life: [0.35, 0.6], size: [2, 2 + Math.min(3, scale)], endSize: 0.6, colors,
    });
    this.ring(x, y - 6, WHITE, 3, 12 * scale, 0.18, 2, 0.7);
    this.glow(x, y - 6, colors[0], 14 * scale, 0.16, { alpha: 0.5 });
  }

  /** A kill-chain milestone: a gold ring and a spray of stars round the hero, bigger for bigger chains. */
  comboBurst(milestone: number): void {
    const { x, y } = this.world.player;
    const big = Math.min(2, 0.8 + Math.log10(milestone) / 3);
    this.ring(x, y - 10, GOLD, 12, 70 * big, 0.4, 4, 0.95);
    this.glow(x, y - 20, GOLD, 34 * big, 0.3, { grow: 1.3, alpha: 0.55 });
    this.burst({
      count: Math.round(14 * big), x, y: y - 24, jitter: 10, speed: [80, 200 * big], rise: 60, drag: 2, life: [0.35, 0.7], size: [2, 4],
      colors: [GOLD, WHITE, 0xffb347], add: true, shape: 'star',
    });
  }

  /** A skill reached its top level: a pillar of gold light on the hero. */
  maxForm(id: SkillId): void {
    const { x, y } = this.world.player;
    const color = SKILL_COLOR[id];
    // The painted pillar (src/render/paintedFx.ts) stands in for the tall glow when its sheet loaded.
    if (!this.scene.textures.exists(MAGE_FX.maxFormPillar.key)) this.glow(x, y - 40, GOLD, 46, 0.9, { sx: 0.55, sy: 2.6, alpha: 0.9 });
    this.glow(x, y - 16, color, 60, 0.6, { grow: 1.4, alpha: 0.6 });
    this.ring(x, y, GOLD, 10, 96, 0.6, 5);
    this.ring(x, y, color, 10, 70, 0.5, 3, 0.9, 0.15);
    this.burst({
      count: 34, x, y: y - 20, jitter: 14, speed: [40, 170], rise: 70, drag: 1.6, life: [0.6, 1.1], size: [3, 5],
      colors: [GOLD, WHITE, color], add: true, shape: 'star',
    });
  }

  /** A chest flies open: a fountain of sparkles (gold ones bigger) and a flash. */
  chestOpen(x: number, y: number, gold: boolean): void {
    const color = gold ? GOLD : 0xfff0b8;
    this.glow(x, y - 14, color, gold ? 46 : 32, 0.35, { grow: 1.3, alpha: 0.85 });
    this.ring(x, y - 6, color, 6, gold ? 60 : 42, 0.35, 3);
    this.burst({
      count: gold ? 30 : 18, x, y: y - 16, jitter: 8, speed: [40, 140], angle: -Math.PI / 2, spread: 1.6, rise: 60,
      gravity: 160, drag: 1.2, life: [0.5, 0.9], size: [2, 4], colors: gold ? [GOLD, WHITE, 0xffb347] : [0xfff0b8, WHITE, GOLD],
      add: true, shape: 'star',
    });
  }

  /** A crate or barrel bursts into wooden splinters and a puff of dust. */
  crateBreak(x: number, y: number, barrel: boolean): void {
    const wood = barrel ? [0x9a5a2e, 0x6b3a1f, 0xc98a4b] : [0xb07a44, 0x7a4f2a, 0xd9a566];
    this.burst({
      count: 14, x, y: y - 12, jitter: 8, speed: [70, 170], rise: 110, gravity: 520, life: [0.4, 0.7], size: [2, 4],
      endSize: 0.8, colors: wood, shape: 'shard',
    });
    this.burst({
      count: 6, x, y: y - 6, jitter: 10, speed: [10, 40], rise: 20, drag: 2, life: [0.4, 0.6], size: [5, 8], endSize: 1.6,
      colors: [0xd8cdb8, 0xb9ac94], alpha: 0.55,
    });
  }

  /** The bomb: a white flash and a shock ring that sweeps across the whole screen. */
  bomb(x: number, y: number, radius: number): void {
    this.glow(x, y - 10, 0xfff2c0, 90, 0.45, { grow: 2.4, alpha: 0.95 });
    this.ring(x, y, 0xfff2c0, 20, radius, 0.55, 10, 0.85);
    this.ring(x, y, 0xff9a3d, 10, radius * 0.75, 0.5, 6, 0.8, 0.06);
    this.burst({
      count: 40, x, y: y - 10, jitter: 10, speed: [160, 360], drag: 2.2, life: [0.4, 0.8], size: [3, 5],
      colors: [0xffe08a, 0xffb347, WHITE], add: true, shape: 'streak',
    });
  }

  /**
   * Slime goo hits the ground (src/render/slimeFx.ts): a flat ring of goo, droplets thrown up that fall back, and a soft glow
   * of the goo's colour. `colors` are [main, dark, light]; `hot` adds embers (the boom slime).
   */
  gooSplash(x: number, y: number, radius: number, colors: readonly number[], hot = false): void {
    const big = Math.sqrt(Math.max(1, radius / 26));
    this.ring(x, y, colors[2], radius * 0.25, radius * 1.05, 0.32, 3 * big, 0.75);
    this.ring(x, y, colors[0], radius * 0.15, radius * 0.8, 0.4, 5 * big, 0.55, 0.05);
    this.burst({
      count: Math.min(36, Math.round(10 * big + radius / 6)), x, y: y - 4, jitter: radius * 0.3, speed: [50 * big, 150 * big], rise: 110,
      gravity: 420, life: [0.35, 0.7], size: [2, 4 + big], endSize: 0.5, colors: [...colors],
    });
    this.glow(x, y - 6, colors[0], radius * 0.9, 0.22, { alpha: 0.45 });
    if (hot) {
      this.burst({
        count: 14, x, y: y - 8, jitter: radius * 0.2, speed: [90, 220], rise: 140, gravity: 300, life: [0.4, 0.8], size: [2, 2],
        colors: [0xffe08a, 0xffb347, WHITE], add: true, shape: 'streak',
      });
      this.mark('scorch', x, y, radius * 0.7, 2.2, true);
    }
  }

  /** The hero drinks a potion: green light and bubbles rising. */
  potion(): void {
    const { x, y } = this.world.player;
    this.glow(x, y - 20, 0x5ad16a, 40, 0.5, { grow: 1.3, alpha: 0.7 });
    this.ring(x, y, 0x8ff09c, 8, 40, 0.4, 3);
    this.burst({
      count: 18, x, y: y - 6, jitter: 14, speed: [10, 40], rise: 90, drag: 1.5, life: [0.5, 0.9], size: [2, 4],
      colors: [0x8ff09c, 0x5ad16a, WHITE], add: true, shape: 'circle',
    });
  }

  // ---------------------------------------------------------------- building blocks

  private burst(o: BurstOptions): void {
    // Lower quality draws a share of every burst (rounded by chance, so small bursts still show sometimes).
    const want = o.count * this.budget.share;
    const count = Math.floor(want) + (Math.random() < want % 1 ? 1 : 0);
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= this.budget.particles) return;
      const p = this.spare.pop() ?? ({} as Particle);
      const angle = o.spread !== undefined ? (o.angle ?? 0) + (Math.random() - 0.5) * o.spread : Math.random() * Math.PI * 2;
      const speed = range(o.speed);
      const jitter = o.jitter ?? 0;
      p.x = o.x + (Math.random() - 0.5) * 2 * jitter;
      p.y = o.y + (Math.random() - 0.5) * 2 * jitter;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed - (o.rise ?? 0);
      p.gravity = o.gravity ?? 0;
      p.drag = o.drag ?? 0;
      p.maxLife = p.life = range(o.life);
      p.size = range(o.size);
      p.endSize = p.size * (o.endSize ?? 0.3);
      p.color = o.colors[Math.floor(Math.random() * o.colors.length)];
      p.endColor = o.endColor ?? p.color;
      p.alpha = o.alpha ?? 1;
      p.add = o.add ?? false;
      p.shape = o.shape ?? 'square';
      this.particles.push(p);
    }
  }

  private makeGlowImage(depth: number): Phaser.GameObjects.Image {
    return this.add(this.scene.add.image(0, 0, VFX_TEX.glow))
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(depth)
      .setVisible(false);
  }

  /** A soft light that fades out (and can swell). `sx`/`sy` stretch it, e.g. into a pillar. */
  private glow(
    x: number, y: number, color: number, radius: number, life: number,
    o: { grow?: number; alpha?: number; sx?: number; sy?: number } = {},
  ): void {
    if (this.glows.length >= this.budget.glows) return;
    const image = this.spareGlows.pop() ?? this.makeGlowImage(TOP_DEPTH - 3);
    image.setPosition(x, y).setTint(color).setVisible(true);
    this.glows.push({ image, life, maxLife: life, radius, grow: o.grow ?? 1.25, alpha: o.alpha ?? 0.8, sx: o.sx ?? 1, sy: o.sy ?? 1 });
  }

  /** A shock ring that spreads from r0 to r1 and thins out; `delay` holds it back a moment. */
  private ring(x: number, y: number, color: number, r0: number, r1: number, life: number, width: number, alpha = 0.9, delay = 0): void {
    this.rings.push({ x, y, r0, r1, width, color, alpha, delay, life, maxLife: life });
  }

  /** A fading copy of the hero's current frame, where the hero is now or at (x, y). */
  private ghost(color: number, life: number, x = this.hero.x, y = this.hero.y): void {
    if (this.ghosts.length >= this.budget.ghosts) return;
    const hero = this.hero;
    const sprite = this.spareGhosts.pop() ?? this.add(this.scene.add.sprite(0, 0, hero.texture.key)).setBlendMode(Phaser.BlendModes.ADD);
    sprite
      .setTexture(hero.texture.key, hero.frame.name)
      .setOrigin(hero.originX, hero.originY)
      .setScale(hero.scaleX, hero.scaleY)
      .setPosition(x, y)
      .setFlipX(hero.flipX)
      .setDepth(hero.depth - 1)
      .setTint(color)
      .setTintMode(Phaser.TintModes.FILL)
      .setVisible(true);
    this.ghosts.push({ sprite, life, maxLife: life });
  }

  /** Jagged ground cracks spreading from a point, with a few side branches and a small crater. */
  private cracks(x: number, y: number, radius: number, count: number, hot: boolean, life: number): void {
    const lines: number[][] = [];
    const SEGMENTS = 5;
    for (let k = 0; k < count; k++) {
      const angle = (k / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.6;
      const step = (radius * (0.3 + Math.random() * 0.3)) / SEGMENTS;
      const line = [x, y];
      let px = x;
      let py = y;
      for (let s = 1; s <= SEGMENTS; s++) {
        const a = angle + (Math.random() - 0.5) * 1.1;
        px += Math.cos(a) * step;
        py += Math.sin(a) * step * 0.75;
        line.push(px, py);
        if ((s === 2 || s === 3) && Math.random() < 0.5) {
          const b = a + (Math.random() < 0.5 ? -0.9 : 0.9);
          lines.push([px, py, px + Math.cos(b) * step * 1.4, py + Math.sin(b) * step * 1.05]);
        }
      }
      lines.push(line);
    }
    this.marks.push({ kind: 'cracks', x, y, radius, life, maxLife: life, lines, hot });
  }

  private mark(kind: 'scorch' | 'frost', x: number, y: number, radius: number, life: number, hot = false): void {
    this.marks.push({ kind, x, y, radius, life, maxLife: life, lines: [], hot });
  }

  /** A crescent: thick in the middle, pointed at both ends (slashes, spinning blades). */
  private crescent(
    g: Phaser.GameObjects.Graphics, cx: number, cy: number, radius: number, thickness: number,
    a0: number, a1: number, color: number, alpha: number,
  ): void {
    if (alpha <= 0.01 || thickness <= 0.5) return;
    const steps = 14;
    g.fillStyle(color, alpha);
    g.beginPath();
    for (let i = 0; i <= steps; i++) {
      const a = a0 + ((a1 - a0) * i) / steps;
      if (i === 0) g.moveTo(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
      else g.lineTo(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
    }
    for (let i = steps; i >= 0; i--) {
      const f = i / steps;
      const a = a0 + (a1 - a0) * f;
      const r = radius - thickness * Math.sin(Math.PI * f);
      g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    g.closePath();
    g.fillPath();
  }

  /**
   * A sword blade of light: a dark rim so it reads on any ground, a coloured glow, a pale body and a
   * white cutting edge.
   */
  private blade(
    cx: number, cy: number, radius: number, thick: number, a0: number, a1: number, glow: number, body: number, vis: number,
  ): void {
    this.crescent(this.fxG, cx, cy, radius + 1.5, thick + 3, a0 - 0.03, a1 + 0.03, 0x1e1630, 0.4 * vis);
    this.crescent(this.addG, cx, cy, radius * 1.05, thick * 1.9, a0, a1, glow, 0.45 * vis);
    this.crescent(this.fxG, cx, cy, radius, thick, a0, a1, body, 0.95 * vis);
    this.crescent(this.addG, cx, cy, radius, thick * 0.35, a0, a1, WHITE, vis);
  }

  /** Emits `rate` particles per second on average, whatever the frame rate. */
  private trail(rate: number, dt: number, o: BurstOptions): void {
    const want = rate * dt;
    const count = Math.floor(want) + (Math.random() < want % 1 ? 1 : 0);
    if (count > 0) this.burst({ ...o, count });
  }

  // ---------------------------------------------------------------- skill effects

  private effectLevel(fx: Effect): number {
    switch (fx.kind) {
      case 'arc':
      case 'ring':
      case 'dash':
        return this.levelOf(fx.skill);
      case 'chain':
        return this.levelOf('chainLightning');
      case 'blast':
        return this.levelOf(fx.skill);
      case 'fireRing':
        return this.levelOf('fireball');
      case 'frostSummon':
      case 'frostShatter':
      case 'frostFreeze':
        return this.levelOf('frostRing');
      case 'boltHit':
        return this.levelOf('magicBolt');
      case 'telegraph':
        return 1;
    }
  }

  /** One-off bursts the moment an effect appears. */
  private spawnEffect(fx: Effect): void {
    const level = this.effectLevel(fx);
    const maxed = level >= MAX_SKILL_LEVEL;
    switch (fx.kind) {
      case 'arc':
        this.spawnArc(fx, level, maxed);
        break;
      case 'ring':
        this.spawnRing(fx, level, maxed);
        break;
      case 'chain': {
        const color = maxed ? 0xd9a6ff : SKILL_COLOR.chainLightning;
        for (let i = 2; i < fx.points.length; i += 2) {
          const x = fx.points[i];
          const y = fx.points[i + 1] - LIFT;
          this.glow(x, y, color, 16 + level * 2, 0.16);
          this.burst({
            count: 4 + level, x, y, speed: [80, 190], life: [0.12, 0.22], size: [2, 3], drag: 3,
            colors: [WHITE, SKILL_COLOR.chainLightning, color], add: true, shape: 'streak',
          });
        }
        break;
      }
      case 'blast':
        if (fx.color === 'frost') this.frostBurst(fx.x, fx.y, fx.radius, level, maxed, fx.skill === 'blink' && !fx.landing, fx.skill === 'blink');
        else if (fx.color === 'slime') this.slimeSplash(fx.x, fx.y, fx.radius);
        else if (fx.color === 'steel') this.swordImpact(fx.x, fx.y, fx.radius, level, maxed);
        else if (fx.color === 'storm') this.thunderImpact(fx.x, fx.y, fx.radius, level, maxed);
        else this.explosion(fx.x, fx.y, fx.radius, level, maxed, fx.skill === 'meteor', this.paintedBlast(fx.skill));
        break;
      case 'dash': {
        const angle = Math.atan2(fx.y2 - fx.y1, fx.x2 - fx.x1);
        this.burst({
          count: 8 + level, x: fx.x1, y: fx.y1, jitter: 6, speed: [30, 90], angle: angle + Math.PI, spread: 1.6,
          life: [0.35, 0.6], size: [5, 8], endSize: 2, colors: [0xd9c3a0, 0xc8b08a], drag: 3, alpha: 0.55, shape: 'circle',
        });
        this.glow(fx.x1, fx.y1 - LIFT, SKILL_COLOR.charge, 30, 0.2);
        break;
      }
      case 'fireRing':
        this.spawnFireRing(fx.x, fx.y, fx.radius);
        break;
      case 'telegraph':
        break;
    }
  }

  /** Fireball's max form: a ring of flame racing out from the blast, with embers thrown off its edge. */
  private spawnFireRing(x: number, y: number, radius: number): void {
    const cy = y - 6;
    this.ring(x, y - 4, 0xffb060, radius * 0.35, radius, 0.4, 7, 0.9);
    this.ring(x, y - 4, 0xfff1b0, radius * 0.3, radius * 0.92, 0.32, 3, 0.9, 0.04);
    this.glow(x, cy, 0xff6a2a, radius * 1.1, 0.35, { alpha: 0.4 });
    const flames = 22;
    for (let i = 0; i < flames; i++) {
      const a = (i / flames) * Math.PI * 2 + Math.random() * 0.2;
      this.burst({
        count: 1, x: x + Math.cos(a) * radius * 0.4, y: cy + Math.sin(a) * radius * 0.4, speed: [radius * 1.3, radius * 1.7],
        angle: a, spread: 0.15, drag: 2.2, rise: 20, life: [0.32, 0.45], size: [6, 9], endSize: 1,
        colors: [0xffd27a, 0xff8a3d, 0xff5a2a], endColor: 0x802010, add: true, shape: 'circle',
      });
    }
    this.burst({
      count: 14, x, y: cy, jitter: radius * 0.5, speed: [60, 160], gravity: 260, rise: 110, life: [0.4, 0.8],
      size: [2, 2], colors: [0xffe08a, 0xffb347], add: true,
    });
    this.mark('scorch', x, y, radius * 0.55, 1.4, true);
  }

  private spawnArc(fx: Extract<Effect, { kind: 'arc' }>, level: number, maxed: boolean): void {
    const color = maxed ? GOLD : SKILL_COLOR[fx.skill];
    const cx = fx.x;
    const cy = fx.y - LIFT;
    const count = 3 + level * 2;
    for (let i = 0; i < count; i++) {
      const a = fx.angle - fx.spread / 2 + fx.spread * Math.random();
      const r = fx.radius * (0.75 + 0.3 * Math.random());
      this.burst({
        count: 1, x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, speed: [60, 150], angle: a, spread: 0.8,
        life: [0.15, 0.3], size: [2, 3], colors: [WHITE, color], add: true, shape: 'streak', drag: 3,
      });
    }
    if (fx.skill === 'shieldBash') {
      const ix = cx + Math.cos(fx.angle) * fx.radius * 0.6;
      const iy = cy + Math.sin(fx.angle) * fx.radius * 0.6;
      this.glow(ix, iy, color, 26 + level * 3, 0.2);
      this.ring(ix, iy, color, 6, fx.radius * 0.6, 0.22, 4);
      this.burst({
        count: 6 + level * 2, x: ix, y: iy, speed: [80, 200], angle: fx.angle, spread: 1.8, life: [0.2, 0.35],
        size: [3, 4], colors: [GOLD, WHITE], add: true, shape: 'star', drag: 3,
      });
    }
    if (maxed) {
      this.burst({
        count: 6, x: cx + Math.cos(fx.angle) * fx.radius * 0.8, y: cy + Math.sin(fx.angle) * fx.radius * 0.8, jitter: 12,
        speed: [10, 40], rise: 30, life: [0.4, 0.7], size: [3, 4], colors: [GOLD, WHITE], add: true, shape: 'star',
      });
    }
  }

  private spawnRing(fx: Extract<Effect, { kind: 'ring' }>, level: number, maxed: boolean): void {
    const { x, y, radius } = fx;
    const color = SKILL_COLOR[fx.skill];
    switch (fx.skill) {
      case 'whirlSlash': {
        const count = 8 + level * 2;
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2;
          const r = radius * (0.6 + Math.random() * 0.4);
          this.burst({
            count: 1, x: x + Math.cos(a) * r, y: y - 8 + Math.sin(a) * r, speed: [120, 200], angle: a + Math.PI / 2, spread: 0.3,
            life: [0.18, 0.3], size: [2, 3], colors: maxed ? [0x9ff5ff, WHITE] : [WHITE, 0xdde6ff], add: true, shape: 'streak', drag: 2,
          });
        }
        if (maxed) this.glow(x, y - 8, 0x9ff5ff, radius * 1.1, 0.25, { alpha: 0.45 });
        break;
      }
      case 'groundSlam': {
        this.glow(x, y, 0xffc078, radius * 1.2, 0.28, { alpha: 0.55 });
        this.ring(x, y, 0xf3d29a, 10, radius, 0.35, 6);
        this.ring(x, y, 0xf3d29a, 10, radius * 1.3, 0.5, 3, 0.6, 0.08);
        this.cracks(x, y, radius, 6 + level, maxed, 1.6);
        this.burst({
          count: 10 + level * 3, x, y, jitter: radius * 0.4, speed: [60, 160], rise: 130, gravity: 440, life: [0.5, 0.8],
          size: [2, 4], endSize: 0.8, colors: [0x8a6a4a, 0x6b4f35, 0xb08a5a],
        });
        this.burst({
          count: 8 + level * 2, x, y, jitter: radius * 0.5, speed: [30, 80], drag: 3, life: [0.5, 0.8], size: [8, 12],
          endSize: 2.5, colors: [0xe6d6b8, 0xd9c3a0], alpha: 0.32, shape: 'circle',
        });
        if (maxed) {
          this.burst({
            count: 14, x, y, jitter: radius * 0.6, speed: [20, 60], rise: 90, gravity: 120, life: [0.5, 0.9], size: [2, 3],
            colors: [0xffb347, 0xff7a2f, GOLD], add: true,
          });
        }
        break;
      }
      case 'warCry': {
        const cy = y - 20;
        const flame = maxed ? 0xff5a2a : color;
        this.glow(x, cy, flame, 40 + level * 4, 0.32);
        this.ring(x, cy, flame, 10, radius, 0.35, 5);
        this.ring(x, cy, flame, 10, radius, 0.35, 4, 0.8, 0.08);
        this.ring(x, cy, 0xffd2a0, 10, radius * 0.85, 0.35, 3, 0.7, 0.16);
        this.burst({
          count: 10 + level * 2, x, y: cy, speed: [200, 290], life: [0.15, 0.22], size: [2, 3],
          colors: [0xffd2a0, flame], add: true, shape: 'streak',
        });
        if (maxed) {
          this.burst({
            count: 16, x, y, jitter: 18, speed: [10, 40], rise: 110, life: [0.5, 0.9], size: [2, 4],
            colors: [0xffb347, 0xff5a2a, GOLD], add: true,
          });
        }
        break;
      }
      case 'manaShield': {
        const cy = y - 18;
        this.ring(x, cy, color, 27, 27 + radius * 0.5, 0.35, 3);
        this.ring(x, cy, 0xdfeaff, 27, 27 + radius * 0.4, 0.35, 2, 0.8, 0.1);
        this.burst({
          count: 8 + level * 2, x, y: cy, jitter: 24, speed: [5, 25], rise: 20, life: [0.4, 0.7], size: [3, 4],
          colors: [WHITE, color, maxed ? GOLD : 0xbfd4ff], add: true, shape: 'star',
        });
        break;
      }
      case 'blink': {
        const cy = y - 18;
        this.glow(x, cy, color, 38, 0.26);
        this.ring(x, cy, color, 6, 34, 0.25, 3);
        this.burst({
          count: 12 + level * 2, x, y: cy, speed: [60, 150], drag: 2, life: [0.25, 0.4], size: [3, 4],
          colors: [WHITE, color, maxed ? GOLD : 0x9f86ff], add: true, shape: 'star',
        });
        break;
      }
      default:
        this.ring(x, y - 8, color, radius * 0.4, radius, fx.maxLife, 4);
    }
  }

  /** True when src/render/paintedFx.ts draws this skill's blast body (Fireball, Meteor), so only sparks are added here. */
  private paintedBlast(skill: SkillId | undefined): boolean {
    if (skill === 'fireball') return this.scene.textures.exists(MAGE_FX.fireExplode.key);
    if (skill === 'meteor') return this.scene.textures.exists(MAGE_FX.meteorImpact.key);
    return false;
  }

  private explosion(x: number, y: number, radius: number, level: number, maxed: boolean, big: boolean, painted = false): void {
    const s = big ? 1.6 : 1;
    const cy = y - 6;
    if (painted) {
      // The painted fire is the body; add a flash of light and flying sparks for the punch.
      this.glow(x, cy, 0xff9a3d, radius * 1.2, 0.18, { alpha: big ? 0.55 : 0.35 });
      this.burst({
        count: Math.round((6 + level) * s), x, y: cy, speed: [80, 220 * s], gravity: 260, rise: 120, life: [0.4, 0.8],
        size: [2, 2], colors: [0xffe08a, 0xffb347], add: true,
      });
      if (big) {
        this.burst({
          count: 8 + level * 2, x, y, jitter: radius * 0.3, speed: [60, 160], rise: 140, gravity: 460, life: [0.5, 0.8],
          size: [2, 4], endSize: 0.8, colors: [0x5a3a2a, 0x3a2a22, 0x7a4a2a],
        });
        if (maxed) this.cracks(x, y, radius, 7, true, 2.2);
      }
      return;
    }
    this.glow(x, cy, maxed ? 0xff6a2a : 0xff9a3d, radius * 1.3, 0.3, { alpha: big ? 0.75 : 0.5 });
    this.glow(x, cy, maxed ? WHITE : 0xfff1b0, radius * 0.6, 0.16, { alpha: big ? 0.8 : 0.5 });
    this.ring(x, y - 4, 0xffb060, radius * 0.3, radius * 1.15, 0.3, 4 * s);
    this.burst({
      count: Math.round((10 + level * 2) * s), x, y: cy, jitter: radius * 0.2, speed: [40, 140 * s], drag: 2.5, rise: 30,
      life: [0.25, 0.5], size: [5, 9 * s], endSize: 0.2, colors: [0xffd27a, 0xff8a3d, 0xff5a2a], endColor: 0x802010,
      add: true, shape: 'circle',
    });
    this.burst({
      count: Math.round((6 + level) * s), x, y: cy, speed: [80, 220 * s], gravity: 260, rise: 120, life: [0.4, 0.8],
      size: [2, 2], colors: [0xffe08a, 0xffb347], add: true,
    });
    this.burst({
      count: big ? 6 : 3, x, y: cy, jitter: radius * 0.3, speed: [10, 40], rise: 30, drag: 1, life: [0.6, 1.0],
      size: [8, 12], endSize: 2, colors: [0x4a3a36, 0x5a4840], alpha: 0.35, shape: 'circle',
    });
    if (big) {
      this.ring(x, y, 0xffd27a, radius * 0.5, radius * 1.5, 0.45, 3, 0.6, 0.06);
      this.mark('scorch', x, y, radius * 0.8, 2.5, maxed);
      this.burst({
        count: 10 + level * 2, x, y, jitter: radius * 0.3, speed: [60, 160], rise: 140, gravity: 460, life: [0.5, 0.8],
        size: [2, 4], endSize: 0.8, colors: [0x5a3a2a, 0x3a2a22, 0x7a4a2a],
      });
      if (maxed) this.cracks(x, y, radius, 7, true, 2.2);
    } else if (maxed) {
      this.mark('scorch', x, y, radius * 0.6, 1.2, true);
    }
  }

  private frostBurst(x: number, y: number, radius: number, level: number, maxed: boolean, fromBlink: boolean, blink = false): void {
    const cy = y - 6;
    // Blink's painted vanish and arrival (src/render/paintedFx.ts) carry the look: a softer flash so they stay readable.
    const painted = blink && this.scene.textures.exists(MAGE_FX.blinkOut.key);
    this.glow(x, cy, 0x9fe3ff, radius * (painted ? 0.9 : 1.3), 0.32, { alpha: painted ? 0.3 : 0.7 });
    this.ring(x, y - 4, 0xdff6ff, radius * 0.2, radius, 0.3, painted ? 2 : 4, painted ? 0.6 : 0.9);
    this.burst({
      count: 10 + level * 2, x, y: cy, speed: [80, 200], drag: 3, life: [0.3, 0.5], size: [3, 5], endSize: 0.5,
      colors: [WHITE, 0xbfefff, 0x7fd0ff], shape: 'shard',
    });
    this.burst({
      count: 10, x, y: cy, jitter: radius * 0.5, speed: [20, 60], life: [0.5, 0.8], size: [1, 2],
      colors: [WHITE, maxed ? GOLD : 0xdff6ff], add: true,
    });
    this.mark('frost', x, y, radius * 0.8, 1.2);
    // The hero has already moved; leave a ghost where they stood.
    if (fromBlink && !(maxed && painted)) this.ghost(SKILL_COLOR.blink, 0.35, Math.round(x), Math.round(y + 6));
  }

  private slimeSplash(x: number, y: number, radius: number): void {
    this.ring(x, y, 0x9ef06a, radius * 0.3, radius, 0.35, 5, 0.7);
    this.burst({
      count: 18, x, y: y - 6, jitter: radius * 0.4, speed: [60, 160], rise: 100, gravity: 380, life: [0.4, 0.7],
      size: [3, 5], endSize: 0.6, colors: MONSTER_SPLASH.slimeGreen,
    });
  }

  /** Shapes that last the whole effect (slashes, blades, lightning, the dash streak). */
  private drawEffect(fx: Effect): void {
    const fade = fx.life / fx.maxLife;
    const progress = 1 - fade;
    const level = this.effectLevel(fx);
    const maxed = level >= MAX_SKILL_LEVEL;
    switch (fx.kind) {
      case 'arc': {
        const color = maxed ? GOLD : SKILL_COLOR[fx.skill];
        const body = fx.skill === 'shieldBash' ? 0xffe9a8 : 0xfff6dd;
        const cx = fx.x;
        const cy = fx.y - LIFT;
        // The swing sweeps across in the first part of its life, then fades.
        const sweep = Math.min(1, progress / 0.45);
        const a0 = fx.angle - fx.spread / 2;
        const a1 = a0 + fx.spread * sweep;
        const radius = fx.radius * (0.88 + 0.12 * progress);
        const thick = fx.radius * (0.16 + 0.025 * level);
        const vis = Math.min(1, fade / 0.5);
        this.blade(cx, cy, radius, thick, a0, a1, color, body, vis);
        if (maxed) {
          const late = Math.max(0, Math.min(1, (progress - 0.15) / 0.45));
          this.crescent(this.addG, cx, cy, radius * 0.72, thick * 0.8, a0, a0 + fx.spread * late, GOLD, 0.75 * vis);
        }
        break;
      }
      case 'ring':
        if (fx.skill === 'whirlSlash') {
          const blades = 2 + Math.floor((level - 1) / 2);
          const r = fx.radius * (0.55 + 0.45 * easeOut(progress));
          const spin = progress * Math.PI * 2.4;
          const color = maxed ? 0x5fe8ff : 0xaecbff;
          const thick = fx.radius * (0.14 + 0.02 * level);
          const vis = Math.min(1, fade / 0.5);
          for (let k = 0; k < blades; k++) {
            const a = spin + (k / blades) * Math.PI * 2;
            this.blade(fx.x, fx.y - 8, r, thick, a, a + 1.1, color, 0xf4f8ff, vis);
          }
          this.addG.lineStyle(2, color, 0.25 * vis).strokeCircle(fx.x, fx.y - 8, r);
        }
        break;
      case 'chain': {
        const pts = fx.points;
        const color = maxed ? 0xd9a6ff : SKILL_COLOR.chainLightning;
        const w = 1 + 0.15 * (level - 1);
        // New jitter every frame makes the bolt crackle.
        const path: number[] = [pts[0], pts[1] - LIFT - 8];
        for (let i = 2; i < pts.length; i += 2) {
          const x0 = pts[i - 2];
          const y0 = pts[i - 1] - LIFT;
          const x1 = pts[i];
          const y1 = pts[i + 1] - LIFT;
          for (let s = 1; s <= 3; s++) {
            const f = s / 4;
            path.push(x0 + (x1 - x0) * f + jitter(10), y0 + (y1 - y0) * f + jitter(10));
          }
          path.push(x1, y1);
        }
        for (const [width, c, a] of [
          [10 * w, color, 0.3],
          [4 * w, SKILL_COLOR.chainLightning, 0.7],
          [2 * w, WHITE, 1],
        ] as const) {
          this.addG.lineStyle(width, c, a * fade);
          this.addG.beginPath();
          this.addG.moveTo(path[0], path[1]);
          for (let i = 2; i < path.length; i += 2) this.addG.lineTo(path[i], path[i + 1]);
          this.addG.strokePath();
        }
        // Little forks off the main bolt.
        const forks = 1 + Math.floor(level / 2);
        this.addG.lineStyle(1.5 * w, WHITE, 0.8 * fade);
        for (let k = 0; k < forks * (pts.length / 2 - 1); k++) {
          const i = 2 + 2 * Math.floor(Math.random() * (path.length / 2 - 1));
          const x = path[i];
          const y = path[i + 1];
          this.addG.lineBetween(x, y, x + jitter(26), y + jitter(26));
        }
        break;
      }
      case 'dash': {
        const color = maxed ? 0xff7a2f : SKILL_COLOR[fx.skill];
        const w = 1 + 0.1 * (level - 1);
        this.addG.lineStyle(18 * w * fade, color, 0.3 * fade).lineBetween(fx.x1, fx.y1 - LIFT, fx.x2, fx.y2 - LIFT);
        this.addG.lineStyle(4 * w * fade, WHITE, 0.8 * fade).lineBetween(fx.x1, fx.y1 - LIFT, fx.x2, fx.y2 - LIFT);
        break;
      }
      case 'blast': {
        const paintedStorm = fx.color === 'storm' && fx.skill === 'thunderStorm' && this.scene.textures.exists(MAGE_FX.stormStrike.key);
        if (fx.color === 'storm' && !paintedStorm) this.drawThunderBolt(fx.x, fx.y, fade, this.levelOf('thunderStorm'));
        // A bright core in the first moments; the burst particles do the rest (the painted fire and bolt have their own).
        if (progress > 0.35 || paintedStorm || this.paintedBlast(fx.skill)) break;
        const core = 1 - progress / 0.35;
        const color = fx.color === 'fire' ? 0xfff1b0 : fx.color === 'frost' || fx.color === 'steel' ? 0xe8fbff : fx.color === 'storm' ? 0xfffbd0 : 0xe0ffb0;
        this.addG.fillStyle(color, 0.6 * core).fillCircle(fx.x, fx.y - 6, fx.radius * (0.3 + 0.3 * progress));
        break;
      }
      case 'fireRing': {
        // The ring's bright edge in its first moments; the particles carry it outward.
        if (progress > 0.5) break;
        const r = fx.radius * (0.35 + 0.65 * easeOut(progress / 0.5));
        const a = 1 - progress / 0.5;
        this.addG.lineStyle(10, 0xff7a2f, 0.35 * a).strokeCircle(fx.x, fx.y - 4, r);
        this.addG.lineStyle(3, 0xfff1b0, 0.8 * a).strokeCircle(fx.x, fx.y - 4, r);
        break;
      }
      case 'telegraph':
        break;
    }
  }

  /** Spinning Blades: swords circling the hero, edge outwards, with a faint ring and sparkling tips. */
  private drawOrbitBlades(frame: VfxFrame): void {
    const blades = orbitBlades(this.world);
    if (!blades || this.legendSkills.has('bladeOrbit')) return;
    const { hx, hy, dt } = frame;
    const level = this.levelOf('bladeOrbit');
    const maxed = level >= MAX_SKILL_LEVEL;
    // Match the sim's angle between steps so the swords glide instead of ticking.
    const angle = blades.angle + frame.alpha * DT * ORBIT_SPEED;
    const cy = hy - 10;
    this.groundG.lineStyle(1, maxed ? GOLD : 0xdfe8f2, 0.18).strokeEllipse(hx, hy, blades.radius * 2, blades.radius * 2);
    for (let k = 0; k < blades.count; k++) {
      const a = angle + (k / blades.count) * Math.PI * 2;
      const bx = hx + Math.cos(a) * blades.radius;
      const by = cy + Math.sin(a) * blades.radius;
      // The blade points along the circle (tangent), so it reads as slicing round.
      const t = a + Math.PI / 2;
      const len = 20 + level * 2;
      const tipX = bx + Math.cos(t) * len * 0.6;
      const tipY = by + Math.sin(t) * len * 0.6;
      const hiltX = bx - Math.cos(t) * len * 0.4;
      const hiltY = by - Math.sin(t) * len * 0.4;
      this.addG.lineStyle(11, maxed ? GOLD : 0xbfe0ff, 0.22).lineBetween(hiltX, hiltY, tipX, tipY);
      this.fxG.lineStyle(7, 0x2a2f3a, 1).lineBetween(hiltX, hiltY, tipX, tipY);
      this.fxG.lineStyle(5, maxed ? 0xffe9a8 : 0xe8eef6, 1).lineBetween(hiltX, hiltY, tipX, tipY);
      this.fxG.lineStyle(1, WHITE, 1).lineBetween(bx, by, tipX, tipY);
      // Crossguard and grip.
      const gx = Math.cos(a) * 6;
      const gy = Math.sin(a) * 6;
      this.fxG.lineStyle(4, maxed ? GOLD : 0xc89b3c, 1).lineBetween(hiltX - gx, hiltY - gy, hiltX + gx, hiltY + gy);
      this.fxG.lineStyle(3, 0x6a4326, 1).lineBetween(hiltX, hiltY, hiltX - Math.cos(t) * 4, hiltY - Math.sin(t) * 4);
      if (dt > 0) {
        this.trail(maxed ? 22 : 12, dt, {
          count: 0, x: tipX, y: tipY, speed: [5, 20], angle: a - Math.PI / 2, spread: 0.6, life: [0.15, 0.3], size: [1, 2],
          colors: maxed ? [GOLD, WHITE] : [WHITE, 0xcfe6ff], add: true,
        });
      }
    }
  }

  /** Sky Swords: a giant sword drops straight down onto the warning circle. */
  private drawFallingSword(x: number, y: number, timer: number, delay: number, level: number, maxed: boolean, dt: number): void {
    const FALL = 0.32;
    // A soft glint above the target while the warning runs.
    const charge = 1 - timer / delay;
    this.addG.fillStyle(maxed ? GOLD : 0xffe9a8, 0.15 + 0.25 * charge).fillCircle(x, y - 150, 4 + charge * 6);
    if (timer > FALL) return;
    const drop = (timer / FALL) * 230;
    const tipY = y - drop - 4;
    const len = 60 + level * 3 + (maxed ? 8 : 0);
    const topY = tipY - len;
    const w = 6 + Math.floor(level / 2);
    this.addG.fillStyle(maxed ? GOLD : 0xfff1c0, 0.18).fillRect(x - w - 4, topY, (w + 4) * 2, len);
    this.fxG.fillStyle(0x2a2f3a, 1).fillTriangle(x - w - 2, tipY - 12, x + w + 2, tipY - 12, x, tipY + 3);
    this.fxG.fillRect(x - w - 2, topY, (w + 2) * 2, len - 12);
    this.fxG.fillStyle(maxed ? 0xffe9a8 : 0xe8eef6, 1).fillTriangle(x - w, tipY - 12, x + w, tipY - 12, x, tipY);
    this.fxG.fillRect(x - w, topY + 1, w * 2, len - 13);
    this.fxG.fillStyle(0xaab4c4, 1).fillRect(x + 1, topY + 1, w - 1, len - 13);
    this.fxG.fillStyle(WHITE, 1).fillRect(x - w + 2, topY + 3, 2, len - 16);
    this.fxG.fillStyle(0x2a2f3a, 1).fillRect(x - w - 10, topY - 5, (w + 10) * 2, 7);
    this.fxG.fillStyle(maxed ? GOLD : 0xc89b3c, 1).fillRect(x - w - 9, topY - 4, (w + 9) * 2, 5);
    this.fxG.fillStyle(0x6a4326, 1).fillRect(x - 3, topY - 19, 6, 15);
    this.fxG.fillStyle(maxed ? GOLD : 0xc89b3c, 1).fillCircle(x, topY - 21, 4);
    if (dt > 0) {
      this.trail(70 + level * 8, dt, {
        count: 0, x, y: topY + len * 0.5, jitter: w, speed: [10, 30], angle: -Math.PI / 2, spread: 0.3, life: [0.12, 0.22],
        size: [2, 3], colors: maxed ? [GOLD, WHITE] : [WHITE, 0xfff1c0], add: true, shape: 'streak',
      });
    }
  }

  /** Thunderstorm: a small dark cloud gathers over the target and crackles until the bolt lands. */
  private drawGatheringStorm(x: number, y: number, timer: number, delay: number, level: number, dt: number): void {
    // The painted cloud (src/render/paintedFx.ts) gathers instead.
    if (this.scene.textures.exists(MAGE_FX.stormCloud.key)) return;
    const charge = 1 - timer / delay;
    const cy = y - 96;
    const r = 10 + level * 1.5;
    this.fxG.fillStyle(0x3a3550, 0.35 + 0.4 * charge);
    this.fxG.fillCircle(x - r * 0.7, cy + 2, r * 0.8).fillCircle(x + r * 0.7, cy + 2, r * 0.8).fillCircle(x, cy - 3, r);
    if (dt > 0 && Math.random() < 0.3 + charge * 0.5) {
      this.addG.lineStyle(1.5, 0xfff27a, 0.9).lineBetween(x + jitter(r), cy + r * 0.5, x + jitter(r * 1.4), cy + r * 0.5 + 8 + Math.random() * 10);
    }
  }

  /** Thunderstorm: the bolt itself, from the cloud to the ground, crackling while the blast lasts. */
  private drawThunderBolt(x: number, y: number, fade: number, level: number): void {
    const maxed = level >= MAX_SKILL_LEVEL;
    const color = maxed ? 0xd9a6ff : SKILL_COLOR.thunderStorm;
    const top = y - 100;
    const path: number[] = [x, top];
    const steps = 6;
    for (let s = 1; s < steps; s++) path.push(x + jitter(14), top + ((y - 4 - top) * s) / steps);
    path.push(x, y - 4);
    const w = 1 + 0.15 * (level - 1);
    for (const [width, c, a] of [
      [12 * w, color, 0.3],
      [5 * w, SKILL_COLOR.thunderStorm, 0.75],
      [2 * w, WHITE, 1],
    ] as const) {
      this.addG.lineStyle(width, c, a * fade);
      this.addG.beginPath();
      this.addG.moveTo(path[0], path[1]);
      for (let i = 2; i < path.length; i += 2) this.addG.lineTo(path[i], path[i + 1]);
      this.addG.strokePath();
    }
  }

  /** Sky Swords landing: a flash, steel sparks, dust and cracks in the ground. */
  private swordImpact(x: number, y: number, radius: number, level: number, maxed: boolean): void {
    const cy = y - 4;
    this.glow(x, cy, maxed ? GOLD : 0xfff1c0, radius * 1.2, 0.22, { alpha: 0.7 });
    this.ring(x, y - 2, maxed ? GOLD : 0xf3e2b3, radius * 0.25, radius * 1.1, 0.28, 4);
    this.burst({
      count: 10 + level * 2, x, y: cy, speed: [120, 260], angle: -Math.PI / 2, spread: 2.4, drag: 3, life: [0.2, 0.35], size: [2, 3],
      colors: maxed ? [GOLD, WHITE] : [WHITE, 0xfff1c0, 0xcfe6ff], add: true, shape: 'streak',
    });
    this.burst({
      count: 6, x, y, jitter: radius * 0.3, speed: [20, 60], rise: 20, drag: 1.5, life: [0.5, 0.8], size: [7, 11], endSize: 1.8,
      colors: [0xcbb894, 0xb8a37c], alpha: 0.4, shape: 'circle',
    });
    this.cracks(x, y, radius * 0.8, 5 + Math.floor(level / 2), maxed, 1.4);
  }

  /** Thunderstorm landing: a bright flash and sparks scattering on the ground. */
  private thunderImpact(x: number, y: number, radius: number, level: number, maxed: boolean): void {
    const cy = y - 4;
    this.glow(x, cy, maxed ? 0xd9a6ff : 0xfff27a, radius * 1.5, 0.2, { alpha: 0.8 });
    this.ring(x, y - 2, 0xfff6b0, radius * 0.2, radius, 0.22, 3);
    this.burst({
      count: 8 + level * 2, x, y: cy, speed: [90, 220], drag: 3, life: [0.12, 0.25], size: [2, 3],
      colors: [WHITE, SKILL_COLOR.thunderStorm, maxed ? 0xd9a6ff : 0xffe066], add: true, shape: 'streak',
    });
    this.mark('scorch', x, y, radius * 0.5, 0.9, false);
  }

  private drawShots(frame: VfxFrame): void {
    const shots = this.world.projectiles;
    const dt = frame.dt;
    for (let i = 0; i < shots.length; i++) {
      const b = shots[i];
      const x = b.prevX + (b.x - b.prevX) * frame.alpha;
      const y = b.prevY + (b.y - b.prevY) * frame.alpha - LIFT;
      const level = this.levelOf(SHOT_SKILL[b.kind]);
      const maxed = level >= MAX_SKILL_LEVEL;
      const image = this.shotGlows[i] ?? (this.shotGlows[i] = this.makeGlowImage(TOP_DEPTH - 3));
      const flicker = 0.85 + 0.15 * Math.sin(frame.clock * 40 + i);
      const look = shotLook(b, level, maxed);
      // Under the painted violet bolt only a faint glow: added light turns violet pale over the grass.
      const painted =
        (b.kind === 'bolt' && this.scene.textures.exists(MAGE_FX.bolt.key)) ||
        (b.kind === 'lance' && this.scene.textures.exists(MAGE_FX.iceLance.key));
      image
        .setVisible(true)
        .setPosition(x, y)
        .setTint(look.glow)
        .setAlpha((painted ? 0.35 : 0.75) * flicker)
        .setScale((look.radius * 2 * look.sx) / GLOW_SIZE, (look.radius * 2) / GLOW_SIZE)
        .setRotation(Math.atan2(b.vy, b.vx));
      if (b.kind === 'lance' && !this.scene.textures.exists(MAGE_FX.iceLance.key)) {
        const a = Math.atan2(b.vy, b.vx);
        const size = 9 + level * 0.8 + (maxed ? 2 : 0);
        drawShard(this.fxG, x, y, a, size * 1.15, 0x4aa8e0, 1);
        drawShard(this.fxG, x, y, a, size, maxed ? 0xfff2b0 : 0xdff6ff, 1);
        drawShard(this.addG, x + Math.cos(a) * size * 0.4, y + Math.sin(a) * size * 0.4, a, size * 0.45, WHITE, 0.9);
      }
      if (dt > 0) this.shotTrail(b, x, y, level, maxed, dt);
    }
    for (let i = shots.length; i < this.shotGlows.length; i++) this.shotGlows[i].setVisible(false);
  }

  private shotTrail(b: Projectile, x: number, y: number, level: number, maxed: boolean, dt: number): void {
    const back = Math.atan2(-b.vy, -b.vx);
    switch (b.kind) {
      case 'bolt':
        this.trail(40 + level * 6, dt, {
          count: 0, x, y, jitter: 2, speed: [5, 25], angle: back, spread: 1.2, life: [0.2, 0.3], size: [2, 3], endSize: 0,
          colors: [0xd6dcff, 0x9aa8ff], endColor: 0x5060ff, add: true,
        });
        if (maxed) {
          this.trail(16, dt, {
            count: 0, x, y, jitter: 4, speed: [10, 30], life: [0.3, 0.45], size: [3, 4], colors: [GOLD, WHITE], add: true, shape: 'star',
          });
        }
        break;
      case 'fireball':
        this.trail(55 + level * 8, dt, {
          count: 0, x, y, jitter: 3, speed: [10, 30], angle: back, spread: 1, rise: 35, life: [0.2, 0.35],
          size: [4, 6 + level * 0.5], endSize: 0.2, colors: [0xffd27a, 0xff9a3d, 0xff6a2a], endColor: 0x7a1a08, add: true, shape: 'circle',
        });
        this.trail(10 + level * 2, dt, {
          count: 0, x, y, jitter: 3, speed: [20, 60], angle: back, spread: 1.4, gravity: 120, life: [0.3, 0.5], size: [2, 2],
          colors: [0xffe08a, maxed ? WHITE : 0xffb347], add: true,
        });
        break;
      case 'lance':
        this.trail(45 + level * 6, dt, {
          count: 0, x, y, jitter: 3, speed: [10, 40], angle: back, spread: 0.8, life: [0.25, 0.4], size: [2, 4], endSize: 0.3,
          colors: maxed ? [GOLD, WHITE, 0xdff6ff] : [WHITE, 0xdff6ff, 0x9fe3ff], add: true, shape: 'shard',
        });
        break;
      case 'wave': {
        const across = Math.atan2(b.vy, b.vx) + Math.PI / 2;
        const half = b.radius * 0.9;
        const offset = (Math.random() - 0.5) * 2 * half;
        this.trail(50 + level * 8, dt, {
          count: 0, x: x + Math.cos(across) * offset, y: y + Math.sin(across) * offset, speed: [10, 30], angle: back, spread: 0.4,
          life: [0.15, 0.25], size: [2, 3], endSize: 0, colors: maxed ? [GOLD, WHITE] : [WHITE, 0xbfe9ff], add: true,
        });
        break;
      }
    }
  }

  /** Meteors falling in during the last moment of their warning. */
  private drawStrikes(frame: VfxFrame): void {
    const FALL = 0.3;
    for (const strike of this.world.strikes) {
      if (this.legendSkills.has(strike.skill)) continue;
      const level = this.levelOf(strike.skill);
      const maxed = level >= MAX_SKILL_LEVEL;
      if (strike.skill === 'skyBlades') {
        this.drawFallingSword(strike.x, strike.y, strike.timer, strike.delay, level, maxed, frame.dt);
        continue;
      }
      if (strike.skill === 'thunderStorm') {
        this.drawGatheringStorm(strike.x, strike.y, strike.timer, strike.delay, level, frame.dt);
        continue;
      }
      if (strike.timer > FALL) continue;
      if (strike.skill === 'meteor' && this.scene.textures.exists(MAGE_FX.meteor.key)) {
        // The painted rock falls (src/render/paintedFx.ts, same path); only a few loose embers here.
        const drop = (strike.timer / FALL) * 240;
        if (frame.dt > 0) {
          this.trail(30 + level * 4, frame.dt, {
            count: 0, x: strike.x + drop * 0.9, y: strike.y - drop - 12, jitter: 8, speed: [20, 50], angle: -Math.PI / 4, spread: 0.8,
            life: [0.2, 0.35], size: [2, 3], colors: [0xffe08a, 0xffb347], add: true,
          });
        }
        continue;
      }
      const drop = (strike.timer / FALL) * 260;
      const x = strike.x + drop * 0.45;
      const y = strike.y - drop - 6;
      const size = 7 + level + (maxed ? 3 : 0);
      this.addG.fillStyle(0xff8a3d, 0.5).fillCircle(x, y, size * 1.6);
      this.fxG.fillStyle(0x5a2a1a, 1).fillCircle(x, y, size);
      this.fxG.fillStyle(0xffb347, 1).fillCircle(x - size * 0.25, y + size * 0.25, size * 0.55);
      this.addG.fillStyle(0xfff1b0, 0.9).fillCircle(x - size * 0.3, y + size * 0.3, size * 0.3);
      if (frame.dt > 0) {
        this.trail(90 + level * 10, frame.dt, {
          count: 0, x, y, jitter: size * 0.5, speed: [20, 60], angle: -Math.PI / 2 - 0.42, spread: 0.6, life: [0.2, 0.35],
          size: [5, 8], endSize: 0.2, colors: [0xffd27a, 0xff8a3d, 0xff5a2a], endColor: 0x7a1a08, add: true, shape: 'circle',
        });
      }
    }
  }

  /** Effects that stay on the hero: Spinning Blades, War Cry's fire, Mana Shield's bubble, Charge's ghosts (Frost Orbit: frostOrbitFx.ts). */
  private drawHeroAuras(frame: VfxFrame): void {
    const p = this.world.player;
    const { hx, hy, dt, clock } = frame;

    this.drawOrbitBlades(frame);

    this.buffGlow.setVisible(p.buffTime > 0);
    if (p.buffTime > 0) {
      const level = this.levelOf('warCry');
      const maxed = level >= MAX_SKILL_LEVEL;
      const pulse = 0.8 + 0.2 * Math.sin(clock * 10);
      this.buffGlow
        .setPosition(hx, hy - 6)
        .setTint(maxed ? 0xff5a2a : 0xff6a3d)
        .setAlpha(0.35 * pulse)
        .setScale(70 / GLOW_SIZE, 44 / GLOW_SIZE);
      if (dt > 0) {
        this.trail(20 + level * 6 + (maxed ? 20 : 0), dt, {
          count: 0, x: hx, y: hy, jitter: 13, speed: [0, 15], rise: 50, life: [0.4, 0.7], size: [2, 3], endSize: 0.3,
          colors: maxed ? [0xffb347, 0xff5a2a, GOLD] : [0xffb070, 0xff6a3d], add: true,
        });
      }
    }

    // The painted bubble (src/render/paintedFx.ts) replaces the code one when its sheet loaded.
    const paintedShield = this.scene.textures.exists(MAGE_FX.shieldBubble.key);
    this.shieldGlow.setVisible(p.shield > 0 && !paintedShield);
    if (p.shield > 0 && !paintedShield) {
      const level = this.levelOf('manaShield');
      const maxed = level >= MAX_SKILL_LEVEL;
      const strength = 0.4 + 0.6 * (p.shield / Math.max(1, p.shieldMax));
      const flicker = p.shieldTime < 1 && Math.sin(clock * 30) > 0 ? 0.4 : 1;
      const cy = hy - 18;
      this.shieldGlow
        .setPosition(hx, cy)
        .setTint(SKILL_COLOR.manaShield)
        .setAlpha(0.35 * strength * flicker)
        .setScale(80 / GLOW_SIZE);
      this.addG.fillStyle(SKILL_COLOR.manaShield, 0.1 * strength * flicker).fillCircle(hx, cy, 27);
      drawHexagon(this.addG, hx, cy, 28, clock * 0.8, 2, 0xdfeaff, 0.75 * strength * flicker);
      if (maxed) drawHexagon(this.addG, hx, cy, 22, -clock * 1.2, 1.5, GOLD, 0.7 * strength * flicker);
      for (let k = 0; k < 3; k++) {
        const a = clock * 2.5 + (k / 3) * Math.PI * 2;
        drawStar(this.addG, hx + Math.cos(a) * 27, cy + Math.sin(a) * 27, 3, WHITE, 0.9 * flicker);
      }
    }

    if (p.dash && dt > 0) {
      const level = this.levelOf('charge');
      const maxed = level >= MAX_SKILL_LEVEL;
      this.ghostTimer -= dt;
      if (this.ghostTimer <= 0) {
        this.ghostTimer = 0.035;
        this.ghost(maxed ? 0xff7a2f : SKILL_COLOR.charge, 0.25);
      }
      const back = Math.atan2(-p.dash.vy, -p.dash.vx);
      this.trail(40 + level * 6, dt, {
        count: 0, x: hx, y: hy - LIFT, jitter: 10, speed: [120, 200], angle: back, spread: 0.2, life: [0.1, 0.18],
        size: [2, 2], colors: [WHITE, SKILL_COLOR.charge], add: true, shape: 'streak',
      });
      if (maxed) {
        this.trail(50, dt, {
          count: 0, x: hx, y: hy, jitter: 8, speed: [5, 20], rise: 40, life: [0.3, 0.5], size: [4, 6], endSize: 0.2,
          colors: [0xffd27a, 0xff8a3d, 0xff5a2a], endColor: 0x7a1a08, add: true, shape: 'circle',
        });
      }
    }
  }

  // ---------------------------------------------------------------- stepping and drawing the pools

  private stepParticles(dt: number): void {
    const list = this.particles;
    let write = 0;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (dt > 0) {
        p.life -= dt;
        if (p.life <= 0) {
          this.spare.push(p);
          continue;
        }
        if (p.drag > 0) {
          const keep = Math.max(0, 1 - p.drag * dt);
          p.vx *= keep;
          p.vy *= keep;
        }
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      list[write++] = p;
      const t = 1 - p.life / p.maxLife;
      const size = p.size + (p.endSize - p.size) * t;
      const alpha = p.alpha * (t < 0.6 ? 1 : (1 - t) / 0.4);
      const color = p.endColor === p.color ? p.color : mixColor(p.color, p.endColor, t);
      drawParticle(p.add ? this.addG : this.fxG, p, size, color, alpha);
    }
    list.length = write;
  }

  private stepGlows(dt: number): void {
    let write = 0;
    for (const glow of this.glows) {
      glow.life -= dt;
      if (glow.life <= 0) {
        glow.image.setVisible(false);
        this.spareGlows.push(glow.image);
        continue;
      }
      const t = 1 - glow.life / glow.maxLife;
      const radius = glow.radius * (1 + (glow.grow - 1) * easeOut(t));
      const scale = (radius * 2) / GLOW_SIZE;
      glow.image.setScale(scale * glow.sx, scale * glow.sy).setAlpha(glow.alpha * (1 - t));
      this.glows[write++] = glow;
    }
    this.glows.length = write;
  }

  private stepRings(dt: number): void {
    let write = 0;
    for (const ring of this.rings) {
      if (ring.delay > 0) {
        ring.delay -= dt;
        this.rings[write++] = ring;
        continue;
      }
      ring.life -= dt;
      if (ring.life <= 0) continue;
      const t = 1 - ring.life / ring.maxLife;
      const r = ring.r0 + (ring.r1 - ring.r0) * easeOut(t);
      this.addG.lineStyle(1 + ring.width * (1 - t), ring.color, ring.alpha * (1 - t)).strokeCircle(ring.x, ring.y, r);
      this.rings[write++] = ring;
    }
    this.rings.length = write;
  }

  private stepMarks(dt: number): void {
    const g = this.groundG;
    let write = 0;
    for (const mark of this.marks) {
      mark.life -= dt;
      if (mark.life <= 0) continue;
      const f = Math.min(1, mark.life / (mark.maxLife * 0.5));
      if (mark.kind === 'scorch') {
        g.fillStyle(0x2a1a10, 0.4 * f).fillEllipse(mark.x, mark.y, mark.radius * 2, mark.radius * 1.5);
        g.fillStyle(0x1a100a, 0.35 * f).fillEllipse(mark.x, mark.y, mark.radius * 1.1, mark.radius * 0.8);
        if (mark.hot) g.fillStyle(0xff7a2f, 0.35 * f).fillEllipse(mark.x, mark.y, mark.radius * 0.6, mark.radius * 0.45);
      } else if (mark.kind === 'frost') {
        g.fillStyle(0xbfefff, 0.22 * f).fillEllipse(mark.x, mark.y, mark.radius * 2, mark.radius * 1.5);
        g.fillStyle(WHITE, 0.25 * f).fillEllipse(mark.x, mark.y, mark.radius * 0.9, mark.radius * 0.65);
      } else {
        g.fillStyle(0x3a2a1a, 0.35 * f).fillEllipse(mark.x, mark.y, mark.radius * 0.5, mark.radius * 0.36);
        // Hot (max form) cracks glow orange at first, then cool down to plain cracks.
        const heat = mark.hot ? Math.max(0, (mark.life / mark.maxLife - 0.4) / 0.6) : 0;
        for (const [width, color, alpha] of [
          [2.5, 0x2e2016, 0.75],
          [1, 0xffa040, heat],
        ] as const) {
          if (alpha <= 0) continue;
          g.lineStyle(width, color, alpha * f);
          for (const line of mark.lines) {
            g.beginPath();
            g.moveTo(line[0], line[1]);
            for (let i = 2; i < line.length; i += 2) g.lineTo(line[i], line[i + 1]);
            g.strokePath();
          }
        }
      }
      this.marks[write++] = mark;
    }
    this.marks.length = write;
  }

  private stepGhosts(dt: number): void {
    let write = 0;
    for (const ghost of this.ghosts) {
      ghost.life -= dt;
      if (ghost.life <= 0) {
        ghost.sprite.setVisible(false);
        this.spareGhosts.push(ghost.sprite);
        continue;
      }
      ghost.sprite.setAlpha(0.55 * (ghost.life / ghost.maxLife));
      this.ghosts[write++] = ghost;
    }
    this.ghosts.length = write;
  }
}

// ---------------------------------------------------------------- helpers

function shotLook(b: Projectile, level: number, maxed: boolean): { glow: number; radius: number; sx: number } {
  switch (b.kind) {
    case 'bolt':
      return { glow: maxed ? 0xb59cff : 0x8fa0ff, radius: 9 + level + (maxed ? 4 : 0), sx: 1.3 };
    case 'fireball':
      return { glow: maxed ? 0xff6a2a : 0xff8a3d, radius: 13 + level * 1.5 + (maxed ? 4 : 0), sx: 1.3 };
    case 'wave':
      return { glow: maxed ? GOLD : 0xbfe9ff, radius: b.radius * 1.4, sx: 0.6 };
    case 'lance':
      return { glow: maxed ? 0xfff2b0 : 0x7fd8ff, radius: 9 + level + (maxed ? 3 : 0), sx: 2 };
  }
}

function drawParticle(g: Phaser.GameObjects.Graphics, p: Particle, size: number, color: number, alpha: number): void {
  if (size < 0.4 || alpha <= 0.01) return;
  g.fillStyle(color, alpha);
  switch (p.shape) {
    case 'square': {
      const s = Math.max(1, Math.round(size));
      g.fillRect(Math.round(p.x - s / 2), Math.round(p.y - s / 2), s, s);
      break;
    }
    case 'circle':
      g.fillCircle(p.x, p.y, size / 2);
      break;
    case 'streak': {
      const k = 0.045;
      g.lineStyle(size, color, alpha).lineBetween(p.x, p.y, p.x - p.vx * k, p.y - p.vy * k);
      break;
    }
    case 'star':
      drawStar(g, p.x, p.y, size, color, alpha);
      break;
    case 'shard':
      drawShard(g, p.x, p.y, Math.atan2(p.vy, p.vx), size, color, alpha);
      break;
    case 'spikes':
      drawSpikes(g, p.x, p.y, size, color, alpha);
      break;
  }
}

/** A spiky impact burst (critical hits): eight points of uneven length. */
function drawSpikes(g: Phaser.GameObjects.Graphics, x: number, y: number, size: number, color: number, alpha: number): void {
  const POINTS = 8;
  g.fillStyle(color, alpha);
  g.beginPath();
  for (let k = 0; k < POINTS * 2; k++) {
    const a = (k / (POINTS * 2)) * Math.PI * 2 + 0.2;
    const r = k % 2 === 0 ? size * (k % 4 === 0 ? 1 : 0.7) : size * 0.32;
    if (k === 0) g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8);
    else g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8);
  }
  g.closePath();
  g.fillPath();
  g.fillStyle(0xffe08a, alpha).fillCircle(x, y, size * 0.25);
}

/** A four-point pixel star. */
function drawStar(g: Phaser.GameObjects.Graphics, x: number, y: number, size: number, color: number, alpha: number): void {
  const s = Math.max(1, Math.round(size));
  const t = Math.max(1, Math.round(s / 3));
  const cx = Math.round(x);
  const cy = Math.round(y);
  g.fillStyle(color, alpha);
  g.fillRect(cx - s, cy - Math.floor(t / 2), s * 2 + 1, t);
  g.fillRect(cx - Math.floor(t / 2), cy - s, t, s * 2 + 1);
}

/** A thin diamond pointing along `angle` (ice shards, frost crystals). */
function drawShard(g: Phaser.GameObjects.Graphics, x: number, y: number, angle: number, size: number, color: number, alpha: number): void {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const l = size * 1.4;
  const w = size * 0.5;
  g.fillStyle(color, alpha);
  g.fillTriangle(x + cos * l, y + sin * l, x - sin * w, y + cos * w, x + sin * w, y - cos * w);
  g.fillTriangle(x - cos * l, y - sin * l, x - sin * w, y + cos * w, x + sin * w, y - cos * w);
}

function drawHexagon(
  g: Phaser.GameObjects.Graphics, x: number, y: number, radius: number, rotation: number, width: number, color: number, alpha: number,
): void {
  g.lineStyle(width, color, alpha);
  g.beginPath();
  for (let k = 0; k <= 6; k++) {
    const a = rotation + (k / 6) * Math.PI * 2;
    if (k === 0) g.moveTo(x + Math.cos(a) * radius, y + Math.sin(a) * radius);
    else g.lineTo(x + Math.cos(a) * radius, y + Math.sin(a) * radius);
  }
  g.strokePath();
}

function mixColor(a: number, b: number, t: number): number {
  const r = ((a >> 16) & 255) + ((((b >> 16) & 255) - ((a >> 16) & 255)) * t);
  const gr = ((a >> 8) & 255) + ((((b >> 8) & 255) - ((a >> 8) & 255)) * t);
  const bl = (a & 255) + (((b & 255) - (a & 255)) * t);
  return (Math.round(r) << 16) | (Math.round(gr) << 8) | Math.round(bl);
}

function range([min, max]: [number, number]): number {
  return min + Math.random() * (max - min);
}

function easeOut(t: number): number {
  return 1 - (1 - t) * (1 - t);
}

function jitter(amount: number): number {
  return (Math.random() - 0.5) * amount;
}

/**
 * True when the prologue's legend art draws this effect itself (src/render/prologueArt.ts LegendFx), so the code-drawn and
 * painted versions stay out of its way. Monster blasts (no skill) are never covered.
 */
export function coveredByLegend(fx: Effect, skills: ReadonlySet<SkillId>): boolean {
  switch (fx.kind) {
    case 'arc':
    case 'ring':
    case 'dash':
      return skills.has(fx.skill);
    case 'blast':
      return fx.skill !== undefined && skills.has(fx.skill);
    case 'chain':
      return skills.has('chainLightning');
    case 'boltHit':
      return skills.has('magicBolt');
    case 'frostSummon':
    case 'frostShatter':
      return skills.has('frostRing');
    default:
      return false;
  }
}
