import Phaser from 'phaser';
import { DT } from '../sim/constants';
import { FROST_SPEED, FROST_OUTER_SPEED, frostLayout, frostSkill, shardPoint, type FrostShard } from '../sim/frostOrbit';
import type { Effect } from '../sim/types';
import type { World } from '../sim/world';
import { MAX_SKILL_LEVEL } from '../data/skills';
import { loadSettings } from '../settings';
import { COMET_R, LEGEND_TEX, RING_EDGE } from './legendGlow';
import { FX_ART_SCALE, MAGE_FX, type MageFxName } from './mageFxArt';
import { VFX_QUALITY, VFX_TEX } from './vfx';

/**
 * Draws Frost Orbit (src/sim/frostOrbit.ts) with Codex's painted sheets (src/render/mageFxArt.ts): clear ice shards
 * circling the hero at chest height with a soft cold glow under each (and a frost trail from Lv3), a cold aura round the
 * hero while they circle, the floating ring of light at the top level, the cast light before the broken shards are
 * called back (a rune under the feet, light gathering at the staff), the summon flash, shards breaking on monsters and
 * the ice that freezes a monster at the top level. Also plays the magic bolt's hit burst (the bolt itself is drawn in
 * RunScene.drawShots). Light pieces use added light. Looks only: the sim decides what hits.
 */

/** Just above the ground tiles, under every shadow and sprite. */
const GROUND_DEPTH = -1.9e6 + 10;
/** Shards fly this far above their ground point (chest height). */
const LIFT = 16;
/** The cast light starts this many seconds before the broken shards are called back. */
const CHARGE = 0.35;
const SHARD_FPS = 12;
const LOOP_FPS = 10;
/** Seconds a called shard takes to grow to full size. */
const APPEAR = 0.22;
/** How far behind a shard's centre its trail is drawn (world px). */
const TRAIL_BACK = 15;
/** The big summon ring plays at most this often (seconds): in a crowd most shards break every call. */
const RING_EVERY = 2.5;
/** The top-level ring of light turns this fast (radians per second). */
const HALO_TURN = 0.35;
const ICE = 0x8fdcff;
const LANCE_GLOW = 0xfff0c0;
/** The legend saw's outer ring, a cooler violet-blue. */
const SAW_OUTER = 0xa9b4ff;
/** The staff tip relative to the hero's ground point (the hero faces right; mirrored when facing left). */
const STAFF_X = 13;
const STAFF_Y = -34;
/** Magic bolts fly this far above the ground (src/render/vfx.ts LIFT). */
const BOLT_LIFT = 18;

interface OneShot {
  image: Phaser.GameObjects.Image;
  time: number;
  life: number;
  frames: number;
  /** Drift in world px per second (sparkles). */
  vx: number;
  vy: number;
  /** Fade out over the second half of its life (sparkles). */
  fade: boolean;
  /** Keep the same offset from the hero while it plays (the summon flash, the cast burst). */
  follow: { dx: number; dy: number } | null;
}

export interface FrostFrame {
  alpha: number;
  /** Real seconds since the last frame; 0 while paused. */
  dt: number;
  clock: number;
  hx: number;
  hy: number;
  /** -1 facing left, 1 facing right. */
  face: number;
}

export class FrostOrbitFx {
  private readonly scene: Phaser.Scene;
  private readonly world: World;
  private readonly add: <T extends Phaser.GameObjects.GameObject>(object: T) => T;
  /** Shards drawn in code when their painted sheet is missing. */
  private readonly fallback: Phaser.GameObjects.Graphics;
  private readonly shardImages: Phaser.GameObjects.Image[] = [];
  private readonly trailImages: Phaser.GameObjects.Image[] = [];
  private readonly glowImages: Phaser.GameObjects.Image[] = [];
  /** The legend's saw (world.legend): a comet trail behind every shard, and a faint spinning rim per ring. */
  private readonly cometImages: Phaser.GameObjects.Image[] = [];
  private readonly rimImages: Phaser.GameObjects.Image[] = [];
  /** Shards and their glows are drawn this much bigger as the legend's saw. */
  private sawScale = 1;
  private aura: Phaser.GameObjects.Image | null = null;
  private halo: Phaser.GameObjects.Image | null = null;
  private circle: Phaser.GameObjects.Image | null = null;
  private orb: Phaser.GameObjects.Image | null = null;
  private readonly oneShots: OneShot[] = [];
  private readonly spare: Phaser.GameObjects.Image[] = [];
  private readonly seen = new WeakSet<Effect>();
  /** Per shard: seconds since it last appeared, and whether it was whole last frame. */
  private appear: number[] = [];
  private wasAlive: boolean[] = [];
  private shardList: readonly FrostShard[] | null = null;
  private readonly share: number;
  private readonly glowsOn: boolean;
  private sparkles = 0;
  private lastRing = -99;

  constructor(scene: Phaser.Scene, world: World, add: <T extends Phaser.GameObjects.GameObject>(object: T) => T) {
    this.scene = scene;
    this.world = world;
    this.add = add;
    const quality = loadSettings().quality;
    this.share = VFX_QUALITY[quality].share;
    this.glowsOn = quality !== 'low';
    this.fallback = add(scene.add.graphics());
  }

  draw(frame: FrostFrame): void {
    this.spawnNew(frame);
    this.fallback.clear();
    const owned = frostSkill(this.world);
    const orbit = this.world.frost;
    let used = 0;
    let anyWhole = false;
    if (owned && orbit) {
      const layout = frostLayout(this.world, owned);
      if (this.shardList !== orbit.shards) {
        // New or levelled-up rings: every shard grows in.
        this.shardList = orbit.shards;
        this.appear = orbit.shards.map(() => 0);
        this.wasAlive = orbit.shards.map((s) => s.alive);
      }
      const ahead = (frame.alpha - 1) * DT;
      // The legend's saw (owner 2026-12-06: "much wider and much faster, like a spinning chakra"): bigger blades with
      // long comet trails, so the fast rings read as two whirling wheels of ice.
      const saw = layout.spin > 1 && this.scene.textures.exists(LEGEND_TEX.comet);
      this.sawScale = saw ? 1.45 : 1;
      let comets = 0;
      for (let i = 0; i < orbit.shards.length; i++) {
        const shard = orbit.shards[i];
        if (shard.alive && !this.wasAlive[i]) this.appear[i] = 0;
        this.wasAlive[i] = shard.alive;
        this.appear[i] += frame.dt;
        if (!shard.alive) continue;
        anyWhole = true;
        const at = shardPoint(orbit, layout, shard, frame.hx, frame.hy, ahead);
        const turn = shard.ring === 1 ? FROST_OUTER_SPEED : FROST_SPEED;
        const heading = at.angle + (turn > 0 ? Math.PI / 2 : -Math.PI / 2);
        const grow = easeOut(Math.min(1, this.appear[i] / APPEAR));
        const lance = layout.maxed && shard.ring === 0;
        const big = lance || layout.level >= 3 || shard.ring === 1;
        this.drawShard(used++, i, at.x, at.y, heading, grow, lance ? 'frostLance' : big ? 'frostShardBig' : 'frostShard', lance, frame);
        if (saw) this.drawComet(comets++, frame.hx, frame.hy - LIFT, shard.ring === 1 ? layout.outerRadius : layout.radius, at.angle, turn < 0, shard.ring === 1, grow, at.y);
        if (layout.level >= 3) this.drawTrail(used - 1, i, at.x, at.y, heading, grow, frame.clock);
        else this.trailImages[used - 1]?.setVisible(false);
        if (frame.dt > 0 && layout.level >= 2 && Math.random() < frame.dt * (0.8 + 0.5 * layout.level) * this.share) {
          this.sparkle(at.x, at.y - LIFT, 8, 0.5);
        }
      }
      for (let k = comets; k < this.cometImages.length; k++) this.cometImages[k].setVisible(false);
      this.drawRims(frame, saw && anyWhole, layout.radius, layout.outerCount > 0 ? layout.outerRadius : 0);
      this.drawCastLight(frame, owned.timer, orbit.shards.some((s) => !s.alive), layout.maxed);
      this.drawAura(frame, anyWhole, layout.level, layout.maxed);
    } else {
      for (const image of this.cometImages) image.setVisible(false);
      this.drawRims(frame, false, 0, 0);
      this.drawCastLight(frame, 1, false, false);
      this.drawAura(frame, false, 1, false);
    }
    for (let k = used; k < this.shardImages.length; k++) this.shardImages[k].setVisible(false);
    for (let k = used; k < this.trailImages.length; k++) this.trailImages[k].setVisible(false);
    for (let k = used; k < this.glowImages.length; k++) this.glowImages[k].setVisible(false);
    this.stepOneShots(frame);
  }

  // ---------------------------------------------------------------- the rings

  private drawShard(
    k: number, index: number, x: number, y: number, heading: number, grow: number, name: MageFxName, lance: boolean, frame: FrostFrame,
  ): void {
    const fx = MAGE_FX[name];
    const sy = y - LIFT;
    if (this.glowsOn) {
      // A soft cold haze under each shard, drawn normally so it stays blue over the grass.
      const glow = (this.glowImages[k] ??= this.add(this.scene.add.image(0, 0, VFX_TEX.glow)));
      const size = (lance ? 34 : name === 'frostShardBig' ? 26 : 20) * this.sawScale;
      glow
        .setPosition(x, sy)
        .setTint(lance ? LANCE_GLOW : ICE)
        .setScale((size * grow) / 64)
        .setAlpha(0.4 * grow)
        .setDepth(y - 0.02)
        .setVisible(true);
    }
    if (!this.scene.textures.exists(fx.key)) {
      this.shardImages[k]?.setVisible(false);
      drawCodeShard(this.fallback.setDepth(y), x, sy, heading, (lance ? 14 : 9) * grow);
      return;
    }
    const image = (this.shardImages[k] ??= this.add(this.scene.add.image(0, 0, fx.key)));
    if (image.texture.key !== fx.key) image.setTexture(fx.key);
    image
      .setFrame((Math.floor(frame.clock * SHARD_FPS) + index * 3) % fx.frames)
      .setPosition(x, sy)
      .setRotation(heading)
      .setScale(FX_ART_SCALE * grow * this.sawScale)
      .setAlpha(grow)
      .setDepth(y)
      .setVisible(true);
  }

  /** The legend's saw: a comet of cold light along the ring behind a shard (its head on the shard). */
  private drawComet(k: number, cx: number, cy: number, radius: number, angle: number, backwards: boolean, outer: boolean, grow: number, depth: number): void {
    const image = (this.cometImages[k] ??= this.add(this.scene.add.image(0, 0, LEGEND_TEX.comet)).setBlendMode(Phaser.BlendModes.ADD));
    image
      .setPosition(cx, cy)
      .setRotation(angle)
      .setFlipY(backwards)
      .setScale(radius / COMET_R)
      .setTint(outer ? SAW_OUTER : ICE)
      .setAlpha((outer ? 0.7 : 0.85) * grow)
      .setDepth(depth - 0.03)
      .setVisible(true);
  }

  /** The legend's saw: a faint rim of light where each ring spins, flickering a little. */
  private drawRims(frame: FrostFrame, on: boolean, inner: number, outer: number): void {
    const radii = on ? [inner, outer].filter((r) => r > 0) : [];
    for (let k = 0; k < radii.length; k++) {
      const image = (this.rimImages[k] ??= this.add(this.scene.add.image(0, 0, LEGEND_TEX.ring)).setBlendMode(Phaser.BlendModes.ADD));
      image
        .setPosition(frame.hx, frame.hy - LIFT)
        .setScale(radii[k] / (128 * RING_EDGE))
        .setTint(k === 0 ? ICE : SAW_OUTER)
        .setAlpha(0.13 + 0.05 * Math.sin(frame.clock * 9 + k * 2))
        .setDepth(frame.hy - 0.6)
        .setVisible(true);
    }
    for (let k = radii.length; k < this.rimImages.length; k++) this.rimImages[k].setVisible(false);
  }

  private drawTrail(k: number, index: number, x: number, y: number, heading: number, grow: number, clock: number): void {
    const fx = MAGE_FX.frostTrail;
    if (!this.scene.textures.exists(fx.key)) return;
    const image = (this.trailImages[k] ??= this.add(this.scene.add.image(0, 0, fx.key)));
    image
      .setFrame((Math.floor(clock * LOOP_FPS) + index) % fx.frames)
      .setPosition(x - Math.cos(heading) * TRAIL_BACK, y - LIFT - Math.sin(heading) * TRAIL_BACK)
      .setRotation(heading)
      .setScale(FX_ART_SCALE * grow)
      .setAlpha(0.9 * grow)
      .setDepth(y - 0.01)
      .setVisible(true);
  }

  /** The cold aura while shards circle, and at the top level the floating ring of light. */
  private drawAura(frame: FrostFrame, on: boolean, level: number, maxed: boolean): void {
    const { hx, hy, clock } = frame;
    if (on) this.aura ??= this.light('frostAura');
    this.aura
      ?.setVisible(on)
      .setFrame(Math.floor(clock * LOOP_FPS) % MAGE_FX.frostAura.frames)
      .setPosition(hx, hy - 14)
      .setScale(FX_ART_SCALE * (0.9 + 0.05 * level))
      .setAlpha(0.85)
      .setDepth(hy - 0.5);
    const showHalo = on && maxed;
    if (showHalo) this.halo ??= this.light('frostHalo');
    this.halo
      ?.setVisible(showHalo)
      .setFrame(Math.floor(clock * LOOP_FPS * 0.8) % MAGE_FX.frostHalo.frames)
      .setPosition(hx, hy - 14)
      .setRotation(clock * HALO_TURN)
      .setScale(FX_ART_SCALE)
      .setAlpha(0.75 + 0.2 * Math.sin(clock * 3))
      .setDepth(hy - 0.4);
  }

  /** Just before the next window (or, at the top level, the next call of broken shards): a rune grows under the feet and light gathers at the staff tip. */
  private drawCastLight(frame: FrostFrame, timer: number, missing: boolean, maxed: boolean): void {
    // timer > 0: a manual-mode skill waiting at 0 for its button shows no rune.
    const charging = missing && timer > 0 && timer < CHARGE && this.world.phase === 'playing';
    const k = charging ? 1 - Math.max(0, timer) / CHARGE : 0;
    const { hx, hy, face } = frame;
    if (charging) {
      this.circle ??= this.light('castCircleFrost');
      this.orb ??= this.light('castOrbFrost');
    }
    const size = FX_ART_SCALE * (0.55 + 0.45 * easeOut(k)) * (maxed ? 1.2 : 1);
    this.circle
      ?.setVisible(charging)
      .setPosition(hx, hy + 2)
      .setRotation(frame.clock * 0.8)
      .setScale(size, size * 0.55)
      .setAlpha(0.9 * k)
      .setDepth(GROUND_DEPTH);
    this.orb
      ?.setVisible(charging)
      .setFrame(Math.min(MAGE_FX.castOrbFrost.frames - 1, Math.floor(k * MAGE_FX.castOrbFrost.frames)))
      .setPosition(hx + STAFF_X * face, hy + STAFF_Y)
      .setScale(FX_ART_SCALE)
      .setAlpha(1)
      .setDepth(hy + 1);
  }

  // ---------------------------------------------------------------- one-off effects

  private spawnNew(frame: FrostFrame): void {
    for (const fx of this.world.effects) {
      if (this.seen.has(fx)) continue;
      if (fx.kind === 'frostSummon') {
        this.seen.add(fx);
        this.summon(frame, fx.share);
      } else if (fx.kind === 'frostShatter') {
        this.seen.add(fx);
        this.play('frostShatter', fx.x, fx.y - LIFT, FX_ART_SCALE * (fx.big ? 1.2 : 1), fx.maxLife, fx.y + 1);
        const bits = Math.round((fx.big ? 5 : 3) * this.share);
        for (let n = 0; n < bits; n++) this.sparkle(fx.x, fx.y - LIFT, 60, 0.6);
      } else if (fx.kind === 'boltHit') {
        // The mage's basic attack: a violet burst where the bolt struck, bigger as the bolt levels up.
        this.seen.add(fx);
        const level = this.world.player.basic.level;
        const size = level >= MAX_SKILL_LEVEL ? 1.3 : 0.85 + 0.06 * level;
        this.play('boltHit', fx.x, fx.y - BOLT_LIFT, FX_ART_SCALE * size, fx.maxLife, fx.y + 30);
      } else if (fx.kind === 'frostFreeze') {
        this.seen.add(fx);
        this.play('frostFreeze', fx.x, fx.y - 9 * fx.scale, FX_ART_SCALE * fx.scale * 1.05, fx.maxLife, fx.y + 1);
      }
    }
  }

  /**
   * Shards come back: the staff flares. When most of the set returns (or a new set appears), a ring of cold light also
   * bursts out from behind the hero, at most every RING_EVERY seconds; other calls only get the flare, so the hero
   * stays easy to see in a fight.
   */
  private summon(frame: FrostFrame, share: number): void {
    const { hx, hy, face } = frame;
    const big = share >= 0.75 && frame.clock - this.lastRing >= RING_EVERY;
    if (big) this.lastRing = frame.clock;
    const burst = this.play('castBurstFrost', hx + STAFF_X * face, hy + STAFF_Y, FX_ART_SCALE * (big ? 0.8 : 0.45), big ? 0.45 : 0.3, hy + 1);
    if (burst) burst.follow = { dx: STAFF_X * face, dy: STAFF_Y };
    if (big) {
      const ring = this.play('frostSummon', hx, hy - 14, FX_ART_SCALE, 0.55, hy - 0.3);
      if (ring) {
        ring.follow = { dx: 0, dy: -14 };
        ring.image.setAlpha(0.8);
      }
    }
    const bits = Math.round((big ? 10 : 3) * this.share);
    for (let n = 0; n < bits; n++) this.sparkle(hx, hy - 14, 150, 0.5);
  }

  /** A tiny snowflake twinkle flying out from x,y at up to `speed` px/s. */
  private sparkle(x: number, y: number, speed: number, life: number): void {
    if (this.sparkles >= 90 * this.share) return;
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + 0.6 * Math.random());
    const shot = this.play('frostSparkle', x, y, FX_ART_SCALE * (0.6 + 0.5 * Math.random()), life * (0.7 + 0.6 * Math.random()), y + 40);
    if (!shot) return;
    shot.vx = Math.cos(a) * v;
    shot.vy = Math.sin(a) * v - 12;
    shot.fade = true;
    this.sparkles++;
  }

  private play(name: MageFxName, x: number, y: number, scale: number, life: number, depth: number): OneShot | null {
    const fx = MAGE_FX[name];
    if (!this.scene.textures.exists(fx.key)) return null;
    const image = (this.spare.pop() ?? this.add(this.scene.add.image(0, 0, fx.key)))
      .setTexture(fx.key, 0)
      .setBlendMode(fx.light ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL)
      .setPosition(x, y)
      .setRotation(0)
      .setScale(scale)
      .setAlpha(1)
      .setDepth(depth)
      .setVisible(true);
    const shot: OneShot = { image, time: 0, life: Math.max(0.05, life), frames: fx.frames, vx: 0, vy: 0, fade: false, follow: null };
    this.oneShots.push(shot);
    return shot;
  }

  private stepOneShots(frame: FrostFrame): void {
    let write = 0;
    for (const shot of this.oneShots) {
      shot.time += frame.dt;
      const k = shot.time / shot.life;
      if (k >= 1) {
        shot.image.setVisible(false);
        this.spare.push(shot.image);
        if (shot.image.texture.key === MAGE_FX.frostSparkle.key) this.sparkles--;
        continue;
      }
      this.oneShots[write++] = shot;
      shot.image.setFrame(Math.min(shot.frames - 1, Math.floor(k * shot.frames)));
      if (shot.follow) shot.image.setPosition(frame.hx + shot.follow.dx, frame.hy + shot.follow.dy);
      else if (shot.vx || shot.vy) {
        shot.image.x += shot.vx * frame.dt;
        shot.image.y += shot.vy * frame.dt;
        shot.vx *= 1 - Math.min(1, 3 * frame.dt);
        shot.vy *= 1 - Math.min(1, 3 * frame.dt);
      }
      if (shot.fade) shot.image.setAlpha(k < 0.5 ? 1 : 2 * (1 - k));
    }
    this.oneShots.length = write;
  }

  /** A looping piece that stays (aura, halo, cast rune and orb): added light or normal, as MAGE_FX says. */
  private light(name: MageFxName): Phaser.GameObjects.Image | null {
    const fx = MAGE_FX[name];
    if (!this.scene.textures.exists(fx.key)) return null;
    return this.add(this.scene.add.image(0, 0, fx.key))
      .setBlendMode(fx.light ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL)
      .setVisible(false);
  }
}

/** A plain ice diamond pointing along `heading`, for when the painted shard is missing. */
function drawCodeShard(g: Phaser.GameObjects.Graphics, x: number, y: number, heading: number, size: number): void {
  const c = Math.cos(heading);
  const s = Math.sin(heading);
  const w = size * 0.35;
  g.fillStyle(0x4aa8e0, 1).fillTriangle(x + c * size, y + s * size, x - s * w, y + c * w, x + s * w, y - c * w);
  g.fillTriangle(x - c * size * 0.6, y - s * size * 0.6, x - s * w, y + c * w, x + s * w, y - c * w);
  g.fillStyle(0xdff6ff, 1).fillTriangle(x + c * size * 0.8, y + s * size * 0.8, x - s * w * 0.5, y + c * w * 0.5, x + s * w * 0.5, y - c * w * 0.5);
}

function easeOut(t: number): number {
  return 1 - (1 - t) * (1 - t);
}
