import Phaser from 'phaser';
import { MAX_SKILL_LEVEL, type SkillId } from '../data/skills';
import type { Effect, Projectile, Strike } from '../sim/types';
import type { World } from '../sim/world';
import { loadSettings } from '../settings';
import { FX_ART_SCALE, MAGE_FX, type MageFxName } from './mageFxArt';
import { coveredByLegend, LIFT, VFX_QUALITY } from './vfx';

/**
 * Plays Codex's painted skill sheets (src/render/mageFxArt.ts, N52b and N53) on top of the code effects in vfx.ts:
 * the fireball's explosion, scorch and burning ring, the meteor's warning ring, falling rock, impact and crater, the
 * thunderstorm's cloud and bolt, chain-lightning sparks, the mana shield bubble and its break, blink's vanish and arrival,
 * the ice lance's frost trail, the light gathering at the staff when a spell is cast, and for every class the level-up
 * ring and the max-form pillar. Each piece checks that its texture loaded, so a missing file falls back to the code look
 * (vfx.ts skips its own stand-in only when the painted one exists). Looks only: the sim decides what hits.
 */

/** Just above the ground tiles, under every shadow and sprite (like frostOrbitFx.ts). */
const GROUND_DEPTH = -1.9e6 + 20;
/** Over every sprite, under the HP bar and numbers. */
const SKY_DEPTH = 1e7 - 20;
/** The staff tip relative to the hero's ground point, facing right (frostOrbitFx.ts). */
const STAFF_X = 13;
const STAFF_Y = -34;
/** A meteor is seen falling for this long before it lands (vfx.ts drawStrikes). */
const METEOR_FALL = 0.3;
/** How far it falls, and how far sideways per unit of drop (the painted rock trails up and right). */
const METEOR_DROP = 240;
const METEOR_SLANT = 0.9;
/** The painted bolt reaches the ground on frame 4 of 12: start it this long before the strike lands. */
const STORM_LEAD = 0.15;
/** Seconds the whole bolt sheet plays (frame 4 of 12 lands at STORM_LEAD). */
const STORM_LIFE = STORM_LEAD * 3;
/** The cloud floats this high over the target. */
const CLOUD_HEIGHT = 112;
/** A frost mark is left every this many world px of an Ice Lance's flight (Lv3 and up). */
const TRAIL_STEP = 22;

interface Shot {
  image: Phaser.GameObjects.Image;
  time: number;
  life: number;
  frames: number;
  /** Loops its frames at `fps` instead of playing them once over its life. */
  fps: number;
  /** Fades out from this share of its life (1 = never). */
  fadeFrom: number;
  alpha: number;
  /** Keeps this offset from the hero while it plays. */
  follow: { dx: number; dy: number } | null;
  /** Drift in world px per second (embers). */
  vx: number;
  vy: number;
  gravity: number;
}

interface PlayOptions {
  scale: number;
  life: number;
  depth: number;
  originX?: number;
  originY?: number;
  rotation?: number;
  flatten?: number;
  flip?: boolean;
  fadeFrom?: number;
  alpha?: number;
  fps?: number;
  follow?: boolean;
}

export interface PaintedFrame {
  /** Real seconds since the last frame; 0 while paused. */
  dt: number;
  clock: number;
  hx: number;
  hy: number;
  /** -1 facing left, 1 facing right. */
  face: number;
}

export class PaintedFx {
  private readonly scene: Phaser.Scene;
  private readonly world: World;
  private readonly add: <T extends Phaser.GameObjects.GameObject>(object: T) => T;
  private readonly shots: Shot[] = [];
  private readonly spare: Phaser.GameObjects.Image[] = [];
  private readonly seen = new WeakSet<Effect>();
  private readonly struck = new WeakSet<Strike>();
  /** Skills the prologue's legend art draws instead (src/render/prologueArt.ts): their painted effects are skipped. */
  legendSkills: ReadonlySet<SkillId> = new Set();
  private readonly lanceMarks = new WeakMap<Projectile, { x: number; y: number }>();
  /** Per-frame pieces, reused: meteor rings and rocks, storm clouds. */
  private readonly targets: Phaser.GameObjects.Image[] = [];
  private readonly rocks: Phaser.GameObjects.Image[] = [];
  private readonly clouds: Phaser.GameObjects.Image[] = [];
  private bubble: Phaser.GameObjects.Image | null = null;
  private hadShield = false;
  private shieldMaxed = false;
  /** The biggest meteor seen lately, to tell a max-form fragment's blast from the meteor's own. */
  private meteorRadius = 0;
  private boltOrbUntil = 0;
  private last: PaintedFrame = { dt: 0, clock: 0, hx: 0, hy: 0, face: 1 };
  private readonly share: number;
  private readonly extras: boolean;

  constructor(scene: Phaser.Scene, world: World, add: <T extends Phaser.GameObjects.GameObject>(object: T) => T) {
    this.scene = scene;
    this.world = world;
    this.add = add;
    const quality = loadSettings().quality;
    this.share = VFX_QUALITY[quality].share;
    this.extras = quality !== 'low';
  }

  /** True when the painted sheet loaded (vfx.ts asks before drawing its own stand-in). */
  static has(scene: Phaser.Scene, name: MageFxName): boolean {
    return scene.textures.exists(MAGE_FX[name].key);
  }

  draw(frame: PaintedFrame): void {
    this.last = frame;
    for (const fx of this.world.effects) {
      if (this.seen.has(fx)) continue;
      this.seen.add(fx);
      if (this.legendSkills.size > 0 && coveredByLegend(fx, this.legendSkills)) continue;
      this.spawn(fx);
    }
    this.drawStrikes(frame);
    this.drawShield(frame);
    if (frame.dt > 0) this.dropLanceMarks();
    this.step(frame);
  }

  // ---------------------------------------------------------------- events from RunScene

  /** A spell left the hero's hands: light gathers at the staff tip (and a fire rune under the feet for Meteor). */
  cast(skill: SkillId): void {
    const { hx, hy, face, clock } = this.last;
    const staff = (name: MageFxName, scale: number, life: number): void => {
      this.play(name, hx + STAFF_X * face, hy + STAFF_Y, { scale: FX_ART_SCALE * scale, life, depth: hy + 1, follow: true });
    };
    switch (skill) {
      case 'magicBolt':
        // The basic attack fires every second or so: a small flicker, never stacked.
        if (clock < this.boltOrbUntil) return;
        this.boltOrbUntil = clock + 0.25;
        staff('castOrbArcane', 0.7, 0.22);
        break;
      case 'fireball':
        staff('castOrbFire', 0.9, 0.3);
        break;
      case 'meteor':
        staff('castBurstFire', 0.55, 0.4);
        this.play('castCircleFire', hx, hy + 2, {
          scale: FX_ART_SCALE * 0.9, flatten: 0.55, life: 0.6, depth: GROUND_DEPTH, fadeFrom: 0.5, rotation: clock * 0.8, follow: true,
        });
        break;
      case 'chainLightning':
      case 'thunderStorm':
        staff('castOrbStorm', 0.9, 0.3);
        break;
      case 'iceLance':
        staff('castOrbFrost', 0.9, 0.3);
        break;
    }
  }

  /** A level gained: a ring of gold light opens under the feet. */
  levelUp(): void {
    const { hx, hy } = this.last;
    this.play('levelUpRing', hx, hy, { scale: FX_ART_SCALE * 1.3, life: 0.65, depth: GROUND_DEPTH + 1, originX: 0.504, originY: 0.514, follow: true });
  }

  /** A skill reached its top level: twin pillars of light rise round the hero. */
  maxForm(): void {
    const { hx, hy } = this.last;
    this.play('maxFormPillar', hx, hy + 2, { scale: FX_ART_SCALE * 1.1, life: 0.95, depth: hy + 2, originX: 0.512, originY: 0.952, follow: true });
    this.play('levelUpRing', hx, hy, { scale: FX_ART_SCALE * 1.6, life: 0.7, depth: GROUND_DEPTH + 1, originX: 0.504, originY: 0.514, follow: true });
  }

  // ---------------------------------------------------------------- one-off effects from the sim

  private spawn(fx: Effect): void {
    switch (fx.kind) {
      case 'blast':
        if (fx.skill === 'fireball') this.fireballBlast(fx.x, fx.y, fx.radius);
        else if (fx.skill === 'meteor') this.meteorImpact(fx.x, fx.y, fx.radius);
        else if (fx.skill === 'blink' && !fx.landing) this.blinkOut(fx.x, fx.y);
        break;
      case 'ring':
        if (fx.skill === 'blink') {
          this.play('blinkIn', fx.x, fx.y, { scale: FX_ART_SCALE * 1.5, life: 0.55, depth: fx.y + 2, originY: 106 / 128 });
        }
        break;
      case 'chain':
        this.sparks(fx.points);
        break;
      case 'fireRing':
        this.fireRing(fx.x, fx.y, fx.radius);
        break;
      default:
        break;
    }
  }

  private fireballBlast(x: number, y: number, radius: number): void {
    const maxed = this.levelOf('fireball') >= MAX_SKILL_LEVEL;
    // The painted fire fills about 70% of its 256 px cell: sized so it covers the blast circle.
    const s = Phaser.Math.Clamp(radius / 78, 0.32, 1.1);
    if (!this.play(maxed ? 'fireExplodeMax' : 'fireExplode', x, y - 4, { scale: s * (maxed ? 1.1 : 1), life: maxed ? 0.8 : 0.7, depth: y + 40, originY: 0.6 })) return;
    this.play('fireGlow', x, y - 8, { scale: s * 1.3, life: 0.32, depth: y + 39, fadeFrom: 0.3, alpha: 0.85 });
    this.play('fireScorch', x, y, { scale: s * 0.75, flatten: 0.8, life: 1.6, depth: GROUND_DEPTH, fadeFrom: 0.45, alpha: 0.85 });
    this.embers(x, y - 10, maxed ? 6 : 3, 150);
    if (maxed) this.play('fireSmoke', x, y - 14, { scale: s * 1.1, life: 0.9, depth: y + 38, fadeFrom: 0.5, alpha: 0.7 });
  }

  /** Fireball's max form: the ring of fire racing out leaves the ground burning round the blast for a moment. */
  private fireRing(x: number, y: number, radius: number): void {
    if (!PaintedFx.has(this.scene, 'fireGround')) return;
    const count = Math.max(5, Math.round(10 * this.share));
    const turn = Math.random() * Math.PI * 2;
    for (let k = 0; k < count; k++) {
      const a = turn + (k / count) * Math.PI * 2;
      const px = x + Math.cos(a) * radius * 0.8;
      const py = y + Math.sin(a) * radius * 0.8 * 0.75;
      this.play('fireGround', px, py, { scale: FX_ART_SCALE * 0.45, life: 0.7, depth: py, originY: 0.62, fadeFrom: 0.55, fps: 12, flip: k % 2 === 1 });
    }
  }

  private meteorImpact(x: number, y: number, radius: number): void {
    const maxed = this.levelOf('meteor') >= MAX_SKILL_LEVEL;
    const fragment = maxed && radius < this.meteorRadius * 0.8;
    const big = maxed && !fragment;
    // The painted ground ring spans about 60% of its 256 px cell.
    const s = Phaser.Math.Clamp((radius * 1.8) / 155, 0.25, 1.2);
    if (!this.play(big ? 'meteorImpactMax' : 'meteorImpact', x, y, { scale: s, life: big ? 0.95 : 0.75, depth: y + 2, originY: 0.86 })) return;
    this.play('meteorCrater', x, y, { scale: s * 1.25, life: fragment ? 1.6 : 3, depth: GROUND_DEPTH, fadeFrom: 0.55 });
    this.play('fireGlow', x, y - 14, { scale: s * 1.6, life: 0.3, depth: y + 1, fadeFrom: 0.3, alpha: 0.9 });
    this.embers(x, y - 16, fragment ? 2 : big ? 8 : 5, 200);
  }

  private blinkOut(x: number, y: number): void {
    const maxed = this.levelOf('blink') >= MAX_SKILL_LEVEL;
    this.play('blinkOut', x, y, { scale: FX_ART_SCALE * 1.5, life: 0.55, depth: y + 2, originY: 106 / 128 });
    // Max form: an ice copy of the hero stays behind and bursts (the landing blast is the sim's).
    if (maxed) this.play('blinkGhost', x, y, { scale: FX_ART_SCALE * 1.45, life: 0.8, depth: y + 1, originY: 112 / 128, flip: this.last.face < 0 });
  }

  /** A spark where each chain-lightning jump struck. */
  private sparks(points: readonly number[]): void {
    const maxed = this.levelOf('chainLightning') >= MAX_SKILL_LEVEL;
    const name: MageFxName = maxed ? 'sparkHitMax' : 'sparkHit';
    for (let i = 2; i < points.length; i += 2) {
      const x = points[i];
      const y = points[i + 1];
      this.play(name, x, y - LIFT, { scale: FX_ART_SCALE * (maxed ? 1.1 : 1.25), life: 0.45, depth: y + 30, rotation: Math.random() * Math.PI * 2 });
    }
  }

  /** Little glowing embers thrown up from x,y. */
  private embers(x: number, y: number, count: number, speed: number): void {
    if (!this.extras) return;
    const n = Math.round(count * this.share);
    for (let k = 0; k < n; k++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
      const v = speed * (0.4 + 0.6 * Math.random());
      const shot = this.play('fireEmber', x, y, {
        scale: FX_ART_SCALE * (0.5 + 0.4 * Math.random()), life: 0.5 + 0.3 * Math.random(), depth: y + 60, fadeFrom: 0.5,
      });
      if (!shot) return;
      shot.vx = Math.cos(a) * v;
      shot.vy = Math.sin(a) * v;
      shot.gravity = 320;
    }
  }

  // ---------------------------------------------------------------- pieces that follow the sim each frame

  /** Meteor: the warning ring and the falling rock. Thunderstorm: the cloud gathering, then the bolt. */
  private drawStrikes(frame: PaintedFrame): void {
    const meteorLevel = this.levelOf('meteor');
    const stormLevel = this.levelOf('thunderStorm');
    let rings = 0;
    let rocks = 0;
    let clouds = 0;
    let biggest = 0;
    for (const strike of this.world.strikes) {
      if (this.legendSkills.has(strike.skill)) continue;
      if (strike.skill === 'meteor') {
        const maxed = meteorLevel >= MAX_SKILL_LEVEL;
        const fragment = maxed && !strike.shards;
        if (!fragment) biggest = Math.max(biggest, strike.radius);
        const charge = 1 - strike.timer / strike.delay;
        const ring = this.piece(this.targets, rings, 'meteorTarget');
        if (ring) {
          rings++;
          const grow = 0.75 + 0.25 * easeOut(Math.min(1, charge * 3));
          ring
            .setPosition(strike.x, strike.y)
            .setScale(((strike.radius * 2.1) / 230) * grow)
            .setRotation(0)
            .setAlpha(0.55 + 0.4 * charge + 0.05 * Math.sin(frame.clock * 18))
            .setDepth(GROUND_DEPTH + 2);
        }
        if (strike.timer > METEOR_FALL) continue;
        const rock = this.piece(this.rocks, rocks, maxed && !fragment ? 'meteorMax' : 'meteor');
        if (!rock) continue;
        rocks++;
        const drop = (strike.timer / METEOR_FALL) * METEOR_DROP;
        const art = maxed && !fragment ? MAGE_FX.meteorMax : MAGE_FX.meteor;
        const size = fragment ? 0.42 : maxed ? 1 : 0.85 + 0.05 * meteorLevel;
        rock
          .setFrame(Math.floor(frame.clock * 14) % art.frames)
          .setOrigin(0.25, 0.8)
          .setPosition(strike.x + drop * METEOR_SLANT, strike.y - drop - 6)
          .setScale(FX_ART_SCALE * size * (fragment ? 1.3 : 1))
          .setAlpha(1)
          .setDepth(SKY_DEPTH);
      } else if (strike.skill === 'thunderStorm') {
        const maxed = stormLevel >= MAX_SKILL_LEVEL;
        if (strike.timer <= STORM_LEAD) {
          if (!this.struck.has(strike)) {
            this.struck.add(strike);
            this.stormBolt(strike, maxed, stormLevel);
          }
          continue;
        }
        const cloud = this.piece(this.clouds, clouds, 'stormCloud');
        if (!cloud) continue;
        clouds++;
        const charge = 1 - strike.timer / strike.delay;
        cloud
          .setFrame(Math.floor(frame.clock * 10) % MAGE_FX.stormCloud.frames)
          .setPosition(strike.x, strike.y - CLOUD_HEIGHT)
          .setScale(FX_ART_SCALE * (0.6 + 0.04 * stormLevel) * (0.7 + 0.3 * easeOut(charge)))
          .setAlpha(0.45 + 0.55 * charge)
          .setDepth(SKY_DEPTH - 1);
      }
    }
    if (biggest > 0) this.meteorRadius = biggest;
    for (let k = rings; k < this.targets.length; k++) this.targets[k].setVisible(false);
    for (let k = rocks; k < this.rocks.length; k++) this.rocks[k].setVisible(false);
    for (let k = clouds; k < this.clouds.length; k++) this.clouds[k].setVisible(false);
  }

  /** The painted bolt starts just before the strike lands, so its flash meets the sim's blast; the cloud drifts apart. */
  private stormBolt(strike: Strike, maxed: boolean, level: number): void {
    const anchor = maxed ? [0.506, 0.908] : [0.481, 0.924];
    this.play(maxed ? 'stormStrikeMax' : 'stormStrike', strike.x, strike.y, {
      scale: FX_ART_SCALE * (0.95 + 0.03 * level), life: STORM_LIFE, depth: SKY_DEPTH - 2, originX: anchor[0], originY: anchor[1],
    });
    this.play('stormCloud', strike.x, strike.y - CLOUD_HEIGHT, {
      scale: FX_ART_SCALE * (0.6 + 0.04 * level), life: 0.45, depth: SKY_DEPTH - 1, fadeFrom: 0.2, fps: 10,
    });
  }

  /** Mana Shield: the bubble while it holds; it shatters when it breaks or runs out. */
  private drawShield(frame: PaintedFrame): void {
    const p = this.world.player;
    const on = p.shield > 0;
    if (on && !this.hadShield) this.shieldMaxed = this.levelOf('manaShield') >= MAX_SKILL_LEVEL;
    if (!on && this.hadShield) {
      this.play('shieldBreak', frame.hx, frame.hy + 4, {
        scale: FX_ART_SCALE * (this.shieldMaxed ? 1.45 : 1.3), life: 0.6, depth: frame.hy + 2, originY: 160 / 192,
      });
    }
    this.hadShield = on;
    const name: MageFxName = this.shieldMaxed ? 'shieldMax' : 'shieldBubble';
    if (on && PaintedFx.has(this.scene, name)) {
      const fx = MAGE_FX[name];
      this.bubble ??= this.add(this.scene.add.image(0, 0, fx.key));
      if (this.bubble.texture.key !== fx.key) this.bubble.setTexture(fx.key);
      const strength = 0.55 + 0.45 * (p.shield / Math.max(1, p.shieldMax));
      // It blinks in its last second, so the player knows it is about to go.
      const flicker = p.shieldTime < 1 && Math.sin(frame.clock * 30) > 0 ? 0.45 : 1;
      this.bubble
        .setVisible(true)
        .setBlendMode(fx.light ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL)
        .setFrame(Math.floor(frame.clock * 10) % fx.frames)
        .setOrigin(0.5, 156 / 192)
        .setPosition(frame.hx, frame.hy + 4)
        .setScale(FX_ART_SCALE * (this.shieldMaxed ? 1.3 : 1.18))
        .setAlpha(strength * flicker)
        .setDepth(frame.hy + 1);
    } else this.bubble?.setVisible(false);
  }

  /** Ice Lance from Lv3: a frost mark left on the ground along its flight. */
  private dropLanceMarks(): void {
    if (!this.extras || this.levelOf('iceLance') < 3 || !PaintedFx.has(this.scene, 'iceLanceTrail')) return;
    for (const b of this.world.projectiles) {
      if (b.kind !== 'lance') continue;
      const mark = this.lanceMarks.get(b);
      if (!mark) {
        this.lanceMarks.set(b, { x: b.x, y: b.y });
        continue;
      }
      if (Math.hypot(b.x - mark.x, b.y - mark.y) < TRAIL_STEP) continue;
      mark.x = b.x;
      mark.y = b.y;
      this.play('iceLanceTrail', b.x, b.y, {
        scale: FX_ART_SCALE * 0.9, life: 0.8, depth: GROUND_DEPTH + 3, rotation: Math.atan2(b.vy, b.vx), fadeFrom: 0.25, alpha: 0.9,
      });
    }
  }

  // ---------------------------------------------------------------- pools

  private play(name: MageFxName, x: number, y: number, o: PlayOptions): Shot | null {
    const fx = MAGE_FX[name];
    if (!this.scene.textures.exists(fx.key)) return null;
    const image = (this.spare.pop() ?? this.add(this.scene.add.image(0, 0, fx.key)))
      .setTexture(fx.key, 0)
      .setBlendMode(fx.light ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL)
      .setOrigin(o.originX ?? 0.5, o.originY ?? 0.5)
      .setPosition(x, y)
      .setRotation(o.rotation ?? 0)
      .setScale(o.scale, o.scale * (o.flatten ?? 1))
      .setFlipX(o.flip ?? false)
      .setAlpha(o.alpha ?? 1)
      .setDepth(o.depth)
      .setVisible(true);
    const { hx, hy } = this.last;
    const shot: Shot = {
      image, time: 0, life: Math.max(0.05, o.life), frames: fx.frames, fps: o.fps ?? 0, fadeFrom: o.fadeFrom ?? 1, alpha: o.alpha ?? 1,
      follow: o.follow ? { dx: x - hx, dy: y - hy } : null, vx: 0, vy: 0, gravity: 0,
    };
    this.shots.push(shot);
    return shot;
  }

  private step(frame: PaintedFrame): void {
    let write = 0;
    for (const shot of this.shots) {
      shot.time += frame.dt;
      const k = shot.time / shot.life;
      if (k >= 1) {
        shot.image.setVisible(false);
        this.spare.push(shot.image);
        continue;
      }
      this.shots[write++] = shot;
      const f = shot.fps > 0 ? Math.floor(shot.time * shot.fps) % shot.frames : Math.min(shot.frames - 1, Math.floor(k * shot.frames));
      shot.image.setFrame(f);
      if (shot.follow) shot.image.setPosition(frame.hx + shot.follow.dx, frame.hy + shot.follow.dy);
      else if (shot.vx || shot.vy) {
        shot.vy += shot.gravity * frame.dt;
        shot.image.x += shot.vx * frame.dt;
        shot.image.y += shot.vy * frame.dt;
      }
      if (shot.fadeFrom < 1 && k > shot.fadeFrom) shot.image.setAlpha(shot.alpha * (1 - (k - shot.fadeFrom) / (1 - shot.fadeFrom)));
    }
    this.shots.length = write;
  }

  /** A reused per-frame image showing `name`, or null when its sheet is missing. */
  private piece(list: Phaser.GameObjects.Image[], index: number, name: MageFxName): Phaser.GameObjects.Image | null {
    const fx = MAGE_FX[name];
    if (!this.scene.textures.exists(fx.key)) return null;
    const image = (list[index] ??= this.add(this.scene.add.image(0, 0, fx.key)));
    if (image.texture.key !== fx.key) image.setTexture(fx.key);
    return image.setBlendMode(fx.light ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL).setOrigin(0.5, 0.5).setVisible(true);
  }

  private levelOf(id: SkillId): number {
    const p = this.world.player;
    if (p.basic.id === id) return p.basic.level;
    return p.skills.find((s) => s.id === id)?.level ?? 1;
  }
}

function easeOut(t: number): number {
  return 1 - (1 - t) * (1 - t);
}
