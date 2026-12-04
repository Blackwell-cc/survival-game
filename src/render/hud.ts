import type Phaser from 'phaser';
import { CLASSES, classNameKey } from '../data/classes';
import { COIN_ICON, COIN_PILE_FROM, COIN_PILE_ICON, GEAR, MATERIALS, MATERIAL_IDS, RARITIES, RARITY_IDS } from '../data/gear';
import { POTION } from '../data/items';
import { monsterNameKey } from '../data/monsters';
import { PASSIVES, PASSIVE_IDS, passiveDescKey, passiveNameKey, type PassiveId } from '../data/passives';
import { skillDescKey, skillNameKey } from '../data/skills';
import { monsterArrivals, swarmAt, type StageDef } from '../data/stages';
import { t } from '../i18n';
import type { SaveData } from '../save';
import type { AppliedRewards } from '../sim/bag';
import type { Choice } from '../sim/types';
import type { RunSummary, World } from '../sim/world';
import { PIXEL_ICON_SIZE, itemIconKey, passiveIconKey, skillIconKey } from './assets';
import { ELITE_TINT, MONSTER_ICON } from './looks';
import * as sfx from './sfx';
import { SkillBar, type SkillBarActions } from './skillbar';
import { COLOR, textStyle, wrapText } from './ui';

export interface HudActions extends SkillBarActions {
  pick(index: number): void;
  pause(): void;
  resume(): void;
  retry(): void;
  home(): void;
  toggleSound(): void;
  soundOn(): boolean;
}

const DEPTH = { hud: 1000, banner: 1500, overlay: 2000 };
/** Progress bar colors: elapsed fill, swarms ahead, swarms already survived. */
const PROGRESS = { fill: 0x4fd1e8, track: 0x2b2440, swarm: 0xff4d4d, swarmPast: 0x7a2a33, check: 0x47c463 };
/** Pixel icons on the progress bar are this many pixels wide before scaling. */
const ICON_PX = 11;
/** Below this screen width the progress bar gets its own row under the level and kill counter. */
const NARROW = 760;

/**
 * Level-up wheel (docs/02-classes.md): each card's icons roll past like a reel, then the cards land one by one
 * from left to right, all within about a second. Seconds after the cards appear when each card lands:
 */
const SPIN_LAND = [0.45, 0.65, 0.85];
/** How many faces roll past each card before it lands (more for later cards, so they keep rolling longer). */
const SPIN_FACES = [9, 12, 15];
/** Picks are ignored this long after the cards are revealed, so a key still held from the fight can't choose blind. */
const PICK_GUARD_MS = 250;
/** Pixel icons are framed into a face texture this many pixels square for the reel. */
const FACE_PX = 80;

/** A spin in progress: when it started, the faces each card rolls through (the last one is the real choice), and which cards have landed. */
interface Spin {
  start: number;
  faces: string[][];
  landed: boolean[];
}

/** One level-up card on screen. While it spins, `reel` holds the rolling window; after it lands, its normal content shows. */
interface CardSlot {
  index: number;
  choice: Choice;
  x: number;
  y: number;
  w: number;
  h: number;
  tall: boolean;
  bg: Phaser.GameObjects.Rectangle;
  reel: Phaser.GameObjects.GameObject[];
  faces: Phaser.GameObjects.Image[];
  icon: number;
  winTop: number;
  winBottom: number;
  lastFace: number;
}

/** Something worth seeing coming on the progress bar: a new monster, an elite, or the boss at the end. */
interface ProgressMarker {
  at: number;
  texture: string;
  tint: number | null;
  edge: number;
  boss: boolean;
  image?: Phaser.GameObjects.Image;
}

/**
 * Everything drawn on top of the field in screen space: bars, the run progress bar, banners, the
 * level-up cards and the pause and result panels. The scene gives it a function that hides objects
 * from the world camera.
 */
export class RunHud {
  private width = 0;
  private height = 0;
  private unit = 0;
  private bars!: Phaser.GameObjects.Graphics;
  private joystick!: Phaser.GameObjects.Graphics;
  private levelText!: Phaser.GameObjects.Text;
  private killsText!: Phaser.GameObjects.Text;
  private progress!: Phaser.GameObjects.Graphics;
  private progressLabel!: Phaser.GameObjects.Text;
  private markers: ProgressMarker[] = [];
  private bar = { x: 0, y: 0, w: 0, h: 0, badge: 0, scale: 2 };
  private bossText!: Phaser.GameObjects.Text;
  /** Arrows at the screen edge toward chests off screen. */
  private pointers!: Phaser.GameObjects.Graphics;
  private pointerIcons: Phaser.GameObjects.Image[] = [];
  private pauseButton: Phaser.GameObjects.GameObject[] = [];
  private overlay: Phaser.GameObjects.GameObject[] = [];
  private rebuildOverlay: (() => void) | null = null;
  private shown = { level: '', kills: -1, label: '' };
  private skillBar: SkillBar;
  private spin: Spin | null = null;
  private slots: CardSlot[] = [];
  private choiceHint: Phaser.GameObjects.Text | null = null;
  /** When the current cards were revealed (spin finished or skipped), for PICK_GUARD_MS. */
  private revealedAt = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly hideFromWorld: (object: Phaser.GameObjects.GameObject) => void,
    private readonly actions: HudActions,
    private readonly stage: StageDef,
  ) {
    this.bars = this.add(scene.add.graphics()).setDepth(DEPTH.hud);
    this.progress = this.add(scene.add.graphics()).setDepth(DEPTH.hud);
    this.joystick = this.add(scene.add.graphics()).setDepth(DEPTH.hud);
    this.pointers = this.add(scene.add.graphics()).setDepth(DEPTH.hud);
    this.levelText = this.add(scene.add.text(0, 0, '', textStyle(16, COLOR.text, '600'))).setOrigin(0, 0).setDepth(DEPTH.hud);
    this.progressLabel = this.add(scene.add.text(0, 0, '', textStyle(14, COLOR.danger, '600'))).setOrigin(0.5, 0).setDepth(DEPTH.hud);
    this.killsText = this.add(scene.add.text(0, 0, '', textStyle(16, COLOR.text))).setOrigin(1, 0).setDepth(DEPTH.hud);
    this.bossText = this.add(scene.add.text(0, 0, t(monsterNameKey('kingSlime')), textStyle(15, COLOR.text, '600')))
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.hud)
      .setVisible(false);
    this.skillBar = new SkillBar(scene, (object) => this.add(object), actions, DEPTH.hud);
  }

  layout(width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.unit = Math.min(width, height);
    const small = this.fontSize(0.03, 13, 20);
    const top = this.barHeight() + 6;
    this.levelText.setStyle(textStyle(small, COLOR.text, '600')).setPosition(10, top);
    this.killsText.setStyle(textStyle(small, COLOR.text)).setPosition(width - 58, top);
    this.bossText.setStyle(textStyle(small, COLOR.text, '600'));
    this.progressLabel.setStyle(textStyle(small, COLOR.danger, '600', { stroke: '#14111c', strokeThickness: 3 }));
    this.shown = { level: '', kills: -1, label: '' };
    this.layoutProgress(top, small);
    this.skillBar.layout(width, height);
    this.makePauseButton();
    if (this.rebuildOverlay) this.rebuildOverlay();
  }

  /** Called every frame. Texts only re-render when their value changes. */
  update(world: World): void {
    const p = world.player;
    const level = `${t('hud.level', { n: p.level })} · ${t(classNameKey(p.classId))}`;
    if (level !== this.shown.level) this.levelText.setText((this.shown.level = level));
    if (world.kills !== this.shown.kills) this.killsText.setText(t('hud.kills', { n: (this.shown.kills = world.kills) }));

    this.skillBar.update(world);
    this.updateSpin();
    const g = this.bars;
    g.clear();
    const barH = this.barHeight();
    g.fillStyle(COLOR.barBack, 0.85).fillRect(0, 0, this.width, barH);
    g.fillStyle(COLOR.xp, 1).fillRect(0, 0, this.width * Math.min(1, p.xp / p.xpNext), barH);

    const boss = world.boss?.enemy;
    const showBoss = !!boss && boss.alive;
    this.bossText.setVisible(showBoss);
    if (boss && showBoss) {
      // The boss is here: its health bar takes the progress bar's place.
      this.drawProgress(world, false);
      const { x, y, w, h } = this.bar;
      this.bossText.setPosition(this.width / 2, y - 4);
      g.fillStyle(COLOR.barBack, 0.9).fillRect(x - 3, y - 3, w + 6, h + 6);
      g.fillStyle(COLOR.boss, 1).fillRect(x, y, w * Math.max(0, boss.hp / boss.maxHp), h);
    } else {
      this.drawProgress(world, true);
    }
  }

  // ---------------------------------------------------------------- run progress bar

  /**
   * Lays out the progress bar that replaces the clock: it fills toward the boss, red stretches are
   * swarms, and badges above it show what is coming (new monsters, elites). The boss sits at the end.
   */
  private layoutProgress(top: number, small: number): void {
    const narrow = this.width < NARROW;
    const scale = Math.max(2, Math.floor(this.unit / 400));
    const badge = ICON_PX * scale + 8;
    const bossBadge = ICON_PX * (scale + 1) + 10;
    const h = Math.max(8, Math.round(this.unit * 0.014));
    const fullW = narrow ? this.width - 24 : Math.min(this.width * 0.46, 600);
    const w = Math.round(fullW - bossBadge - 6);
    const rowTop = narrow ? top + small * 1.5 + 6 : top;
    const y = Math.round(rowTop + badge + 8);
    const x = Math.round((this.width - fullW) / 2);
    this.bar = { x, y, w, h, badge, scale };
    this.progressLabel.setPosition(this.width / 2, y + h + 6);

    for (const m of this.markers) m.image?.destroy();
    const stage = this.stage;
    this.markers = [
      ...monsterArrivals(stage).map((a) => ({ at: a.at, texture: MONSTER_ICON[a.monster], tint: null, edge: 0xc9c2e0, boss: false })),
      ...stage.events.flatMap((e) =>
        e.kind === 'elite' ? [{ at: e.at, texture: MONSTER_ICON[e.monster], tint: ELITE_TINT, edge: 0xffd166, boss: false }] : [],
      ),
      { at: stage.bossAt, texture: MONSTER_ICON[stage.boss], tint: null, edge: COLOR.boss, boss: true },
    ];
    for (const m of this.markers) {
      const image = this.add(this.scene.add.image(0, 0, m.texture)).setScale(m.boss ? scale + 1 : scale).setDepth(DEPTH.hud + 1);
      if (m.tint !== null) image.setTint(m.tint);
      const [mx, my] = this.markerCenter(m);
      m.image = image.setPosition(Math.round(mx), Math.round(my));
    }
  }

  /** Where a marker's badge is centered: above the bar at its time, or past the end for the boss. */
  private markerCenter(m: ProgressMarker): [number, number] {
    const { x, y, w, h, badge, scale } = this.bar;
    if (m.boss) return [x + w + 6 + (ICON_PX * (scale + 1) + 10) / 2, y + h / 2];
    return [x + (w * m.at) / this.stage.bossAt, y - 8 - badge / 2];
  }

  private drawProgress(world: World, visible: boolean): void {
    const g = this.progress;
    g.clear();
    for (const m of this.markers) m.image?.setVisible(visible);
    this.progressLabel.setVisible(visible);
    if (!visible) return;

    const { x, y, w, h, badge, scale } = this.bar;
    const total = this.stage.bossAt;
    const time = world.time;
    const at = (seconds: number) => x + (w * Math.min(seconds, total)) / total;
    g.fillStyle(COLOR.barBack, 0.9).fillRoundedRect(x - 3, y - 3, w + 6, h + 6, Math.min(6, (h + 6) / 2));
    g.fillStyle(PROGRESS.track, 1).fillRect(x, y, w, h);
    g.fillStyle(PROGRESS.fill, 1).fillRect(x, y, at(time) - x, h);
    const now = swarmAt(this.stage, time);
    for (const swarm of this.stage.swarms) {
      const past = time >= swarm.to;
      const pulse = swarm === now ? 0.7 + 0.3 * Math.sin(time * 10) : 1;
      g.fillStyle(past ? PROGRESS.swarmPast : PROGRESS.swarm, pulse).fillRect(at(swarm.from), y, at(swarm.to) - at(swarm.from), h);
    }
    g.fillStyle(0xffffff, 1).fillRect(Math.round(at(time)) - 1, y - 4, 3, h + 8);

    for (const m of this.markers) {
      const [cx, cy] = this.markerCenter(m);
      const size = m.boss ? ICON_PX * (scale + 1) + 10 : badge;
      const left = Math.round(cx - size / 2);
      const topY = Math.round(cy - size / 2);
      const reached = time >= m.at;
      g.fillStyle(COLOR.barBack, 0.92).fillRoundedRect(left, topY, size, size, 5);
      g.lineStyle(2, m.edge, reached && !m.boss ? 0.45 : 1).strokeRoundedRect(left, topY, size, size, 5);
      if (!m.boss) g.fillStyle(m.edge, reached ? 0.45 : 1).fillTriangle(cx - 4, topY + size, cx + 4, topY + size, cx, topY + size + 5);
      m.image?.setAlpha(reached && !m.boss ? 0.45 : 1);
      if (reached && !m.boss) {
        // Passed: a green tick in the corner, like a checklist.
        const r = Math.max(5, scale * 3);
        const bx = left + size - 2;
        const by = topY + size - 2;
        g.fillStyle(PROGRESS.check, 1).fillCircle(bx, by, r);
        g.lineStyle(2, 0xffffff, 1);
        g.beginPath();
        g.moveTo(bx - r * 0.5, by);
        g.lineTo(bx - r * 0.1, by + r * 0.4);
        g.lineTo(bx + r * 0.55, by - r * 0.45);
        g.strokePath();
      }
    }

    const label = now ? 'swarm' : total - time <= 30 && time < total ? 'boss' : '';
    if (label !== this.shown.label) {
      this.shown.label = label;
      this.progressLabel.setText(label === 'swarm' ? t('hud.swarm') : label === 'boss' ? t('hud.bossSoon') : '');
      this.progressLabel.setColor(label === 'swarm' ? COLOR.danger : COLOR.accent);
    }
  }

  /** Draws the touch stick (or hides it when `active` is false). */
  drawJoystick(active: boolean, baseX: number, baseY: number, knobX: number, knobY: number, radius: number): void {
    const g = this.joystick;
    g.clear();
    if (!active) return;
    g.fillStyle(0xffffff, 0.12).fillCircle(baseX, baseY, radius);
    g.lineStyle(2, 0xffffff, 0.35).strokeCircle(baseX, baseY, radius);
    g.fillStyle(0xffffff, 0.45).fillCircle(knobX, knobY, radius * 0.42);
  }

  private bigBanner: Phaser.GameObjects.Text | null = null;

  /**
   * Arrows at the screen edge pointing to chests that are off screen, each with a small chest picture.
   * `targets` and `from` (the hero) are in screen pixels.
   */
  drawChestPointers(targets: readonly { x: number; y: number; gold: boolean }[], from: { x: number; y: number }): void {
    const g = this.pointers.clear();
    const size = Math.max(30, Math.min(46, this.unit * 0.07));
    const r = size / 2;
    const margin = r + 8;
    const left = margin;
    const right = this.width - margin;
    // Below the progress bar and its label (which has a row of its own on narrow screens).
    const top = this.bar.y + this.bar.h + this.fontSize(0.03, 13, 20) * 1.4 + margin;
    const bottom = Math.max(top + 1, this.skillBar.top - margin);
    const bob = Math.sin(this.scene.time.now / 180) * 3;
    let used = 0;
    for (const target of targets) {
      // Visible on screen: no arrow needed.
      if (target.x >= left && target.x <= right && target.y >= top && target.y <= bottom) continue;
      const dx = target.x - from.x;
      const dy = target.y - from.y;
      const sx = dx > 0 ? (right - from.x) / dx : dx < 0 ? (left - from.x) / dx : Infinity;
      const sy = dy > 0 ? (bottom - from.y) / dy : dy < 0 ? (top - from.y) / dy : Infinity;
      const scale = Math.max(0, Math.min(sx, sy, 1));
      const angle = Math.atan2(dy, dx);
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const x = Math.max(left, Math.min(right, from.x + dx * scale)) - cos * Math.max(0, bob);
      const y = Math.max(top, Math.min(bottom, from.y + dy * scale)) - sin * Math.max(0, bob);
      const color = target.gold ? 0xffd166 : 0xf3c98b;
      g.fillStyle(0x14111c, 0.78).fillCircle(x, y, r);
      g.lineStyle(2, color, 1).strokeCircle(x, y, r);
      const tip = r + size * 0.32;
      const side = size * 0.2;
      g.fillStyle(color, 1).fillTriangle(
        x + cos * tip, y + sin * tip,
        x + cos * (r + 2) - sin * side, y + sin * (r + 2) + cos * side,
        x + cos * (r + 2) + sin * side, y + sin * (r + 2) - cos * side,
      );
      const key = target.gold ? 'chestGold' : 'chestWood';
      const icon = (this.pointerIcons[used] ??= this.add(this.scene.add.image(0, 0, key)).setDepth(DEPTH.hud + 1));
      if (icon.texture.key !== key) icon.setTexture(key);
      icon.setVisible(true).setPosition(x, y + size * 0.04).setScale((size * 0.95) / 48);
      used++;
    }
    for (let i = used; i < this.pointerIcons.length; i++) this.pointerIcons[i].setVisible(false);
  }

  showBanner(text: string, color: string = COLOR.accent, small = false): void {
    const size = small ? this.fontSize(0.035, 15, 24) : this.fontSize(0.06, 24, 44);
    const banner = this.add(
      this.scene.add.text(this.width / 2, small ? Math.min(this.height * 0.84, this.skillBar.top - size * 2) : this.height * 0.3, wrapText(text, size, '600', this.width - 32), textStyle(size, color, '600', {
        stroke: '#14111c',
        strokeThickness: Math.max(3, Math.round(size / 7)),
      })),
    )
      .setOrigin(0.5)
      .setDepth(DEPTH.banner)
      .setScale(0.6)
      .setAlpha(0);
    if (!small) {
      // A new big message pushes the old one away instead of printing on top of it.
      const old = this.bigBanner;
      if (old?.active) {
        this.scene.tweens.killTweensOf(old);
        this.scene.tweens.add({ targets: old, alpha: 0, y: old.y - size, duration: 160, onComplete: () => old.destroy() });
      }
      this.bigBanner = banner;
    }
    this.scene.tweens.add({ targets: banner, scale: 1, alpha: 1, duration: 220, ease: 'Back.easeOut' });
    this.scene.tweens.add({
      targets: banner,
      alpha: 0,
      delay: small ? 4200 : 1800,
      duration: 500,
      onComplete: () => banner.destroy(),
    });
  }

  /** Shows the level-up cards; with `spin` they roll like a wheel first (the player can turn that off in settings). */
  showChoices(world: World, spin = true): void {
    const now = this.scene.time.now;
    this.spin = spin
      ? {
          start: now,
          faces: world.choices.map((choice, i) => this.reelFaces(world, choice, SPIN_FACES[Math.min(i, SPIN_FACES.length - 1)])),
          landed: world.choices.map(() => false),
        }
      : null;
    this.revealedAt = now;
    this.setOverlay(() => this.buildChoices(world));
  }

  /** True once the cards have stopped and the short guard after that has passed: a pick now counts. */
  choiceReady(): boolean {
    return !this.spin && this.scene.time.now - this.revealedAt >= PICK_GUARD_MS;
  }

  /** Lands every card at once (a tap or any key while the wheel spins). */
  skipSpin(): void {
    if (!this.spin) return;
    for (const slot of this.slots) this.land(slot, false);
    sfx.play('cardStop');
    this.finishSpin();
  }

  showPause(world: World): void {
    this.setOverlay(() => this.buildPause(world));
  }

  showResults(summary: RunSummary, save: SaveData, newBest: boolean, loot: AppliedRewards | null = null): void {
    this.setOverlay(() => this.buildResults(summary, save, newBest, loot));
  }

  clearOverlay(): void {
    this.rebuildOverlay = null;
    this.spin = null;
    this.destroyOverlay();
  }

  // ---------------------------------------------------------------- overlays

  private setOverlay(build: () => void): void {
    this.rebuildOverlay = () => {
      this.destroyOverlay();
      build();
    };
    this.rebuildOverlay();
  }

  private destroyOverlay(): void {
    for (const object of this.overlay) object.destroy();
    this.overlay = [];
    this.slots = [];
    this.choiceHint = null;
  }

  private buildChoices(world: World): void {
    this.dim(0.55).on('pointerdown', () => this.skipSpin());
    const titleSize = this.fontSize(0.05, 20, 36);
    const title = this.overlayText(
      this.width / 2,
      this.height * 0.13,
      t('choice.levelUp'),
      titleSize,
      COLOR.accent,
      '600',
    );
    title.setOrigin(0.5, 0.5);

    const count = world.choices.length;
    const gap = 14;
    const row = this.width >= 640 && this.width > this.height * 1.05;
    const areaTop = title.y + title.height / 2 + 16;
    // Keep the cards and the hint above the skill bar.
    const hintSize = this.fontSize(0.026, 12, 16);
    const areaBottom = Math.min(this.height * 0.88, this.skillBar.top - hintSize * 2.4);
    let cardW: number;
    let cardH: number;
    if (row) {
      cardW = Math.min(260, (this.width - 40 - gap * (count - 1)) / count);
      cardH = Math.min(240, areaBottom - areaTop);
    } else {
      cardW = Math.min(460, this.width - 32);
      cardH = Math.min(130, (areaBottom - areaTop - gap * (count - 1)) / count);
    }
    world.choices.forEach((choice, index) => {
      const x = row ? this.width / 2 + (index - (count - 1) / 2) * (cardW + gap) : this.width / 2;
      const y = row ? areaTop + cardH / 2 : areaTop + cardH / 2 + index * (cardH + gap);
      const slot = this.cardFrame(choice, index, x, y, cardW, cardH, row);
      this.slots.push(slot);
      if (this.isLanded(index)) this.cardContent(slot, false);
      else this.makeReel(slot);
    });

    this.choiceHint = this.overlayText(this.width / 2, this.skillBar.top - 8, t(this.spin ? 'choice.skip' : 'choice.hint'), hintSize, COLOR.muted).setOrigin(0.5, 1);
    this.updateSpin();
  }

  private isLanded(index: number): boolean {
    return !this.spin || this.spin.landed[index] === true;
  }

  /** The card's background. It only lights up on hover once landed; a tap while spinning skips the spin (see RunScene.pick). */
  private cardFrame(choice: Choice, index: number, x: number, y: number, w: number, h: number, tall: boolean): CardSlot {
    const landed = this.isLanded(index);
    const bg = this.track(this.scene.add.rectangle(x, y, w, h, COLOR.panel, 0.97))
      .setStrokeStyle(3, landed ? describeChoice(choice).edge : COLOR.panelEdge)
      .setDepth(DEPTH.overlay + 1);
    bg.setInteractive({ useHandCursor: true })
      .on('pointerover', () => {
        if (this.isLanded(index)) bg.setFillStyle(COLOR.buttonHover, 0.97);
      })
      .on('pointerout', () => bg.setFillStyle(COLOR.panel, 0.97))
      .on('pointerdown', () => this.scene.time.delayedCall(0, () => this.actions.pick(index)));
    return { index, choice, x, y, w, h, tall, bg, reel: [], faces: [], icon: 0, winTop: 0, winBottom: 0, lastFace: -1 };
  }

  // ---------------------------------------------------------------- level-up wheel

  /** The rolling window: a dark inset with two gold pointers at the middle line, and four face images that scroll through it. */
  private makeReel(slot: CardSlot): void {
    const { x, y, w, h, tall } = slot;
    const icon = Math.round(tall ? Math.min(96, w * 0.5, h * 0.42) : Math.min(80, h - 28));
    const winW = icon + 28;
    const winH = Math.round(tall ? Math.min(h - 28, icon * 2.4) : h - 16);
    slot.icon = icon;
    slot.winTop = y - winH / 2 + 3;
    slot.winBottom = y + winH / 2 - 3;
    const before = this.overlay.length;
    this.track(this.scene.add.rectangle(x, y, winW, winH, COLOR.barBack, 0.92))
      .setStrokeStyle(2, COLOR.panelEdge)
      .setDepth(DEPTH.overlay + 2);
    const pointer = Math.max(5, Math.round(icon * 0.09));
    const left = x - winW / 2 - 3;
    const right = x + winW / 2 + 3;
    this.track(this.scene.add.graphics())
      .setDepth(DEPTH.overlay + 4)
      .fillStyle(0xffd166, 1)
      .fillTriangle(left - pointer, y - pointer, left - pointer, y + pointer, left + 2, y)
      .fillTriangle(right + pointer, y - pointer, right + pointer, y + pointer, right - 2, y);
    for (let i = 0; i < 4; i++) slot.faces.push(this.track(this.scene.add.image(x, y, '__DEFAULT')).setDepth(DEPTH.overlay + 3).setVisible(false));
    slot.reel = this.overlay.slice(before);
  }

  private updateSpin(): void {
    const spin = this.spin;
    if (!spin) return;
    const elapsed = (this.scene.time.now - spin.start) / 1000;
    for (const slot of this.slots) {
      if (spin.landed[slot.index]) continue;
      if (elapsed >= landTime(slot.index)) this.land(slot, true);
      else this.drawReel(slot, elapsed);
    }
    if (this.spin && spin.landed.every(Boolean)) this.finishSpin();
  }

  /** Rolls the faces down through the window, fast at first and easing out onto the real choice. */
  private drawReel(slot: CardSlot, elapsed: number): void {
    const faces = this.spin?.faces[slot.index];
    if (!faces) return;
    const last = faces.length - 1;
    const t = Math.min(1, elapsed / landTime(slot.index));
    const pos = last * (1 - (1 - t) ** 3);
    const base = Math.floor(pos);
    if (base !== slot.lastFace) {
      if (slot.lastFace >= 0) sfx.play('tick');
      slot.lastFace = base;
    }
    const spacing = slot.icon * 1.12;
    slot.faces.forEach((image, j) => {
      const k = base - 1 + j;
      if (k < 0 || k > last) {
        image.setVisible(false);
        return;
      }
      this.placeFace(slot, image, faces[k], slot.y + (pos - k) * spacing, spacing);
    });
  }

  /** Puts one face at height cy, cut off where it leaves the window, fading toward the window's edges. */
  private placeFace(slot: CardSlot, image: Phaser.GameObjects.Image, key: string, cy: number, spacing: number): void {
    const size = slot.icon;
    image.setTexture(key);
    const fw = image.frame.width;
    const fh = image.frame.height;
    const scaleY = size / fh;
    image.setScale(size / fw, scaleY).setPosition(slot.x, cy);
    const top = cy - size / 2;
    const visibleTop = Math.max(top, slot.winTop);
    const visibleBottom = Math.min(top + size, slot.winBottom);
    if (visibleBottom <= visibleTop) {
      image.setVisible(false);
      return;
    }
    image.setCrop(0, (visibleTop - top) / scaleY, fw, (visibleBottom - visibleTop) / scaleY);
    image.setVisible(true).setAlpha(Math.max(0.3, 1 - Math.abs(cy - slot.y) / (spacing * 1.6)));
  }

  /** A card stops: the window goes, the real card appears with a flash and a little pop. */
  private land(slot: CardSlot, sound: boolean): void {
    const spin = this.spin;
    if (!spin || spin.landed[slot.index]) return;
    spin.landed[slot.index] = true;
    for (const object of slot.reel) object.destroy();
    slot.reel = [];
    slot.faces = [];
    slot.bg.setStrokeStyle(3, describeChoice(slot.choice).edge);
    this.cardContent(slot, true);
    if (sound) sfx.play('cardStop');
  }

  private finishSpin(): void {
    this.spin = null;
    this.revealedAt = this.scene.time.now;
    this.choiceHint?.setText(t('choice.hint'));
  }

  /** The faces a card rolls through: random icons from everything this character could be offered, ending on the real choice. */
  private reelFaces(world: World, choice: Choice, count: number): string[] {
    const p = world.player;
    const pool = [
      ...[p.basic.id, ...CLASSES[p.classId].skills.map((s) => s.id)].map(skillIconKey),
      ...PASSIVE_IDS.map((id) => this.pixelFace(passiveIconKey(id), PASSIVE_EDGE)),
      this.pixelFace(itemIconKey('potion'), HEAL_EDGE),
    ];
    const final = this.faceKey(choice);
    const faces: string[] = [];
    for (let i = 0; i < count; i++) {
      let key = pool[Math.floor(Math.random() * pool.length)];
      // No face twice in a row, and the one just before the end is never the answer, so the landing reads clearly.
      for (let tries = 0; tries < 8 && (key === faces[faces.length - 1] || (i === count - 1 && key === final)); tries++) {
        key = pool[Math.floor(Math.random() * pool.length)];
      }
      faces.push(key);
    }
    faces.push(final);
    return faces;
  }

  private faceKey(choice: Choice): string {
    if (choice.kind === 'skill') return skillIconKey(choice.id);
    if (choice.kind === 'passive') return this.pixelFace(passiveIconKey(choice.id), PASSIVE_EDGE);
    return this.pixelFace(itemIconKey('potion'), HEAL_EDGE);
  }

  /**
   * A pixel icon framed like the card icons, baked into one texture so it can roll and be cut off by the reel window.
   * Made once per icon and kept.
   */
  private pixelFace(iconKey: string, edge: number): string {
    const key = `face-${iconKey}`;
    const textures = this.scene.textures;
    if (textures.exists(key)) return key;
    const canvas = textures.createCanvas(key, FACE_PX, FACE_PX);
    if (!canvas) return iconKey;
    const ctx = canvas.getContext();
    const radius = Math.round(FACE_PX * 0.16);
    ctx.beginPath();
    ctx.moveTo(radius, 1);
    ctx.arcTo(FACE_PX - 1, 1, FACE_PX - 1, FACE_PX - 1, radius);
    ctx.arcTo(FACE_PX - 1, FACE_PX - 1, 1, FACE_PX - 1, radius);
    ctx.arcTo(1, FACE_PX - 1, 1, 1, radius);
    ctx.arcTo(1, 1, FACE_PX - 1, 1, radius);
    ctx.closePath();
    ctx.fillStyle = cssColor(COLOR.barBack);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = cssColor(edge);
    ctx.stroke();
    if (textures.exists(iconKey)) {
      const source = textures.get(iconKey).getSourceImage() as CanvasImageSource;
      const scale = Math.floor((FACE_PX - 12) / PIXEL_ICON_SIZE);
      const size = PIXEL_ICON_SIZE * scale;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(source, Math.round((FACE_PX - size) / 2), Math.round((FACE_PX - size) / 2), size, size);
    }
    canvas.refresh();
    return key;
  }

  /** The card's icon, number, name, tag and description. With `pop` (it just landed) they fade in under a white flash. */
  private cardContent(slot: CardSlot, pop: boolean): void {
    const { choice, index, x, y, w, h, tall } = slot;
    const info = describeChoice(choice);
    const before = this.overlay.length;
    const pad = 12;
    const titleSize = this.fontSize(0.038, 16, 24);
    const descSize = this.fontSize(0.028, 13, 17);
    let textLeft = x - w / 2 + pad;
    let cursorY = y - h / 2 + pad;

    // Every card shows an icon: on top in tall cards, on the left in wide ones.
    const box = Math.round(tall ? Math.min(72, h * 0.3) : Math.min(72, h - pad * 2));
    if (tall) {
      this.choiceIcon(choice, info.edge, x, cursorY + box / 2, box);
      cursorY += box + 6;
    } else {
      this.choiceIcon(choice, info.edge, textLeft + box / 2, y, box);
      textLeft += box + pad;
    }

    this.overlayText(x + w / 2 - 8, y - h / 2 + 6, String(index + 1), descSize, COLOR.muted).setOrigin(1, 0);

    const textWidth = x + w / 2 - pad - textLeft;
    const align = tall ? 'center' : 'left';
    const anchorX = tall ? x : textLeft;
    const originX = tall ? 0.5 : 0;
    const name = this.overlayText(anchorX, cursorY, info.title, titleSize, COLOR.text, '600', align).setOrigin(originX, 0);
    cursorY += name.height;
    const tag = this.overlayText(anchorX, cursorY, info.tag, descSize, info.tagColor, '600', align).setOrigin(originX, 0);
    cursorY += tag.height + 4;
    this.overlayText(anchorX, cursorY, wrapText(info.desc, descSize, 'normal', textWidth), descSize, COLOR.muted, 'normal', align).setOrigin(
      originX,
      0,
    );
    if (!pop) return;
    const made = this.overlay.slice(before) as unknown as Phaser.GameObjects.Components.Alpha[];
    for (const object of made) object.setAlpha(0);
    this.scene.tweens.add({ targets: made, alpha: 1, duration: 140 });
    slot.bg.setScale(1.06);
    this.scene.tweens.add({ targets: slot.bg, scale: 1, duration: 220, ease: 'Back.easeOut' });
    const flash = this.track(this.scene.add.rectangle(x, y, w, h, 0xffffff, 0.55)).setDepth(DEPTH.overlay + 5);
    this.scene.tweens.add({ targets: flash, alpha: 0, duration: 260, onComplete: () => flash.destroy() });
  }

  /** Draws a choice's icon centered on (x, y) in a box-px square. */
  private choiceIcon(choice: Choice, edge: number, x: number, y: number, box: number): void {
    if (choice.kind === 'skill') {
      this.track(this.scene.add.image(x, y, skillIconKey(choice.id))).setDisplaySize(box, box).setDepth(DEPTH.overlay + 2);
      return;
    }
    // Pixel icons have no frame of their own: give them one like the painted skill icons, and scale by whole pixels.
    const left = Math.round(x - box / 2);
    const top = Math.round(y - box / 2);
    const radius = Math.round(box * 0.16);
    this.track(this.scene.add.graphics())
      .setDepth(DEPTH.overlay + 2)
      .fillStyle(COLOR.barBack, 1)
      .fillRoundedRect(left, top, box, box, radius)
      .lineStyle(2, edge, 1)
      .strokeRoundedRect(left + 1, top + 1, box - 2, box - 2, radius);
    const key = choice.kind === 'passive' ? passiveIconKey(choice.id) : itemIconKey('potion');
    const scale = Math.max(1, Math.floor((box - 8) / PIXEL_ICON_SIZE));
    const half = Math.floor(box / 2);
    this.track(this.scene.add.image(left + half, top + half, key)).setScale(scale).setDepth(DEPTH.overlay + 3);
  }

  private buildPause(world: World): void {
    this.dim(0.7);
    const cx = this.width / 2;
    const titleSize = this.fontSize(0.06, 22, 40);
    const body = this.fontSize(0.03, 13, 18);
    let y = this.height * 0.14;
    this.overlayText(cx, y, t('hud.paused'), titleSize, COLOR.accent, '600').setOrigin(0.5, 0);
    y += titleSize * 1.8;
    this.overlayText(cx, y, t('hud.build'), body, COLOR.text, '600').setOrigin(0.5, 0);
    y += body * 1.6;
    const p = world.player;
    const lines = [
      ...[p.basic, ...p.skills].map((s) => `${t(skillNameKey(s.id))}  Lv ${s.level}`),
      ...p.passives.map((s) => `${t(passiveNameKey(s.id))}  Lv ${s.level}`),
    ];
    this.overlayText(cx, y, lines.join('\n'), body, COLOR.muted).setOrigin(0.5, 0).setLineSpacing(2);
    y += lines.length * body * 1.45 + body;
    this.overlayText(cx, y, wrapText(t('hud.controls'), body, 'normal', this.width - 40), body, COLOR.muted).setOrigin(0.5, 0);
    const buttonsY = Math.max(y + body * 3, this.height * 0.66);
    this.button(cx, buttonsY, t('hud.resume'), () => this.actions.resume(), true);
    const step = this.fontSize(0.045, 18, 28) * 2.4;
    this.button(cx, buttonsY + step, t(this.actions.soundOn() ? 'hud.soundOn' : 'hud.soundOff'), () => {
      this.actions.toggleSound();
      this.showPause(world);
    }, false);
    this.button(cx, buttonsY + step * 2, t('hud.home'), () => this.actions.home(), false);
  }

  private buildResults(summary: RunSummary, save: SaveData, newBest: boolean, loot: AppliedRewards | null): void {
    this.dim(0.75);
    const cx = this.width / 2;
    const titleSize = this.fontSize(0.08, 28, 56);
    const body = this.fontSize(0.034, 14, 22);
    let y = this.height * 0.16;
    this.overlayText(cx, y, t(summary.won ? 'result.won' : 'result.lost'), titleSize, summary.won ? COLOR.accent : COLOR.danger, '600').setOrigin(
      0.5,
      0,
    );
    y += titleSize * 1.7;
    const lines = [
      t('result.time', { v: formatTime(Math.floor(summary.time)) }),
      t('result.kills', { n: summary.kills }),
      t('result.level', { n: summary.level, class: t(classNameKey(summary.classId)) }),
    ];
    this.overlayText(cx, y, lines.join('\n'), body, COLOR.text).setOrigin(0.5, 0).setLineSpacing(4);
    y += lines.length * body * 1.55 + body * 0.6;
    if (newBest) {
      this.overlayText(cx, y, t('result.newBest'), body, COLOR.accent, '600').setOrigin(0.5, 0);
      y += body * 1.6;
    }
    const best = t('result.best', { kills: save.bestKills, wins: save.wins });
    this.overlayText(cx, y, wrapText(best, body * 0.85, 'normal', this.width - 40), body * 0.85, COLOR.muted).setOrigin(0.5, 0);
    if (loot) y = this.buildLoot(cx, y + body * 2.6, body, loot);
    const buttonsY = Math.max(y + body * 3.5, this.height * 0.72);
    this.button(cx, buttonsY, t('result.retry'), () => this.actions.retry(), true);
    this.button(cx, buttonsY + this.fontSize(0.045, 18, 28) * 2.4, t('result.home'), () => this.actions.home(), false);
  }

  /** What the run paid out: coins, materials and the gear (best first, in a frame of its rarity color). Returns the y below it. */
  private buildLoot(cx: number, top: number, body: number, loot: AppliedRewards): number {
    const scale = body >= 20 ? 2 : 1;
    const icon = PIXEL_ICON_SIZE * scale;
    const gap = Math.round(body * 0.8);
    const maxWidth = this.width - 32;
    const chips: { w: number; place: (x: number, y: number) => void }[] = [];
    const count = (key: string, label: string) => {
      const image = this.track(this.scene.add.image(0, 0, key)).setScale(scale).setOrigin(0, 0.5).setDepth(DEPTH.overlay + 3);
      const text = this.overlayText(0, 0, label, body * 0.95, COLOR.text, '600').setOrigin(0, 0.5);
      chips.push({
        w: icon + 4 + text.width,
        place: (x, y) => {
          image.setPosition(x, y);
          text.setPosition(x + icon + 4, y);
        },
      });
    };
    count(loot.coins >= COIN_PILE_FROM ? COIN_PILE_ICON : COIN_ICON, '+' + loot.coins.toLocaleString());
    for (const id of MATERIAL_IDS) {
      const n = loot.mats[id] ?? 0;
      if (n > 0) count(MATERIALS[id].icon, '×' + n.toLocaleString());
    }
    const SHOWN = 8;
    const gear = [...loot.items].sort((a, b) => RARITY_IDS.indexOf(b.rarity) - RARITY_IDS.indexOf(a.rarity) || b.tier - a.tier);
    for (const item of gear.slice(0, SHOWN)) {
      const box = icon + 8;
      const edge = parseInt(RARITIES[item.rarity].color.slice(1), 16);
      const frame = this.track(this.scene.add.rectangle(0, 0, box, box, COLOR.barBack)).setStrokeStyle(2, edge).setOrigin(0, 0.5).setDepth(DEPTH.overlay + 2);
      const image = this.track(this.scene.add.image(0, 0, GEAR[item.base].icon)).setScale(scale).setDepth(DEPTH.overlay + 3);
      chips.push({
        w: box,
        place: (x, y) => {
          frame.setPosition(x, y);
          image.setPosition(x + box / 2, y);
        },
      });
    }
    if (gear.length > SHOWN) {
      const more = this.overlayText(0, 0, '+' + (gear.length - SHOWN), body * 0.95, COLOR.muted, '600').setOrigin(0, 0.5);
      chips.push({ w: more.width, place: (x, y) => more.setPosition(x, y) });
    }
    // Flow the chips into centered rows.
    const rows: (typeof chips)[] = [[]];
    let rowWidth = 0;
    for (const chip of chips) {
      const row = rows[rows.length - 1];
      if (row.length > 0 && rowWidth + gap + chip.w > maxWidth) {
        rows.push([chip]);
        rowWidth = chip.w;
      } else {
        row.push(chip);
        rowWidth += (row.length > 1 ? gap : 0) + chip.w;
      }
    }
    const rowHeight = icon + 16;
    let y = top;
    for (const row of rows) {
      const width = row.reduce((sum, chip) => sum + chip.w, 0) + gap * (row.length - 1);
      let x = cx - width / 2;
      for (const chip of row) {
        chip.place(x, y + rowHeight / 2);
        x += chip.w + gap;
      }
      y += rowHeight;
    }
    this.overlayText(cx, y + 2, wrapText(t('result.lootNote'), body * 0.8, 'normal', this.width - 40), body * 0.8, COLOR.muted).setOrigin(0.5, 0);
    return y + body * 1.2;
  }

  // ---------------------------------------------------------------- building blocks

  private makePauseButton(): void {
    for (const object of this.pauseButton) object.destroy();
    const size = Math.max(34, Math.round(this.unit * 0.06));
    const x = this.width - size / 2 - 10;
    const y = this.barHeight() + 6 + size / 2;
    const bg = this.add(this.scene.add.rectangle(x, y, size, size, COLOR.button, 0.85))
      .setStrokeStyle(2, COLOR.panelEdge)
      .setDepth(DEPTH.hud);
    const icon = this.add(this.scene.add.graphics()).setDepth(DEPTH.hud + 1);
    const barW = Math.round(size * 0.14);
    const barH = Math.round(size * 0.44);
    icon.fillStyle(0xf4ecd8, 1);
    icon.fillRect(x - barW * 1.5, y - barH / 2, barW, barH);
    icon.fillRect(x + barW * 0.5, y - barH / 2, barW, barH);
    bg.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.scene.time.delayedCall(0, () => this.actions.pause()));
    this.pauseButton = [bg, icon];
    this.killsText.setX(x - size / 2 - 10);
  }

  private dim(alpha: number): Phaser.GameObjects.Rectangle {
    // Interactive so taps on the dimmed area don't reach the game below.
    return this.track(this.scene.add.rectangle(this.width / 2, this.height / 2, this.width, this.height, 0x0c0a12, alpha))
      .setDepth(DEPTH.overlay)
      .setInteractive();
  }

  private button(x: number, y: number, label: string, onPress: () => void, primary: boolean): void {
    const size = this.fontSize(0.045, 18, 28);
    const text = this.overlayText(x, y, label, size, COLOR.text, '600').setOrigin(0.5).setDepth(DEPTH.overlay + 3);
    const fill = primary ? COLOR.button : COLOR.panel;
    const bg = this.track(this.scene.add.rectangle(x, y, Math.max(text.width + size * 2.4, size * 8), text.height + size * 0.8, fill))
      .setStrokeStyle(2, primary ? COLOR.buttonEdge : COLOR.panelEdge)
      .setDepth(DEPTH.overlay + 2);
    bg.setInteractive({ useHandCursor: true })
      .on('pointerover', () => bg.setFillStyle(COLOR.buttonHover))
      .on('pointerout', () => bg.setFillStyle(fill))
      .on('pointerdown', () => this.scene.time.delayedCall(0, onPress));
  }

  private overlayText(
    x: number,
    y: number,
    text: string,
    size: number,
    color: string,
    weight = 'normal',
    align: 'center' | 'left' = 'center',
  ): Phaser.GameObjects.Text {
    return this.track(this.scene.add.text(x, y, text, textStyle(size, color, weight, { align }))).setDepth(DEPTH.overlay + 2);
  }

  /** Adds an object to the current overlay, so it is removed with it. */
  private track<T extends Phaser.GameObjects.GameObject>(object: T): T {
    this.overlay.push(object);
    return this.add(object);
  }

  private add<T extends Phaser.GameObjects.GameObject>(object: T): T {
    this.hideFromWorld(object);
    return object;
  }

  private barHeight(): number {
    return Math.max(8, Math.round(this.unit * 0.014));
  }

  private fontSize(share: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, this.unit * share));
  }
}

interface ChoiceInfo {
  title: string;
  tag: string;
  tagColor: string;
  desc: string;
  edge: number;
}

function describeChoice(choice: Choice): ChoiceInfo {
  switch (choice.kind) {
    case 'skill':
      return {
        title: t(skillNameKey(choice.id)),
        tag: choice.level === 1 ? t('choice.new') : t('choice.level', { n: choice.level }),
        tagColor: choice.level === 1 ? COLOR.accent : '#8fe3a0',
        desc: choice.level === 1 ? t(skillDescKey(choice.id)) : t('choice.skillUp'),
        edge: 0xffd166,
      };
    case 'passive':
      return {
        title: t(passiveNameKey(choice.id)),
        tag: choice.level === 1 ? t('choice.new') : t('choice.level', { n: choice.level }),
        tagColor: choice.level === 1 ? COLOR.accent : '#8fe3a0',
        desc: t(passiveDescKey(choice.id), { v: passiveValue(choice.id) }),
        edge: PASSIVE_EDGE,
      };
    case 'potion':
      return {
        title: t('choice.potion.name'),
        tag: '',
        tagColor: COLOR.muted,
        desc: t('choice.potion.desc', { n: Math.round(POTION.heal * 100) }),
        edge: HEAL_EDGE,
      };
  }
}

/** Edge colors of passive and potion cards (also used for their reel faces). */
const PASSIVE_EDGE = 0x7cc7ff;
const HEAL_EDGE = 0x5ad16a;

/** When card `index` lands, in seconds after the cards appear. */
function landTime(index: number): number {
  return SPIN_LAND[Math.min(index, SPIN_LAND.length - 1)] + Math.max(0, index - (SPIN_LAND.length - 1)) * 0.2;
}

function cssColor(color: number): string {
  return `#${color.toString(16).padStart(6, '0')}`;
}

function passiveValue(id: PassiveId): string {
  const def = PASSIVES[id];
  return def.display === 'percent' ? `${Math.round(def.perLevel * 100)}%` : String(def.perLevel);
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
