import Phaser from 'phaser';
import { t } from '../i18n';
import type { Objective } from '../sim/objectives';
import { PROP_ORIGIN_Y, WINDMILL_HUB } from './assets';
import { TEX } from './textures';
import { COLOR, textStyle } from './ui';
import { BAR_INSET, kitFrame } from './uikit';
import { WAGON_ORIGIN_Y, ZONE_TEX } from './zoneArt';

/**
 * Draws a stage theme's objective (src/sim/objectives.ts): the escort wagon and the road it follows, the farm
 * (a windmill), the raid camp with its crates, plus a bar on the HUD (the wagon's or farm's HP, or the crates kept)
 * and an arrow at the screen edge when the wagon, farm or camp is out of sight. The rules live in the sim; this only
 * reads its fields. Painted art is optional (src/render/zoneArt.ts has the stand-ins).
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
const BAD = 0xff5d5d;
const ROAD = 0xf3e2b0;
const HP_W = 72;
const HP_H = 7;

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
  private farm: Phaser.GameObjects.Image | null = null;
  private sails: Phaser.GameObjects.Image | null = null;
  private crates: Phaser.GameObjects.Image[] = [];
  private broke = false;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly objective: Objective,
    private readonly inWorld: Add,
    private readonly inHud: Add,
  ) {
    this.ground = inWorld(scene.add.graphics()).setDepth(GROUND_DEPTH);
    this.bars = inWorld(scene.add.graphics()).setDepth(BAR_DEPTH);
    this.hud = inHud(scene.add.graphics()).setDepth(HUD_DEPTH);
    this.label = inHud(scene.add.text(0, 0, '', textStyle(14, COLOR.text, '600', { stroke: '#14111c', strokeThickness: 3 }))).setOrigin(0.5, 1).setDepth(HUD_DEPTH);
    this.build();
  }

  // ---------------------------------------------------------------- the pictures in the field

  private build(): void {
    const { scene, objective: o } = this;
    const def = o.def;
    if (def.kind === 'escort') {
      this.dots(def.path, 22, 3, ROAD, 0.5);
      const end = def.path[def.path.length - 1];
      this.ground.lineStyle(3, 0xffd166, 0.7).strokeCircle(end[0], end[1], 54);
      this.inWorld(scene.add.image(end[0] - 4, end[1] + 4, ZONE_TEX.flag)).setOrigin(0.1, 1).setScale(4).setDepth(end[1]);
      this.shadow = this.inWorld(scene.add.image(0, 0, TEX.shadow)).setDepth(GROUND_DEPTH + 1).setScale(3.4, 1.2);
      this.wagon = this.inWorld(scene.add.sprite(0, 0, ZONE_TEX.wagon, 0)).setOrigin(0.5, WAGON_ORIGIN_Y);
    } else if (def.kind === 'defend') {
      const farm = o.target;
      if (!farm) return;
      this.ring(farm.x, farm.y, farm.radius + 18, 0xffd166);
      this.farm = this.inWorld(scene.add.image(farm.x, farm.y, 'windmill')).setOrigin(0.5, 171 / 192).setDepth(farm.y);
      this.sails = this.inWorld(scene.add.image(farm.x, farm.y - WINDMILL_HUB, 'windmillSails')).setDepth(farm.y + 1);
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

  /** Small dots along a path (the wagon's road). */
  private dots(path: readonly (readonly [number, number])[], every: number, size: number, color: number, alpha: number): void {
    this.ground.fillStyle(color, alpha);
    let carry = 0;
    for (let i = 1; i < path.length; i++) {
      const [x0, y0] = path[i - 1];
      const [x1, y1] = path[i];
      const len = Math.hypot(x1 - x0, y1 - y0);
      for (let d = carry; d < len; d += every) {
        const f = d / len;
        this.ground.fillRect(x0 + (x1 - x0) * f - size / 2, y0 + (y1 - y0) * f - size / 2, size, size);
        carry = d + every - len;
      }
    }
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
    this.bars.clear();

    if (this.wagon && this.shadow && target) {
      const x = lerp(target.prevX, target.x, alpha);
      const y = lerp(target.prevY, target.y, alpha);
      if (lost && !this.broke) {
        this.broke = true;
        this.wagon.setTexture(ZONE_TEX.wagonBroken);
      }
      if (!lost) this.wagon.setFrame(target.moving ? Math.floor(clock * 4) % 2 : 0);
      this.wagon.setPosition(x, y + 6).setDepth(y).setFlipX(target.face < 0);
      if (target.hit > 0 && !lost) this.wagon.setTint(0xff9a9a).setTintMode(Phaser.TintModes.MULTIPLY);
      else this.wagon.clearTint();
      this.shadow.setPosition(x, y + 4);
      this.hpBar(x, y - 104, target.hp / target.maxHp);
    }

    if (this.farm && this.sails && target) {
      if (target.hit > 0 && !lost) this.farm.setTint(0xff9a9a).setTintMode(Phaser.TintModes.MULTIPLY);
      else if (lost) this.farm.setTint(0x6a5a5a).setTintMode(Phaser.TintModes.MULTIPLY);
      else this.farm.clearTint();
      if (view.running && !lost) this.sails.setRotation(clock * 0.7);
      this.hpBar(target.x, target.y - 198, target.hp / target.maxHp);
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

  /** A little health bar floating over the wagon or the farm. */
  private hpBar(x: number, y: number, ratio: number): void {
    const r = Math.max(0, Math.min(1, ratio));
    this.bars.fillStyle(COLOR.barBack, 0.9).fillRect(x - HP_W / 2 - 1, y - 1, HP_W + 2, HP_H + 2);
    this.bars.fillStyle(r > 0.3 ? GOOD : BAD, 1).fillRect(x - HP_W / 2, y, HP_W * r, HP_H);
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
      const name = o.def.kind === 'escort' ? t('hud.wagon') : t('hud.farm');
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
    const low = ratio < 0.3;
    const pulse = low ? 0.7 + 0.3 * Math.sin(view.clock * 10) : 1;
    this.label.setColor(low ? COLOR.danger : COLOR.text);
    g.fillStyle(COLOR.barBack, 0.95).fillRect(x, y, w, h);
    g.fillStyle(low ? BAD : GOOD, pulse).fillRect(x, y, w * Math.max(0, Math.min(1, ratio)), h);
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
    this.pointer(g, view, focus.x, focus.y, inset);
  }

  private pointer(g: Phaser.GameObjects.Graphics, view: ObjectiveView, x: number, y: number, inset: number): void {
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
    const color = this.objective.def.kind === 'raid' ? 0xff8a6a : 0xffd166;
    g.fillStyle(0x14111c, 0.78).fillCircle(px, py, r);
    g.lineStyle(2, color, 1).strokeCircle(px, py, r);
    const tip = r + size * 0.32;
    const side = size * 0.2;
    g.fillStyle(color, 1).fillTriangle(
      px + cos * tip, py + sin * tip,
      px + cos * (r + 2) - sin * side, py + sin * (r + 2) + cos * side,
      px + cos * (r + 2) + sin * side, py + sin * (r + 2) - cos * side,
    );
    // The mark inside the circle: a cart, a house or a crate, drawn plainly.
    g.fillStyle(color, 1);
    const k = size * 0.16;
    if (this.objective.def.kind === 'escort') g.fillRect(px - k * 1.4, py - k * 0.8, k * 2.8, k * 1.4).fillCircle(px - k * 0.8, py + k * 1.0, k * 0.5).fillCircle(px + k * 0.8, py + k * 1.0, k * 0.5);
    else if (this.objective.def.kind === 'defend') g.fillTriangle(px - k * 1.5, py, px + k * 1.5, py, px, py - k * 1.5).fillRect(px - k, py, k * 2, k * 1.3);
    else g.fillRect(px - k * 1.2, py - k * 1.0, k * 2.4, k * 2.0);
  }

  destroy(): void {
    this.frame?.destroy();
    this.frame = null;
  }
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
