import Phaser from 'phaser';
import { t } from '../i18n';
import type { Objective } from '../sim/objectives';
import { PROP_ORIGIN_Y } from './assets';
import { DEFEND_CORE, DEFEND_ORIGIN_Y, ESCORT_GOAL, GOAL_ORIGIN_Y, coreFrame, type ObjectiveTheme } from './objectiveArt';
import { ROAD_STAMPS } from './stageKitArt';
import { TEX } from './textures';
import { COLOR, textStyle } from './ui';
import { BAR_INSET, kitFrame } from './uikit';
import { WAGON_ORIGIN_Y, ZONE_TEX } from './zoneArt';

/**
 * Draws a stage theme's objective (src/sim/objectives.ts): the escort wagon, the road it follows and the town gate
 * it is heading for; the defended farm (a farmhouse on the meadow, a glowing seed shrine in the forest) whose picture
 * changes as it is damaged; the raid camp with its crates. Also the feedback that protecting it needs: a health bar over
 * it, a red flash, a shake and sparks at every blow, a bar on the HUD with marks at 50% and 25%, and an arrow at the
 * screen edge when it is out of sight. The rules live in the sim; this only reads its fields. Painted art is optional
 * (src/render/objectiveArt.ts and src/render/zoneArt.ts have the stand-ins).
 */

/** Where the HUD bar goes: just under the run's progress bar (RunHud.objectiveSpace). */
export interface ObjectiveSpace {
  x: number;
  y: number;
  w: number;
  px: number;
  unit: number;
}

/** What the scene knows each frame, in screen terms. */
export interface ObjectiveView {
  clock: number;
  alpha: number;
  running: boolean;
  width: number;
  height: number;
  toScreen(x: number, y: number): { x: number; y: number };
  /** The hero in screen pixels. */
  hero: { x: number; y: number };
}

type Add = <T extends Phaser.GameObjects.GameObject>(object: T) => T;

const GROUND_DEPTH = -2.4e6;
const BAR_DEPTH = 1e7;
const HUD_DEPTH = 1100;
const GOOD = 0x5ad16a;
const WARN = 0xffc247;
const BAD = 0xff5d5d;
const HP_W = 96;
const HP_H = 11;
/** Seconds a blow's flash, shake and spark last. */
const HIT_TIME = 0.18;
const SPARK_TIME = 0.32;
/** The town gate stands this far behind the end of the road, so the wagon stops in front of its door. */
const GOAL_LIFT = 26;
/** The farm's picture stands this far below its centre (the hit circle) so monsters ring its walls. */
const CORE_DROP = 14;

/** Colours of the road: worn verge, edge, body, trodden middle, wheel ruts, stones. */
const ROADS: Record<ObjectiveTheme, { verge: number; edge: number; body: number; mid: number; rut: number; stone: number; glow: number | null }> = {
  meadow: { verge: 0x7fa04f, edge: 0x9a7a4a, body: 0xc9a672, mid: 0xdcc08a, rut: 0xa07f4c, stone: 0xb6b0a0, glow: null },
  mushroom: { verge: 0x30443a, edge: 0x3a2f28, body: 0x5d4a38, mid: 0x705a44, rut: 0x44362a, stone: 0x7a8a82, glow: 0x9ff4e0 },
};

interface Spark {
  x: number;
  y: number;
  age: number;
  angle: number;
}

/**
 * A road stamp split in two textures, made once: `fringe` holds only its grass (or moss) edge pixels, `body` everything
 * else. Null when the stamp is not loaded.
 */
function roadStampParts(scene: Phaser.Scene, key: string, fringe: readonly string[]): { fringe: string; body: string } | null {
  const names = { fringe: `${key}-fringe`, body: `${key}-body` };
  if (scene.textures.exists(names.fringe) && scene.textures.exists(names.body)) return names;
  if (!scene.textures.exists(key)) return null;
  const src = scene.textures.get(key).getSourceImage() as HTMLImageElement;
  const read = document.createElement('canvas');
  read.width = src.width;
  read.height = src.height;
  const rctx = read.getContext('2d');
  if (!rctx) return null;
  rctx.drawImage(src, 0, 0);
  const all = rctx.getImageData(0, 0, src.width, src.height);
  const grass = new Set(fringe.map((c) => parseInt(c.slice(1), 16)));
  const split = (keepGrass: boolean): HTMLCanvasElement => {
    const canvas = document.createElement('canvas');
    canvas.width = src.width;
    canvas.height = src.height;
    const ctx = canvas.getContext('2d')!;
    const out = ctx.createImageData(src.width, src.height);
    const d = all.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      if (grass.has((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]) !== keepGrass) continue;
      out.data[i] = d[i];
      out.data[i + 1] = d[i + 1];
      out.data[i + 2] = d[i + 2];
      out.data[i + 3] = d[i + 3];
    }
    ctx.putImageData(out, 0, 0);
    return canvas;
  };
  scene.textures.addCanvas(names.fringe, split(true));
  scene.textures.addCanvas(names.body, split(false));
  return names;
}

/** A number between 0 and 1 from a whole number (the same every time, so the road's stones never move). */
function hash(n: number): number {
  let h = Math.imul(n + 0x9e3779b9, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

export class ObjectiveFx {
  private readonly ground: Phaser.GameObjects.Graphics;
  private readonly bars: Phaser.GameObjects.Graphics;
  private readonly hud: Phaser.GameObjects.Graphics;
  private readonly label: Phaser.GameObjects.Text;
  private frame: Phaser.GameObjects.NineSlice | null = null;
  private space: ObjectiveSpace | null = null;
  private shown = '';
  private wagon: Phaser.GameObjects.Sprite | null = null;
  private shadow: Phaser.GameObjects.Image | null = null;
  private core: Phaser.GameObjects.Sprite | null = null;
  private crates: Phaser.GameObjects.Image[] = [];
  private broke = false;
  private readonly sparks: Spark[] = [];
  private seenStrike = 0;
  private lastClock = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly objective: Objective,
    private readonly inWorld: Add,
    private readonly inHud: Add,
    private readonly theme: ObjectiveTheme = 'meadow',
  ) {
    this.ground = inWorld(scene.add.graphics()).setDepth(GROUND_DEPTH);
    this.bars = inWorld(scene.add.graphics()).setDepth(BAR_DEPTH);
    this.hud = inHud(scene.add.graphics()).setDepth(HUD_DEPTH);
    this.label = inHud(scene.add.text(0, 0, '', textStyle(14, COLOR.text, '600', { stroke: '#14111c', strokeThickness: 3 }))).setOrigin(0.5, 1).setDepth(HUD_DEPTH);
    this.seenStrike = objective.strikeCount;
    this.build();
  }

  // ---------------------------------------------------------------- the pictures in the field

  private build(): void {
    const { scene, objective: o, theme } = this;
    const def = o.def;
    if (def.kind === 'escort') {
      const end = def.path[def.path.length - 1];
      this.road(def.path, end);
      this.plaza(end[0], end[1]);
      // The town gate at the end of the road; the wagon stops in front of its door.
      this.inWorld(scene.add.image(end[0], end[1] - GOAL_LIFT, ESCORT_GOAL[theme])).setOrigin(0.5, GOAL_ORIGIN_Y).setDepth(end[1] - GOAL_LIFT);
      this.shadow = this.inWorld(scene.add.image(0, 0, TEX.shadow)).setDepth(GROUND_DEPTH + 1).setScale(3.4, 1.2);
      this.wagon = this.inWorld(scene.add.sprite(0, 0, ZONE_TEX.wagon, 0)).setOrigin(0.5, WAGON_ORIGIN_Y);
    } else if (def.kind === 'defend') {
      const core = o.target;
      if (!core) return;
      this.ring(core.x, core.y + CORE_DROP, core.radius + 22, theme === 'mushroom' ? 0x9ff4e0 : 0xffd166);
      this.shadow = this.inWorld(scene.add.image(core.x, core.y + CORE_DROP, TEX.shadow)).setDepth(GROUND_DEPTH + 1).setScale(5.2, 1.7);
      this.core = this.inWorld(scene.add.sprite(core.x, core.y + CORE_DROP, DEFEND_CORE[theme], 0)).setOrigin(0.5, DEFEND_ORIGIN_Y).setDepth(core.y + CORE_DROP);
    } else {
      const [cx, cy] = def.camp;
      this.ring(cx, cy, 250, 0xe0524a);
      this.inWorld(scene.add.image(cx, cy - 8, 'tent')).setOrigin(0.5, 82 / 96).setDepth(cy - 8);
      this.inWorld(scene.add.image(cx + 52, cy + 34, 'campfire')).setOrigin(0.5, 37 / 48).setDepth(cy + 34);
      for (const c of o.crates) {
        this.crates.push(this.inWorld(scene.add.image(c.x, c.y, 'crate')).setOrigin(0.5, PROP_ORIGIN_Y.crate ?? 1).setScale(1.25).setDepth(c.y));
      }
    }
  }

  /**
   * A dirt road along the wagon's path: a worn verge, a darker edge, the packed body, a lighter trodden middle, dashed wheel
   * ruts and stones (in the forest, glowing spores) along the sides. All opaque, so joins never show.
   */
  private road(path: readonly (readonly [number, number])[], end: readonly [number, number]): void {
    const points: [number, number][] = path.map(([x, y]) => [x, y]);
    // The last stretch runs on to the gate's door.
    points.push([end[0], end[1] - GOAL_LIFT]);
    if (this.stampRoad(points)) return;
    const g = this.ground;
    const pal = ROADS[this.theme];
    const trace = (width: number, color: number) => {
      g.lineStyle(width, color, 1).beginPath().moveTo(points[0][0], points[0][1]);
      for (let i = 1; i < points.length; i++) g.lineTo(points[i][0], points[i][1]);
      g.strokePath();
      g.fillStyle(color, 1);
      for (const [x, y] of points) g.fillCircle(x, y, width / 2);
    };
    trace(58, pal.verge);
    trace(44, pal.edge);
    trace(38, pal.body);
    trace(18, pal.mid);
    let counter = 0;
    for (let i = 1; i < points.length; i++) {
      const [x0, y0] = points[i - 1];
      const [x1, y1] = points[i];
      const len = Math.hypot(x1 - x0, y1 - y0);
      if (len < 1) continue;
      const ux = (x1 - x0) / len;
      const uy = (y1 - y0) / len;
      // Wheel ruts: dashes on either side of the middle.
      g.lineStyle(3, pal.rut, 1);
      for (let d = 0; d < len - 12; d += 26) {
        for (const side of [-9, 9]) {
          const ax = x0 + ux * d - uy * side;
          const ay = y0 + uy * d + ux * side;
          g.lineBetween(ax, ay, ax + ux * 14, ay + uy * 14);
        }
      }
      // Stones along the edges, spores in the forest.
      for (let d = 6; d < len; d += 30) {
        const r = hash(counter++);
        const side = r < 0.5 ? -1 : 1;
        const off = 22 + hash(counter++) * 10;
        const px = x0 + ux * d - uy * off * side;
        const py = y0 + uy * d + ux * off * side;
        if (pal.glow !== null && r > 0.3 && r < 0.7) g.fillStyle(pal.glow, 0.75).fillRect(px - 1, py - 1, 3, 3);
        else g.fillStyle(pal.stone, 1).fillRect(px - 2, py - 1, 4 + Math.floor(hash(counter++) * 3), 3);
      }
    }
  }

  /**
   * The road from Codex's stamps (N42 meadow, N43 forest: src/render/stageKitArt.ts ROAD_STAMPS), the way the kit asks:
   * a stamp every 36 px along the path (32 near a bend), nudged up to 2 px sideways and flipped at random, never scaled or
   * turned, and drawn in two passes, first the grass edges of every stamp and then all their dirt on top, so the dirt
   * runs on unbroken and no grass edge cuts into the stamp before it. False when the stamps are not loaded.
   */
  private stampRoad(points: readonly (readonly [number, number])[]): boolean {
    const kit = ROAD_STAMPS[this.theme];
    const parts = kit.keys.map((key) => roadStampParts(this.scene, key, kit.fringe));
    if (parts.some((p) => p === null)) return false;
    const corners = points.slice(1, -1);
    let counter = 9000;
    const spots: { x: number; y: number; part: number; flipX: boolean; flipY: boolean }[] = [];
    let carry = 0;
    for (let i = 1; i < points.length; i++) {
      const [x0, y0] = points[i - 1];
      const [x1, y1] = points[i];
      const len = Math.hypot(x1 - x0, y1 - y0);
      if (len < 1) continue;
      const ux = (x1 - x0) / len;
      const uy = (y1 - y0) / len;
      let d = carry;
      while (d <= len) {
        const x = x0 + ux * d;
        const y = y0 + uy * d;
        const jitter = (hash(counter++) * 2 - 1) * 2;
        let roll = hash(counter++);
        let part = 0;
        while (part < kit.weights.length - 1 && roll >= kit.weights[part]) roll -= kit.weights[part++];
        spots.push({ x: Math.round(x - uy * jitter), y: Math.round(y + ux * jitter), part, flipX: hash(counter++) < 0.5, flipY: hash(counter++) < 0.5 });
        const nearBend = corners.some(([cx, cy]) => (cx - x) ** 2 + (cy - y) ** 2 < 40 * 40);
        d += nearBend ? 32 : 36;
      }
      carry = d - len;
    }
    for (const pass of ['fringe', 'body'] as const) {
      for (const s of spots) {
        const key = parts[s.part]![pass];
        this.inWorld(this.scene.add.image(s.x, s.y, key))
          .setFlip(s.flipX, s.flipY)
          .setDepth(GROUND_DEPTH - (pass === 'fringe' ? 2 : 1));
      }
    }
    return true;
  }

  /** Paving in front of the gate: where the wagon's journey ends. */
  private plaza(x: number, y: number): void {
    const g = this.ground;
    const forest = this.theme === 'mushroom';
    g.fillStyle(forest ? 0x24362f : 0x8a8498, 1).fillEllipse(x, y - 2, 150, 54);
    g.fillStyle(forest ? 0x4a6a60 : 0xb9b4c6, 1).fillEllipse(x, y - 4, 136, 46);
    g.fillStyle(forest ? 0x5c7e72 : 0xcfcade, 1).fillEllipse(x, y - 5, 112, 36);
    g.lineStyle(2, forest ? 0x3a544c : 0x9a94ae, 1);
    for (let i = -2; i <= 2; i++) g.lineBetween(x + i * 24 - 8, y - 20, x + i * 24 + 8, y + 12);
    g.lineStyle(3, 0xffd166, 0.8).strokeEllipse(x, y - 4, 150, 54);
  }

  /** A dashed ring on the ground. */
  private ring(x: number, y: number, radius: number, color: number): void {
    this.ground.fillStyle(color, 0.5);
    const n = Math.max(24, Math.round(radius / 5));
    for (let i = 0; i < n; i += 2) {
      const a = (i / n) * Math.PI * 2;
      this.ground.fillRect(x + Math.cos(a) * radius - 2, y + Math.sin(a) * radius * 0.8 - 2, 4, 4);
    }
  }

  // ---------------------------------------------------------------- HUD layout

  layout(space: ObjectiveSpace): void {
    this.space = space;
    this.frame?.destroy();
    const inset = BAR_INSET.x * space.px;
    const h = BAR_INSET.h * space.px;
    const y = space.y + this.labelHeight(space);
    this.frame = this.inHud(kitFrame(this.scene, 'ui_bar_frame', space.x + space.w / 2, y + h / 2, space.w + inset * 2, 0, space.px)).setDepth(HUD_DEPTH + 1);
    this.label.setStyle(textStyle(this.labelSize(space), COLOR.text, '600', { stroke: '#14111c', strokeThickness: 3 }));
    this.label.setPosition(space.x + space.w / 2, y - 2);
    this.shown = '';
  }

  private labelSize(space: ObjectiveSpace): number {
    return Math.max(12, Math.min(18, space.unit * 0.028));
  }

  private labelHeight(space: ObjectiveSpace): number {
    return Math.round(this.labelSize(space) * 1.5);
  }

  // ---------------------------------------------------------------- every frame

  update(view: ObjectiveView): void {
    const o = this.objective;
    const { clock, alpha } = view;
    const lost = o.result === 'lost';
    const target = o.target;
    const dt = view.running ? Math.max(0, Math.min(0.1, clock - this.lastClock)) : 0;
    this.lastClock = clock;
    this.bars.clear();

    if (target) {
      this.catchUpStrikes(target, dt);
      // A blow shakes whatever is hit for a moment: a few pixels, fading with the flash.
      const k = lost ? 0 : Math.max(0, Math.min(1, target.hit / HIT_TIME));
      const shakeX = Math.sin(clock * 90) * 3 * k;
      const shakeY = Math.cos(clock * 77) * 1.5 * k;
      const ratio = target.maxHp > 0 ? target.hp / target.maxHp : 0;

      if (this.wagon && this.shadow) {
        const x = lerp(target.prevX, target.x, alpha);
        const y = lerp(target.prevY, target.y, alpha);
        if (lost && !this.broke) {
          this.broke = true;
          this.wagon.setTexture(ZONE_TEX.wagonBroken);
        }
        if (!lost) this.wagon.setFrame(target.moving ? Math.floor(clock * 4) % 2 : 0);
        this.wagon.setPosition(x + shakeX, y + 6 + shakeY).setDepth(y).setFlipX(target.face < 0);
        this.flash(this.wagon, target.hit > 0 && !lost);
        this.shadow.setPosition(x, y + 4);
        this.hpBar(x, y - 112, ratio, clock, 'escort', target.hit > 0);
        this.drawSparks(x, y);
      }

      if (this.core) {
        this.core.setFrame(lost ? 2 : coreFrame(ratio));
        this.core.setPosition(target.x + shakeX, target.y + CORE_DROP + shakeY);
        if (lost) this.core.setTint(0x6a5a5a).setTintMode(Phaser.TintModes.MULTIPLY);
        else this.flash(this.core, target.hit > 0);
        this.hpBar(target.x, target.y + CORE_DROP - 126, ratio, clock, 'defend', target.hit > 0);
        this.drawSparks(target.x, target.y + CORE_DROP);
      }
    }

    if (this.crates.length > 0) {
      o.crates.forEach((c, i) => {
        const image = this.crates[i];
        image.setVisible(c.alive);
        if (!c.alive) return;
        const carried = c.carrier !== 0;
        // A carried crate bobs on the bandit's back, a crate at home sits on the ground.
        image.setPosition(c.x, c.y + (carried ? -8 + Math.sin(clock * 14 + i) * 2 : 0)).setDepth(carried ? c.y + 30 : c.y);
        if (carried) image.setTint(0xffc46a).setTintMode(Phaser.TintModes.MULTIPLY);
        else image.clearTint();
      });
    }

    this.drawHud(view);
  }

  private flash(image: Phaser.GameObjects.Sprite, on: boolean): void {
    if (on) image.setTint(0xff7a7a).setTintMode(Phaser.TintModes.MULTIPLY);
    else image.clearTint();
  }

  /** Sparks for the blows the sim made since the last frame, ageing the ones already flying. */
  private catchUpStrikes(target: { x: number; y: number; radius: number }, dt: number): void {
    const o = this.objective;
    if (o.strikeCount > this.seenStrike) {
      for (const s of o.strikes) {
        if (s.seq <= this.seenStrike) continue;
        // On the target's edge, on the side the attacker stands.
        const angle = Math.atan2(s.y - target.y, s.x - target.x);
        this.sparks.push({ x: Math.cos(angle) * target.radius * 0.9, y: Math.sin(angle) * target.radius * 0.7 - 24, age: 0, angle });
      }
      this.seenStrike = o.strikeCount;
      if (this.sparks.length > 40) this.sparks.splice(0, this.sparks.length - 40);
    }
    for (const s of this.sparks) s.age += dt;
    for (let i = this.sparks.length - 1; i >= 0; i--) if (this.sparks[i].age >= SPARK_TIME) this.sparks.splice(i, 1);
  }

  private drawSparks(cx: number, cy: number): void {
    const g = this.bars;
    for (const s of this.sparks) {
      const f = s.age / SPARK_TIME;
      const x = cx + s.x;
      const y = cy + s.y;
      g.fillStyle(0xff5d5d, 0.55 * (1 - f)).fillCircle(x, y, 9 * (1 - f) + 2);
      g.lineStyle(2, 0xfff0b0, 1 - f);
      for (let i = 0; i < 5; i++) {
        const a = s.angle + (i - 2) * 0.7;
        g.lineBetween(x + Math.cos(a) * (3 + f * 4), y + Math.sin(a) * (3 + f * 4), x + Math.cos(a) * (6 + f * 16), y + Math.sin(a) * (6 + f * 16));
      }
    }
  }

  /** The health bar floating over the wagon or farm: a mark, a framed bar with ticks at 50% and 25%, and a "!" when it is nearly gone. */
  private hpBar(x: number, y: number, ratio: number, clock: number, kind: 'escort' | 'defend', hit: boolean): void {
    const g = this.bars;
    const r = Math.max(0, Math.min(1, ratio));
    const low = r <= 0.25;
    const color = r > 0.5 ? GOOD : r > 0.25 ? WARN : BAD;
    const pulse = low ? 0.65 + 0.35 * Math.sin(clock * 12) : 1;
    const left = x - HP_W / 2 + 8;
    g.fillStyle(0x14111c, 0.95).fillRect(left - 3, y - 3, HP_W + 6, HP_H + 6);
    g.lineStyle(2, hit ? 0xffffff : 0x3a3550, 1).strokeRect(left - 3, y - 3, HP_W + 6, HP_H + 6);
    g.fillStyle(0x3a2a34, 1).fillRect(left, y, HP_W, HP_H);
    g.fillStyle(color, pulse).fillRect(left, y, HP_W * r, HP_H);
    g.fillStyle(0xffffff, 0.28 * pulse).fillRect(left, y, HP_W * r, 3);
    g.fillStyle(0x14111c, 0.9).fillRect(left + HP_W * 0.5 - 1, y, 2, HP_H).fillRect(left + HP_W * 0.25 - 1, y, 2, HP_H);
    // The mark on the left: a cart or a house on a dark disc.
    g.fillStyle(0x14111c, 1).fillCircle(left - 12, y + HP_H / 2, 11);
    g.lineStyle(2, color, 1).strokeCircle(left - 12, y + HP_H / 2, 11);
    this.mark(g, left - 12, y + HP_H / 2, 5.5, kind, color);
    if (low) {
      const by = y - 16 - Math.abs(Math.sin(clock * 8)) * 3;
      g.fillStyle(0x14111c, 1).fillTriangle(x, by - 12, x - 11, by + 8, x + 11, by + 8);
      g.fillStyle(BAD, 1).fillTriangle(x, by - 9, x - 8, by + 6, x + 8, by + 6);
      g.fillStyle(0xffffff, 1).fillRect(x - 1, by - 4, 3, 6).fillRect(x - 1, by + 3, 3, 2);
    }
  }

  /** A cart, a house or a crate, drawn plainly in one colour. */
  private mark(g: Phaser.GameObjects.Graphics, x: number, y: number, k: number, kind: 'escort' | 'defend' | 'raid', color: number): void {
    g.fillStyle(color, 1);
    if (kind === 'escort') g.fillRect(x - k * 1.4, y - k * 0.8, k * 2.8, k * 1.4).fillCircle(x - k * 0.8, y + k * 1.0, k * 0.5).fillCircle(x + k * 0.8, y + k * 1.0, k * 0.5);
    else if (kind === 'defend') g.fillTriangle(x - k * 1.5, y, x + k * 1.5, y, x, y - k * 1.5).fillRect(x - k, y, k * 2, k * 1.3);
    else g.fillRect(x - k * 1.2, y - k * 1.0, k * 2.4, k * 2.0);
  }

  private drawHud(view: ObjectiveView): void {
    const space = this.space;
    const g = this.hud;
    g.clear();
    if (!space) return;
    const o = this.objective;
    const h = BAR_INSET.h * space.px;
    const inset = BAR_INSET.x * space.px;
    const y = space.y + this.labelHeight(space) + BAR_INSET.y * space.px;
    const x = space.x;
    const w = space.w;

    let ratio = o.ratio();
    let text: string;
    if (o.target) {
      const name = this.targetName();
      text = `${name} ${Math.ceil(ratio * 100)}%`;
    } else {
      const total = o.crates.length;
      text = t('hud.crates', { n: o.cratesLeft, m: total });
      ratio = total > 0 ? o.cratesLeft / total : 1;
    }
    if (text !== this.shown) {
      this.shown = text;
      this.label.setText(text);
    }
    const low = ratio <= 0.25;
    const pulse = low ? 0.65 + 0.35 * Math.sin(view.clock * 10) : 1;
    const color = ratio > 0.5 ? GOOD : ratio > 0.25 ? WARN : BAD;
    this.label.setColor(low ? COLOR.danger : COLOR.text);
    g.fillStyle(COLOR.barBack, 0.95).fillRect(x, y, w, h);
    g.fillStyle(color, pulse).fillRect(x, y, w * Math.max(0, Math.min(1, ratio)), h);
    // Wagon and farm: marks where the 50% and 25% warnings come.
    if (o.target) g.fillStyle(0x14111c, 0.85).fillRect(Math.round(x + w * 0.5) - 1, y, 2, h).fillRect(Math.round(x + w * 0.25) - 1, y, 2, h);
    // Raid: a notch where "enough crates" ends.
    if (o.def.kind === 'raid' && o.crates.length > 0) {
      const at = x + (w * o.def.needed) / o.crates.length;
      g.fillStyle(0xffffff, 1).fillRect(Math.round(at) - 1, y - 2, 2, h + 4);
    }
    // Escort: how far along the road, as a thin strip with the wagon's mark under the bar.
    if (o.def.kind === 'escort') {
      const strip = Math.max(2, Math.round(space.px));
      const sy = y + h + 3;
      g.fillStyle(COLOR.barBack, 0.9).fillRect(x, sy, w, strip);
      g.fillStyle(0xffd166, 1).fillRect(x, sy, w * o.progress, strip);
      g.fillStyle(0xffffff, 1).fillRect(Math.round(x + w * o.progress) - 2, sy - 2, 4, strip + 4);
    }
    // Pointing at it when it is off screen.
    const focus = o.focus();
    this.pointer(g, view, focus.x, focus.y, inset, ratio);
  }

  private targetName(): string {
    const kind = this.objective.def.kind;
    if (kind === 'escort') return t('hud.wagon');
    return t(this.theme === 'mushroom' ? 'hud.ring' : 'hud.farm');
  }

  private pointer(g: Phaser.GameObjects.Graphics, view: ObjectiveView, x: number, y: number, inset: number, ratio: number): void {
    const at = view.toScreen(x, y);
    const size = Math.max(26, Math.min(40, Math.min(view.width, view.height) * 0.06));
    const r = size / 2;
    const margin = r + 8 + inset;
    const left = margin;
    const right = view.width - margin;
    const top = (this.space ? this.space.y + this.labelHeight(this.space) + 28 : 0) + margin;
    const bottom = Math.max(top + 1, view.height * 0.78);
    if (at.x >= left && at.x <= right && at.y >= top && at.y <= bottom) return;
    const dx = at.x - view.hero.x;
    const dy = at.y - view.hero.y;
    const sx = dx > 0 ? (right - view.hero.x) / dx : dx < 0 ? (left - view.hero.x) / dx : Infinity;
    const sy = dy > 0 ? (bottom - view.hero.y) / dy : dy < 0 ? (top - view.hero.y) / dy : Infinity;
    const scale = Math.max(0, Math.min(sx, sy, 1));
    const angle = Math.atan2(dy, dx);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const px = Math.max(left, Math.min(right, view.hero.x + dx * scale));
    const py = Math.max(top, Math.min(bottom, view.hero.y + dy * scale));
    // Red and throbbing while the wagon or farm is under attack or at half health or less.
    const target = this.objective.target;
    const urgent = target !== null && (target.hit > 0 || ratio <= 0.5);
    const throb = urgent ? 1 + 0.14 * Math.sin(view.clock * 11) : 1;
    const color = urgent ? BAD : this.objective.def.kind === 'raid' ? 0xff8a6a : 0xffd166;
    const rr = r * throb;
    g.fillStyle(0x14111c, 0.82).fillCircle(px, py, rr);
    g.lineStyle(urgent ? 3 : 2, color, 1).strokeCircle(px, py, rr);
    const tip = rr + size * 0.32;
    const side = size * 0.2;
    g.fillStyle(color, 1).fillTriangle(
      px + cos * tip, py + sin * tip,
      px + cos * (rr + 2) - sin * side, py + sin * (rr + 2) + cos * side,
      px + cos * (rr + 2) + sin * side, py + sin * (rr + 2) - cos * side,
    );
    // The mark inside the circle: a cart, a house or a crate, drawn plainly.
    this.mark(g, px, py, size * 0.16, this.objective.def.kind, color);
    // Wagon and farm: its health under the arrow, so the hero knows how urgent the run back is.
    if (target) {
      const bw = size * 1.5;
      const by = py + rr + 5;
      g.fillStyle(0x14111c, 0.9).fillRect(px - bw / 2 - 1, by - 1, bw + 2, 7);
      g.fillStyle(ratio > 0.5 ? GOOD : ratio > 0.25 ? WARN : BAD, 1).fillRect(px - bw / 2, by, bw * Math.max(0, Math.min(1, ratio)), 5);
    }
  }

  destroy(): void {
    this.frame?.destroy();
    this.frame = null;
  }
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
