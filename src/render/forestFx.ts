import Phaser from 'phaser';
import type { MapLook } from '../data/maps';
import { isWindingUp } from '../sim/behaviour';
import type { World } from '../sim/world';
import { FOREST_TEX } from './forestArt';

/**
 * Ground and sky effects of map 2 (the Mushroom Forest): spore clouds and poison patches left on the ground, the
 * red lane a wolf shows before it lunges, the Mushroom Queen's spore spokes and flying spore orbs, and the
 * dim-and-drifting-spores look of the whole map. Pure drawing: the rules live in src/sim (behaviour.ts, queen.ts).
 */

const SPORE = { body: 0xc58cf0, core: 0xe9c9ff, rim: 0x8a52c8 };
const POISON = { body: 0x6fd14a, core: 0xb6f26a, rim: 0x2f7a2a, bubble: 0xd9ff9a };
const LANE = 0xff4d4d;
const QUEEN_SPOKE = 0xd18cff;
/** How far a drawn spoke reaches: about as far as a spore orb flies in the first second and a half. */
const SPOKE_LENGTH = 420;
const ORB_LIFT = 10;

/** Clouds and patches that monsters and the Queen leave on the ground, the wolf's lunge lane and the Queen's spokes. */
export function drawForestGroundFx(g: Phaser.GameObjects.Graphics, world: World, clock: number): void {
  for (const h of world.hazards) {
    if (!h.kind) continue;
    const fade = Math.min(1, h.life / 0.6);
    if (h.kind === 'spore') drawSporeCloud(g, h.x, h.y, h.radius, fade, clock, h.life);
    else if (h.kind === 'poison') drawPoisonPatch(g, h.x, h.y, h.radius, fade, clock, h.life);
  }
  for (const e of world.enemies) {
    if (!isWindingUp(e)) continue;
    const ai = e.def.ai;
    if (!ai || ai.kind !== 'wolf') continue;
    drawLane(g, e.x, e.y, e.dirX, e.dirY, ai.lungeSpeed * ai.lungeTime + e.radius, e.radius * 1.5, 1 - e.actTime / ai.windup);
  }
  const brain = world.boss;
  const queen = brain?.queen;
  if (brain && queen && queen.attack === 'spores' && !queen.fired) {
    const boss = brain.enemy;
    const progress = Math.min(1, queen.cast / queen.windup);
    g.lineStyle(2, QUEEN_SPOKE, 0.18 + 0.6 * progress);
    for (let k = 0; k < queen.spokes; k++) {
      const angle = queen.spokeAngle + (k / queen.spokes) * Math.PI * 2;
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      // Spokes grow outward as the wind-up fills, so the last moments show exactly where the orbs will fly.
      const reach = SPOKE_LENGTH * (0.35 + 0.65 * progress);
      g.lineBetween(boss.x + c * boss.radius * 0.8, boss.y + s * boss.radius * 0.8, boss.x + c * reach, boss.y + s * reach);
    }
    g.lineStyle(3, QUEEN_SPOKE, 0.25 + 0.5 * progress).strokeCircle(boss.x, boss.y, boss.radius * (1.1 + 0.5 * (1 - progress)));
  }
}

/** The Queen's spore orbs in flight: drawn over everything so they are always easy to see. */
export function drawForestTopFx(g: Phaser.GameObjects.Graphics, world: World, clock: number): void {
  const queen = world.boss?.queen;
  if (!queen) return;
  for (const orb of queen.orbs) {
    const pulse = 1 + 0.12 * Math.sin(clock * 14 + orb.age * 9);
    const y = orb.y - ORB_LIFT;
    g.fillStyle(SPORE.body, 0.22).fillCircle(orb.x, y, 16 * pulse);
    g.fillStyle(SPORE.body, 0.9).fillCircle(orb.x, y, 10 * pulse);
    g.fillStyle(SPORE.core, 1).fillCircle(orb.x - 2, y - 2, 5);
    g.lineStyle(2, SPORE.rim, 0.9).strokeCircle(orb.x, y, 10 * pulse);
    // A short trail opposite to the flight direction.
    const len = Math.hypot(orb.vx, orb.vy) || 1;
    g.fillStyle(SPORE.body, 0.35).fillCircle(orb.x - (orb.vx / len) * 11, y - (orb.vy / len) * 11, 6);
    g.fillStyle(SPORE.body, 0.18).fillCircle(orb.x - (orb.vx / len) * 20, y - (orb.vy / len) * 20, 4);
  }
}

/** A drifting purple cloud: a soft base plus a few puffs circling inside it. It thins out as it fades. */
function drawSporeCloud(g: Phaser.GameObjects.Graphics, x: number, y: number, r: number, fade: number, clock: number, life: number): void {
  g.fillStyle(SPORE.rim, 0.22 * fade).fillCircle(x, y, r);
  g.fillStyle(SPORE.body, 0.26 * fade).fillCircle(x, y, r * 0.8);
  for (let k = 0; k < 5; k++) {
    const a = clock * 0.9 + k * 1.2566 + life;
    const d = r * (0.35 + 0.18 * Math.sin(clock * 1.3 + k * 2));
    const pr = r * (0.28 + 0.06 * Math.sin(clock * 2 + k));
    g.fillStyle(SPORE.core, 0.3 * fade).fillCircle(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.75, pr);
  }
  g.lineStyle(2, SPORE.rim, 0.45 * fade).strokeCircle(x, y, r);
}

/** A bubbling green patch with a darker rim: it clearly means "don't stand here". */
function drawPoisonPatch(g: Phaser.GameObjects.Graphics, x: number, y: number, r: number, fade: number, clock: number, life: number): void {
  g.fillStyle(POISON.rim, 0.5 * fade).fillCircle(x, y, r);
  g.fillStyle(POISON.body, 0.42 * fade).fillCircle(x, y, r * 0.88);
  g.fillStyle(POISON.core, 0.22 * fade).fillCircle(x - r * 0.25, y - r * 0.2, r * 0.4);
  for (let k = 0; k < 4; k++) {
    // Each bubble rises from the middle outward on its own beat, then pops.
    const t = (clock * 0.9 + k * 0.27 + life * 0.13) % 1;
    const a = k * 1.9 + 0.7;
    const bx = x + Math.cos(a) * r * 0.55 * (0.4 + t * 0.6);
    const by = y + Math.sin(a) * r * 0.4 * (0.4 + t * 0.6) - t * 8;
    g.fillStyle(POISON.bubble, (1 - t) * 0.8 * fade).fillCircle(bx, by, 2 + t * 3);
  }
  g.lineStyle(2, POISON.core, 0.55 * fade).strokeCircle(x, y, r);
}

/** The wolf's lunge lane: a red strip in the direction it will leap, filling up as the crouch ends. */
function drawLane(g: Phaser.GameObjects.Graphics, x: number, y: number, dx: number, dy: number, length: number, width: number, progress: number): void {
  const nx = -dy * width;
  const ny = dx * width;
  const ex = x + dx * length;
  const ey = y + dy * length;
  g.fillStyle(LANE, 0.13);
  quad(g, x + nx, y + ny, ex + nx, ey + ny, ex - nx, ey - ny, x - nx, y - ny);
  const fx = x + dx * length * progress;
  const fy = y + dy * length * progress;
  g.fillStyle(LANE, 0.26);
  quad(g, x + nx, y + ny, fx + nx, fy + ny, fx - nx, fy - ny, x - nx, y - ny);
  g.lineStyle(2, LANE, 0.6).lineBetween(x + nx, y + ny, ex + nx, ey + ny).lineBetween(x - nx, y - ny, ex - nx, ey - ny);
}

/** Fills a four-cornered shape (two triangles). */
function quad(g: Phaser.GameObjects.Graphics, ax: number, ay: number, bx: number, by: number, cx: number, cy: number, dx: number, dy: number): void {
  g.fillTriangle(ax, ay, bx, by, cx, cy);
  g.fillTriangle(ax, ay, cx, cy, dx, dy);
}

interface Mote {
  image: Phaser.GameObjects.Image;
  /** Screen position as a 0..1 fraction, so a resize keeps them spread out. */
  u: number;
  v: number;
  speed: number;
  sway: number;
  phase: number;
  base: number;
}

const MOTE_TINTS = [0xff9ad8, 0x7ff0e0, 0xffd36a, 0xc8b8ff];

/**
 * The look of the whole map: a dark vignette closing in from the screen's corners and glowing spores drifting
 * across. Both live on the HUD camera (screen space) so they never wobble with the world camera; a little of
 * the hero's walking is added to the spores so they stream past like real dust.
 */
export class ForestAmbience {
  private readonly vignette: Phaser.GameObjects.Image | null;
  private readonly motes: Mote[] = [];
  private width = 1;
  private height = 1;
  private lastCx = Number.NaN;
  private lastCy = Number.NaN;

  constructor(
    scene: Phaser.Scene,
    look: MapLook,
    hideFromWorld: (object: Phaser.GameObjects.GameObject) => void,
  ) {
    // Under the HUD (depth 1000) but over the world.
    this.vignette =
      look.dim > 0 ? scene.add.image(0, 0, FOREST_TEX.vignette).setOrigin(0, 0).setDepth(900).setAlpha(Math.min(1, look.dim * 2)) : null;
    if (this.vignette) hideFromWorld(this.vignette);
    for (let i = 0; i < look.motes; i++) {
      const image = scene.add
        .image(0, 0, FOREST_TEX.mote)
        .setDepth(901)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setTint(MOTE_TINTS[i % MOTE_TINTS.length]);
      hideFromWorld(image);
      this.motes.push({
        image,
        u: ((i * 0.6180339887) % 1),
        v: ((i * 0.3819660113 + 0.17) % 1),
        speed: 0.012 + ((i * 0.37) % 1) * 0.02,
        sway: 0.015 + ((i * 0.53) % 1) * 0.025,
        phase: i * 1.7,
        base: 0.5 + ((i * 0.29) % 1) * 0.9,
      });
    }
  }

  layout(width: number, height: number): void {
    this.width = width;
    this.height = height;
    // The vignette is a square texture stretched to the screen; its glow is round, so overscan a little.
    this.vignette?.setDisplaySize(width * 1.15, height * 1.15).setPosition(-width * 0.075, -height * 0.075);
  }

  /** `cx, cy` is the world camera's centre, `zoom` its scale; `dt` is real seconds (0 while paused). */
  update(clock: number, dt: number, cx: number, cy: number, zoom: number): void {
    const dx = Number.isNaN(this.lastCx) ? 0 : cx - this.lastCx;
    const dy = Number.isNaN(this.lastCy) ? 0 : cy - this.lastCy;
    this.lastCx = cx;
    this.lastCy = cy;
    const w = this.width;
    const h = this.height;
    for (const m of this.motes) {
      m.v -= m.speed * dt;
      m.u += Math.sin(clock * 0.7 + m.phase) * m.sway * dt - (dx * zoom * 0.45) / w;
      m.v -= (dy * zoom * 0.45) / h;
      m.u -= Math.floor(m.u);
      m.v -= Math.floor(m.v);
      const twinkle = 0.55 + 0.45 * Math.sin(clock * 1.8 + m.phase * 2.3);
      m.image
        .setPosition(m.u * w, m.v * h)
        .setScale(m.base * (0.9 + 0.2 * twinkle) * Math.max(1, zoom * 0.8))
        .setAlpha(0.18 + 0.5 * twinkle);
    }
  }

  destroy(): void {
    this.vignette?.destroy();
    for (const m of this.motes) m.image.destroy();
    this.motes.length = 0;
  }
}
