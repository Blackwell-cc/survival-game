import Phaser from 'phaser';
import { MONSTERS, type MonsterId, type PuddleKind } from '../data/monsters';
import { DT } from '../sim/constants';
import { boomFuse, globAt, type Glob } from '../sim/slime';
import type { SimEvent, SlimeTint } from '../sim/types';
import type { World } from '../sim/world';
import { MONSTER_LOOK } from './looks';
import { PUDDLE_ART_WIDTH, SLIME_FX, SLIME_SHEETS, type SlimeFxKey } from './slimeArt';
import type { Vfx } from './vfx';

/**
 * The slime family's effects (docs/03-stages-monsters.md "ครอบครัวสไลม์"): glossy goo pools on the ground (purple poison, teal
 * sticky goo, the King's green goo), spat globs flying in an arc with their shadow and the marked landing spot, the boom
 * slime's warning circle, slimes melting into a puddle when they die and the stains they leave, and splashes where goo lands.
 *
 * Everything is drawn in code first; Codex's painted sheets (src/render/slimeArt.ts SLIME_FX) take over a piece as soon as
 * their texture exists. Looks only: the sim (src/sim/slime.ts) decides what hits.
 */

interface Palette {
  /** Outline, dark, main, light, shine. */
  rim: number;
  dark: number;
  main: number;
  light: number;
  shine: number;
}

const PALETTE: Record<SlimeTint, Palette> = {
  green: { rim: 0x1d4a1e, dark: 0x3f9a34, main: 0x7ad84a, light: 0xb8f27a, shine: 0xf2ffe0 },
  toxic: { rim: 0x2a1238, dark: 0x6a2f94, main: 0xa35ad6, light: 0xd7a8ff, shine: 0xf6e8ff },
  goo: { rim: 0x0f3340, dark: 0x23808f, main: 0x4fc9c4, light: 0x9cf0e6, shine: 0xeefffb },
  boom: { rim: 0x4a1608, dark: 0xc8461e, main: 0xff8a3d, light: 0xffc46a, shine: 0xfff3d0 },
};

const PUDDLE_TINT: Partial<Record<PuddleKind, SlimeTint>> = { toxic: 'toxic', goo: 'goo', slime: 'green' };
const PUDDLE_ART: Partial<Record<PuddleKind, SlimeFxKey>> = { toxic: 'puddleToxic', goo: 'puddleGoo', slime: 'puddleGreen' };

/** The goo colour each slime melts into. */
const SLIME_TINT: Partial<Record<MonsterId, SlimeTint>> = {
  slimeGreen: 'green', slimePoison: 'toxic', slimeSticky: 'goo', slimeBoom: 'boom', kingSlime: 'green',
  bigSlime: 'green', toxicSlime: 'toxic', wardenSlime: 'goo', gluttonSlime: 'boom',
};

/** Depths: pools and stains sit on the grass under every shadow; flying goo above everything. */
const GROUND_DEPTH = -1.95e6;
const TOP_DEPTH = 1e7 - 4;
const MAX_STAINS = 70;
const STAIN_LIFE = 5;
const MAX_CORPSES = 40;
const MELT_TIME = 0.45;
const KING_MELT_TIME = 1.3;

interface Stain {
  x: number;
  y: number;
  r: number;
  tint: SlimeTint;
  life: number;
  scorch: boolean;
}

interface Corpse {
  image: Phaser.GameObjects.Image;
  time: number;
  life: number;
  sx: number;
  painted: boolean;
  frames: number;
}

interface Played {
  image: Phaser.GameObjects.Image;
  time: number;
  life: number;
  frames: number;
}

export class SlimeFx {
  private readonly scene: Phaser.Scene;
  private readonly world: World;
  private readonly vfx: Vfx;
  private readonly add: <T extends Phaser.GameObjects.GameObject>(object: T) => T;
  private readonly ground: Phaser.GameObjects.Graphics;
  private readonly top: Phaser.GameObjects.Graphics;
  private readonly stains: Stain[] = [];
  private readonly corpses: Corpse[] = [];
  private readonly spareCorpses: Phaser.GameObjects.Image[] = [];
  private readonly played: Played[] = [];
  private readonly sparePlayed: Phaser.GameObjects.Image[] = [];
  /** Images for painted pools and globs, reused every frame. */
  private readonly loopImages: Phaser.GameObjects.Image[] = [];
  private loopUsed = 0;

  constructor(
    scene: Phaser.Scene,
    world: World,
    vfx: Vfx,
    add: <T extends Phaser.GameObjects.GameObject>(object: T) => T,
  ) {
    this.scene = scene;
    this.world = world;
    this.vfx = vfx;
    this.add = add;
    this.ground = add(scene.add.graphics()).setDepth(GROUND_DEPTH);
    this.top = add(scene.add.graphics()).setDepth(TOP_DEPTH);
  }

  /** Reacts to the sim's happenings: deaths melt, goo splashes. Called for every event RunScene drains. */
  onEvent(event: SimEvent, heroX: number): void {
    if (event.type === 'kill') {
      const tint = SLIME_TINT[event.monster];
      if (tint) this.melt(event.monster, event.x, event.y, event.scale, tint, heroX);
    } else if (event.type === 'splat') {
      const pal = PALETTE[event.tint];
      this.vfx.gooSplash(event.x, event.y, event.radius, [pal.main, pal.dark, pal.light], event.tint === 'boom');
      if (event.tint === 'boom') this.play('boom', event.x, event.y, (event.radius * 2.1) / SLIME_FX.boom.cell, 0.5, 0.62);
      else if (event.radius >= 80) this.play('kingSlam', event.x, event.y, (event.radius * 2.2) / SLIME_FX.kingSlam.cell, 0.5, 0.7);
      else this.addStain(event.x, event.y, event.radius * 0.55, event.tint, false);
    }
  }

  /** Draws this frame. `alpha` places globs between sim ticks; `dt` is real seconds (0 while paused). */
  draw(alpha: number, dt: number, clock: number): void {
    const g = this.ground;
    const top = this.top;
    g.clear();
    top.clear();
    this.loopUsed = 0;
    this.drawStains(g, dt);
    this.drawPools(g, clock);
    this.drawFuses(g, clock);
    this.drawGlobs(g, top, alpha, clock);
    this.stepCorpses(dt);
    this.stepPlayed(dt);
    for (let i = this.loopUsed; i < this.loopImages.length; i++) this.loopImages[i].setVisible(false);
  }

  // ---------------------------------------------------------------- pools and stains

  private drawPools(g: Phaser.GameObjects.Graphics, clock: number): void {
    const hazards = this.world.hazards;
    for (let i = 0; i < hazards.length; i++) {
      const h = hazards[i];
      if (!h.alive || !h.kind) continue;
      const tint = PUDDLE_TINT[h.kind];
      if (!tint) continue;
      // Grows in over a fifth of a second, shrinks and fades over its last half second.
      const age = h.maxLife - h.life;
      const grow = Math.min(1, age / 0.2);
      const fade = Math.min(1, h.life / 0.5);
      const r = h.radius * (0.6 + 0.4 * easeOut(grow)) * (0.85 + 0.15 * fade);
      const art = PUDDLE_ART[h.kind];
      if (art && this.loopArt(art, h.x, h.y, (r * 2) / PUDDLE_ART_WIDTH, fade, clock + i * 0.37, 0.5, 6)) continue;
      drawPool(g, h.x, h.y, r, PALETTE[tint], fade, clock, i, tint);
    }
  }

  private addStain(x: number, y: number, r: number, tint: SlimeTint, scorch: boolean): void {
    if (this.stains.length >= MAX_STAINS) this.stains.shift();
    this.stains.push({ x, y, r, tint, life: STAIN_LIFE, scorch });
  }

  private drawStains(g: Phaser.GameObjects.Graphics, dt: number): void {
    let write = 0;
    for (const s of this.stains) {
      s.life -= dt;
      if (s.life <= 0) continue;
      this.stains[write++] = s;
      const fade = Math.min(1, s.life / 1.5);
      const pal = PALETTE[s.tint];
      const ry = s.r * 0.5;
      // A flat, dried-out smear: darker rim, the goo's colour, one dull shine.
      g.fillStyle(s.scorch ? 0x2a1a14 : pal.rim, 0.28 * fade).fillEllipse(s.x, s.y + 1, s.r * 2.1, ry * 2.1);
      g.fillStyle(s.scorch ? 0x4a2a1a : pal.dark, 0.32 * fade).fillEllipse(s.x, s.y, s.r * 1.8, ry * 1.7);
      if (!s.scorch) g.fillStyle(pal.light, 0.22 * fade).fillEllipse(s.x - s.r * 0.25, s.y - ry * 0.25, s.r * 0.6, ry * 0.5);
    }
    this.stains.length = write;
  }

  // ---------------------------------------------------------------- the boom slime's fuse

  private drawFuses(g: Phaser.GameObjects.Graphics, clock: number): void {
    for (const e of this.world.enemies) {
      const fuse = boomFuse(e);
      if (!fuse) continue;
      const pulse = 0.5 + 0.5 * Math.sin(clock * (10 + 30 * fuse.progress));
      const r = fuse.radius;
      g.fillStyle(0xff3a1a, 0.1 + 0.08 * pulse).fillEllipse(e.x, e.y, r * 2, r * 1.2);
      g.fillStyle(0xff6a2a, 0.22).fillEllipse(e.x, e.y, r * 2 * fuse.progress, r * 1.2 * fuse.progress);
      g.lineStyle(2, 0xff4d2a, 0.55 + 0.35 * pulse).strokeEllipse(e.x, e.y, r * 2, r * 1.2);
    }
  }

  // ---------------------------------------------------------------- globs in flight

  private drawGlobs(g: Phaser.GameObjects.Graphics, top: Phaser.GameObjects.Graphics, alpha: number, clock: number): void {
    const globs = this.world.globs;
    for (let i = 0; i < globs.length; i++) {
      const glob = globs[i];
      // The sim has already moved the glob to this tick; draw it where it was between the last two.
      const t = glob.t - (1 - alpha) * DT;
      const at = globAt(glob, t);
      const pal = PALETTE[glob.tint];
      // Where it will land: a ring that fills as it comes down.
      const r = glob.splash;
      g.fillStyle(pal.dark, 0.12 + 0.1 * at.u).fillEllipse(glob.tx, glob.ty, r * 2, r * 1.2);
      g.fillStyle(0xff4d4d, 0.16).fillEllipse(glob.tx, glob.ty, r * 2 * at.u, r * 1.2 * at.u);
      g.lineStyle(2, at.u > 0.7 ? 0xff5a4a : pal.light, 0.7).strokeEllipse(glob.tx, glob.ty, r * 2, r * 1.2);
      // Its shadow on the ground, smaller and fainter the higher it is.
      const size = glob.tint === 'green' ? 9 : 6;
      const high = Math.min(1, at.z / 120);
      g.fillStyle(0x000000, 0.28 * (1 - 0.6 * high)).fillEllipse(at.x, at.y, size * 2.4 * (1 - 0.4 * high), size * 1.1 * (1 - 0.4 * high));
      const art = glob.tint === 'toxic' ? 'globToxic' : glob.tint === 'green' ? 'globGreen' : null;
      if (art && this.loopArt(art, at.x, at.y - at.z, size / 9, 1, clock + i * 0.21, 0.5, 14)) continue;
      drawGlob(top, glob, at.x, at.y - at.z, size, pal, clock);
    }
  }

  // ---------------------------------------------------------------- deaths

  /** A slime melts into a flat puddle where it died (Codex's death sheet when it exists), leaving a stain. */
  private melt(monster: MonsterId, x: number, y: number, eventScale: number, tint: SlimeTint, heroX: number): void {
    const def = MONSTERS[monster];
    const scale = def.boss ? eventScale / 3 : eventScale;
    const radius = def.radius * scale;
    this.addStain(x, y, radius * 1.15, tint, false);
    if (this.corpses.length >= MAX_CORPSES) return;
    const look = MONSTER_LOOK[monster];
    const sheets = SLIME_SHEETS[monster];
    const painted = sheets !== undefined && this.scene.textures.exists(sheets.death);
    const key = painted && sheets ? sheets.death : look.key;
    if (!this.scene.textures.exists(key)) return;
    const image = (this.spareCorpses.pop() ?? this.add(this.scene.add.image(0, 0, key)))
      .setTexture(key, 0)
      .setOrigin(0.5, painted && sheets ? sheets.originY : look.originY)
      .setPosition(x, y + radius * 0.7)
      .setDepth(y)
      .setFlipX(heroX < x)
      .setScale(scale)
      .setAlpha(1)
      .clearTint()
      .setVisible(true);
    const life = def.boss ? KING_MELT_TIME : MELT_TIME;
    this.corpses.push({ image, time: 0, life, sx: scale, painted, frames: painted && sheets ? sheets.deathFrames : 1 });
  }

  private stepCorpses(dt: number): void {
    let write = 0;
    for (const c of this.corpses) {
      c.time += dt;
      const k = Math.min(1, c.time / c.life);
      if (k >= 1) {
        c.image.setVisible(false);
        this.spareCorpses.push(c.image);
        continue;
      }
      this.corpses[write++] = c;
      if (c.painted) {
        c.image.setFrame(Math.min(c.frames - 1, Math.floor(k * c.frames)));
        c.image.setAlpha(k > 0.8 ? (1 - k) / 0.2 : 1);
      } else {
        // Sags and spreads into a puddle, then soaks away.
        const melt = easeOut(Math.min(1, k / 0.7));
        c.image.setScale(c.sx * (1 + 0.55 * melt), c.sx * (1 - 0.78 * melt));
        c.image.setAlpha(k > 0.55 ? (1 - k) / 0.45 : 1);
      }
    }
    this.corpses.length = write;
  }

  // ---------------------------------------------------------------- painted sheets

  /** Plays a painted one-shot (the boom, the King's slam) if Codex's sheet exists; nothing otherwise (code effects still run). */
  private play(name: SlimeFxKey, x: number, y: number, scale: number, life: number, originY: number): void {
    const fx = SLIME_FX[name];
    if (!this.scene.textures.exists(fx.key)) return;
    const image = (this.sparePlayed.pop() ?? this.add(this.scene.add.image(0, 0, fx.key)))
      .setTexture(fx.key, 0)
      .setOrigin(0.5, originY)
      .setPosition(x, y)
      .setDepth(y + 2)
      .setScale(scale)
      .setAlpha(1)
      .setVisible(true);
    this.played.push({ image, time: 0, life, frames: fx.frames });
  }

  private stepPlayed(dt: number): void {
    let write = 0;
    for (const p of this.played) {
      p.time += dt;
      const k = p.time / p.life;
      if (k >= 1) {
        p.image.setVisible(false);
        this.sparePlayed.push(p.image);
        continue;
      }
      this.played[write++] = p;
      p.image.setFrame(Math.min(p.frames - 1, Math.floor(k * p.frames)));
    }
    this.played.length = write;
  }

  /** A looping painted sheet (a pool, a glob) for this frame; false when the file is not there (draw it in code instead). */
  private loopArt(name: SlimeFxKey, x: number, y: number, scale: number, alpha: number, clock: number, originY: number, fps: number): boolean {
    const fx = SLIME_FX[name];
    if (!this.scene.textures.exists(fx.key)) return false;
    let image = this.loopImages[this.loopUsed];
    if (!image) {
      image = this.add(this.scene.add.image(0, 0, fx.key));
      this.loopImages.push(image);
    }
    this.loopUsed++;
    const depth = name.startsWith('glob') ? TOP_DEPTH - 1 : GROUND_DEPTH + 1;
    if (image.texture.key !== fx.key) image.setTexture(fx.key);
    image
      .setFrame(Math.floor(clock * fps) % fx.frames)
      .setOrigin(0.5, originY)
      .setPosition(x, y)
      .setDepth(depth)
      .setScale(scale)
      .setAlpha(alpha)
      .setVisible(true);
    return true;
  }
}

// ---------------------------------------------------------------- code-drawn shapes

/**
 * A pool of goo seen from above at a slant: a dark rim, a darker lower half (the goo is deeper there), the main colour,
 * a curved shine on the upper left, and bubbles that swell and pop (poison) or slow strands (sticky goo).
 */
function drawPool(g: Phaser.GameObjects.Graphics, x: number, y: number, r: number, pal: Palette, fade: number, clock: number, seed: number, tint: SlimeTint): void {
  const ry = r * 0.58;
  // A soft lumpy edge: three overlapping ovals instead of one perfect one.
  const wob = Math.sin(clock * 2 + seed) * 0.04;
  g.fillStyle(pal.rim, 0.55 * fade);
  g.fillEllipse(x, y + 1, r * 2.08, ry * 2.12);
  g.fillEllipse(x - r * 0.42, y - ry * 0.1, r * 1.1 * (1 + wob), ry * 1.5);
  g.fillEllipse(x + r * 0.45, y + ry * 0.12, r * 1.05, ry * 1.4 * (1 - wob));
  g.fillStyle(pal.dark, 0.72 * fade).fillEllipse(x, y + ry * 0.08, r * 1.92, ry * 1.9);
  g.fillStyle(pal.main, 0.62 * fade).fillEllipse(x - r * 0.06, y - ry * 0.12, r * 1.6, ry * 1.45);
  // Shine: a long thin highlight and a dot, like light on wet jelly.
  g.fillStyle(pal.light, 0.55 * fade).fillEllipse(x - r * 0.32, y - ry * 0.42, r * 0.7, ry * 0.32);
  g.fillStyle(pal.shine, 0.7 * fade).fillEllipse(x - r * 0.5, y - ry * 0.5, r * 0.18, ry * 0.18);
  if (tint === 'toxic') {
    // Bubbles: each swells over its own cycle and pops.
    for (let k = 0; k < 3; k++) {
      const cycle = (clock * 0.9 + seed * 0.31 + k * 0.37) % 1;
      const bx = x + Math.cos(seed * 1.7 + k * 2.1) * r * 0.5;
      const by = y + Math.sin(seed * 1.3 + k * 2.4) * ry * 0.45;
      const br = 1.5 + cycle * r * 0.12;
      if (cycle > 0.9) {
        g.lineStyle(1, pal.light, 0.6 * fade).strokeCircle(bx, by, br + 2);
        continue;
      }
      g.fillStyle(pal.light, 0.7 * fade).fillCircle(bx, by, br);
      g.fillStyle(pal.shine, 0.8 * fade).fillCircle(bx - br * 0.35, by - br * 0.35, Math.max(0.8, br * 0.3));
    }
  } else {
    // Sticky goo: a couple of slow glints sliding across the surface.
    const glint = (clock * 0.35 + seed * 0.23) % 1;
    g.fillStyle(pal.shine, 0.35 * fade * Math.sin(glint * Math.PI)).fillEllipse(x - r * 0.6 + glint * r * 1.2, y + ry * 0.2, r * 0.3, ry * 0.12);
  }
}

/** A glob of goo in flight: outline, body, a darker underside, a shine, and droplets trailing behind it. */
function drawGlob(g: Phaser.GameObjects.Graphics, glob: Glob, x: number, y: number, size: number, pal: Palette, clock: number): void {
  // Trail: where it was a moment ago.
  for (let k = 1; k <= 3; k++) {
    const back = globAt(glob, glob.t - k * 0.045);
    const tr = size * (0.55 - k * 0.12);
    g.fillStyle(pal.main, 0.5 - k * 0.12).fillCircle(back.x, back.y - back.z, tr);
  }
  const wob = Math.sin(clock * 22) * 0.12;
  const rx = size * (1 + wob);
  const ry = size * (1 - wob);
  g.fillStyle(pal.rim, 1).fillEllipse(x, y, rx * 2 + 3, ry * 2 + 3);
  g.fillStyle(pal.dark, 1).fillEllipse(x, y, rx * 2, ry * 2);
  g.fillStyle(pal.main, 1).fillEllipse(x - rx * 0.12, y - ry * 0.15, rx * 1.6, ry * 1.5);
  g.fillStyle(pal.light, 0.9).fillEllipse(x - rx * 0.3, y - ry * 0.35, rx * 0.7, ry * 0.45);
  g.fillStyle(pal.shine, 1).fillCircle(x - rx * 0.42, y - ry * 0.45, Math.max(1, size * 0.18));
}

function easeOut(t: number): number {
  return 1 - (1 - t) * (1 - t);
}
