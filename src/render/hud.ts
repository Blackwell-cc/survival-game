import type Phaser from 'phaser';
import { CLASSES, classNameKey } from '../data/classes';
import { POTION } from '../data/items';
import { monsterNameKey } from '../data/monsters';
import { PASSIVES, PASSIVE_IDS, passiveDescKey, passiveNameKey, type PassiveId } from '../data/passives';
import { MAX_SKILL_LEVEL, SKILLS, skillDescKey, skillMaxKey, skillNameKey, skillStats, type SkillId } from '../data/skills';
import { monsterArrivals, RED_WARN_SECONDS, swarmAt, type StageDef } from '../data/stages';
import { t } from '../i18n';
import type { SaveData } from '../save';
import type { AppliedRewards } from '../sim/bag';
import type { Choice } from '../sim/types';
import type { RunSummary, World } from '../sim/world';
import { PIXEL_ICON_SIZE, itemIconKey, passiveIconKey, skillIconKey } from './assets';
import { ELITE_TINT, MONSTER_ICON } from './looks';
import { MAX_EDGE, MAX_EDGE_CSS, maxFrameKey, maxIconKey } from './maxForm';
import { buildRewardBlock, stageTitle, type RewardHost } from './rewardPanel';
import * as sfx from './sfx';
import { SkillBar, type SkillBarActions } from './skillbar';
import { COLOR, textStyle, wrapText } from './ui';
import { BAR_INSET, KIT_HEIGHT, kitFrame, kitScale, type KitKey } from './uikit';

/** What the run did for the character (shown on the result screen). */
export interface CharGain {
  exp: number;
  won: boolean;
  levelBefore: number;
  levelAfter: number;
  /** EXP into the current level and needed for the next (0 at the cap). */
  into: number;
  need: number;
  /** Class skills this run's level-ups unlocked. */
  unlocked: SkillId[];
}

/** What a zone stage adds to the result screen (src/data/zones.ts): stars, why it was lost, and the way on. */
export interface ResultExtra {
  /** 1–3 on a win. */
  stars: number | null;
  /** Why a lost run was lost (the wagon broke...), or null for a plain defeat. */
  failText: string | null;
  /** Offer "next stage". */
  canNext: boolean;
  /** i18n key of the stage's name, shown under the ribbon in place of the map's name. */
  nameKey: string;
}

export interface HudActions extends SkillBarActions {
  pick(index: number): void;
  /** Zone stages: on to the next stage. */
  next?(): void;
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
 * from left to right. Owner 2026-12-06 (playtest round 7): the old wheel (all landed within 0.85 s) was over before
 * there was anything to hope for, so it now takes about 2.6 s and the last faces creep in slowly. A tap or any key
 * still lands every card at once. Seconds after the cards appear when each card lands:
 */
const SPIN_LAND = [1.2, 1.9, 2.6];
/** Extra seconds for each card past the third (none today: a level offers 3 cards). */
const SPIN_LAND_STEP = 0.7;
/** How many faces roll past each card before it lands (more for later cards, so they keep rolling longer). */
const SPIN_FACES = [14, 19, 24];
/** Picks are ignored this long after the cards are revealed, so a key still held from the fight can't choose blind. */
const PICK_GUARD_MS = 250;
/** Pixel icons are framed into a face texture this many pixels square for the reel. */
const FACE_PX = 80;
/** The shortest level-up card that still holds its label, icon, name, level and description: side by side, and stacked. */
const MIN_CARD_TALL = 200;
const MIN_CARD_WIDE = 84;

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
  bg: Phaser.GameObjects.NineSlice;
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
  frame?: Phaser.GameObjects.NineSlice;
}

/**
 * Everything drawn on top of the field in screen space: bars, the run progress bar, banners, the
 * level-up cards and the pause and result panels. The scene gives it a function that hides objects
 * from the world camera.
 */
/** The kill chain shows on the HUD from this many kills. */
const COMBO_SHOW = 10;

export class RunHud {
  /** Shows the character level instead of the run level (the prologue's level 99 legend never levels up in the run). */
  showCharLevel = false;
  private width = 0;
  private height = 0;
  private unit = 0;
  /** Screen pixels per art pixel of the UI kit (uikit.ts). */
  private px = 2;
  private xpFrame: Phaser.GameObjects.NineSlice | null = null;
  private barFrame: Phaser.GameObjects.NineSlice | null = null;
  /** Drawn over the bar frame and badges: the "now" tick, ticks on passed badges, the boss badge's red edge. */
  private progressTop!: Phaser.GameObjects.Graphics;
  private bars!: Phaser.GameObjects.Graphics;
  private joystick!: Phaser.GameObjects.Graphics;
  private levelText!: Phaser.GameObjects.Text;
  private killsText!: Phaser.GameObjects.Text;
  /** The kill chain under the kill count: "37 COMBO", popping on every kill, warmer colours as it grows. */
  private comboText!: Phaser.GameObjects.Text;
  private comboShown = 0;
  private comboPop = 0;
  /** The run's longest kill chain, for the results screen. */
  bestCombo = 0;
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

  /** The pause screen's "Main menu" was pressed once: the next press leaves the run. */
  private leaveArmed = false;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly hideFromWorld: (object: Phaser.GameObjects.GameObject) => void,
    private readonly actions: HudActions,
    private readonly stage: StageDef,
  ) {
    this.bars = this.add(scene.add.graphics()).setDepth(DEPTH.hud);
    this.progress = this.add(scene.add.graphics()).setDepth(DEPTH.hud);
    this.progressTop = this.add(scene.add.graphics()).setDepth(DEPTH.hud + 2);
    this.joystick = this.add(scene.add.graphics()).setDepth(DEPTH.hud);
    this.pointers = this.add(scene.add.graphics()).setDepth(DEPTH.hud);
    this.levelText = this.add(scene.add.text(0, 0, '', textStyle(16, COLOR.text, '600'))).setOrigin(0, 0).setDepth(DEPTH.hud);
    this.progressLabel = this.add(scene.add.text(0, 0, '', textStyle(14, COLOR.danger, '600'))).setOrigin(0.5, 0).setDepth(DEPTH.hud);
    this.killsText = this.add(scene.add.text(0, 0, '', textStyle(16, COLOR.text))).setOrigin(1, 0).setDepth(DEPTH.hud);
    this.comboText = this.add(scene.add.text(0, 0, '', textStyle(18, '#ffffff', '800'))).setOrigin(1, 0).setDepth(DEPTH.hud).setVisible(false);
    this.bossText = this.add(scene.add.text(0, 0, t(monsterNameKey(stage.boss)), textStyle(15, COLOR.text, '600')))
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.hud)
      .setVisible(false);
    this.skillBar = new SkillBar(scene, (object) => this.add(object), actions, DEPTH.hud);
  }

  layout(width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.unit = Math.min(width, height);
    this.px = kitScale(this.unit);
    this.xpFrame?.destroy();
    this.xpFrame = this.add(kitFrame(this.scene, 'ui_bar_frame', width / 2, this.barHeight() / 2, width, 0, this.px)).setDepth(DEPTH.hud + 1);
    const small = this.fontSize(0.03, 13, 20);
    const top = this.barHeight() + 6;
    this.levelText.setStyle(textStyle(small, COLOR.text, '600')).setPosition(10, top);
    this.killsText.setStyle(textStyle(small, COLOR.text)).setPosition(width - 58, top);
    this.comboText.setStyle(textStyle(Math.round(small * 1.25), '#ffffff', '800', { stroke: '#14111c', strokeThickness: 4 }));
    this.comboShown = -1;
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
    const level = `${t('hud.level', { n: this.showCharLevel ? p.charLevel : p.level })} · ${t(classNameKey(p.classId))}`;
    if (level !== this.shown.level) this.levelText.setText((this.shown.level = level));
    if (world.kills !== this.shown.kills) this.killsText.setText(t('hud.kills', { n: (this.shown.kills = world.kills) }));

    this.skillBar.update(world);
    this.updateSpin();
    const g = this.bars;
    g.clear();
    const inX = BAR_INSET.x * this.px;
    const inW = this.width - inX * 2;
    g.fillStyle(COLOR.barBack, 0.9).fillRect(inX, BAR_INSET.y * this.px, inW, BAR_INSET.h * this.px);
    g.fillStyle(COLOR.xp, 1).fillRect(inX, BAR_INSET.y * this.px, inW * Math.min(1, p.xp / p.xpNext), BAR_INSET.h * this.px);

    const boss = world.boss?.enemy;
    const showBoss = !!boss && boss.alive;
    this.bossText.setVisible(showBoss);
    if (boss && showBoss) {
      // The boss is here: its health bar takes the progress bar's place.
      this.drawProgress(world, false);
      const { x, y, w, h } = this.bar;
      this.bossText.setPosition(this.width / 2, y - 4);
      g.fillStyle(COLOR.barBack, 0.95).fillRect(x, y, w, h);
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
    const badge = this.badgeSize(scale, false);
    const bossBadge = this.badgeSize(scale, true);
    const h = BAR_INSET.h * this.px;
    const fullW = narrow ? this.width - 24 : Math.min(this.width * 0.46, 600);
    // A stage without a boss (src/data/zones.ts) has no boss badge at the end, so the bar takes the room.
    const w = Math.round(fullW - (this.stage.noBoss ? 0 : bossBadge + 6));
    const rowTop = narrow ? top + small * 1.5 + 6 : top;
    const y = Math.round(rowTop + badge + 8);
    const x = Math.round((this.width - fullW) / 2);
    this.bar = { x, y, w, h, badge, scale };
    this.progressLabel.setPosition(this.width / 2, y + h + 6);
    const inset = BAR_INSET.x * this.px;
    this.barFrame?.destroy();
    this.barFrame = this.add(kitFrame(this.scene, 'ui_bar_frame', x + w / 2, y + h / 2, w + inset * 2, 0, this.px)).setDepth(DEPTH.hud + 1);

    for (const m of this.markers) {
      m.image?.destroy();
      m.frame?.destroy();
    }
    const stage = this.stage;
    this.markers = [
      ...monsterArrivals(stage).map((a) => ({ at: a.at, texture: MONSTER_ICON[a.monster], tint: null, edge: 0xc9c2e0, boss: false })),
      ...stage.events.flatMap((e) =>
        e.kind === 'elite' ? [{ at: e.at, texture: MONSTER_ICON[e.monster], tint: ELITE_TINT, edge: 0xffd166, boss: false }] : [],
      ),
      ...(stage.noBoss ? [] : [{ at: stage.bossAt, texture: MONSTER_ICON[stage.boss], tint: null, edge: COLOR.boss, boss: true }]),
    ];
    for (const m of this.markers) {
      const image = this.add(this.scene.add.image(0, 0, m.texture)).setScale(m.boss ? scale + 1 : scale).setDepth(DEPTH.hud + 1);
      if (m.tint !== null) image.setTint(m.tint);
      const [mx, my] = this.markerCenter(m);
      m.image = image.setPosition(Math.round(mx), Math.round(my));
      const size = m.boss ? bossBadge : badge;
      m.frame = this.add(kitFrame(this.scene, 'ui_icon_frame', mx, my, size, size, this.px)).setDepth(DEPTH.hud);
    }
  }

  /** Where a marker's badge is centered: above the bar at its time, or past the end for the boss. */
  /** A badge fits its icon inside the icon frame's 3-art-px border. */
  private badgeSize(scale: number, boss: boolean): number {
    return ICON_PX * (boss ? scale + 1 : scale) + 6 * this.px + 4;
  }

  private markerCenter(m: ProgressMarker): [number, number] {
    const { x, y, w, h, badge, scale } = this.bar;
    if (m.boss) return [x + w + BAR_INSET.x * this.px + 4 + this.badgeSize(scale, true) / 2, y + h / 2];
    return [x + (w * m.at) / this.stage.bossAt, y - 8 - badge / 2];
  }

  private drawProgress(world: World, visible: boolean): void {
    const g = this.progress;
    const top = this.progressTop;
    g.clear();
    top.clear();
    for (const m of this.markers) {
      m.image?.setVisible(visible);
      m.frame?.setVisible(visible);
    }
    this.progressLabel.setVisible(visible);
    if (!visible) return;

    const { x, y, w, h, badge, scale } = this.bar;
    const total = this.stage.bossAt;
    const time = world.time;
    const at = (seconds: number) => x + (w * Math.min(seconds, total)) / total;
    g.fillStyle(PROGRESS.track, 1).fillRect(x, y, w, h);
    g.fillStyle(PROGRESS.fill, 1).fillRect(x, y, at(time) - x, h);
    const now = swarmAt(this.stage, time);
    for (const swarm of this.stage.swarms) {
      const past = time >= swarm.to;
      const pulse = swarm === now ? 0.7 + 0.3 * Math.sin(time * 10) : 1;
      g.fillStyle(past ? PROGRESS.swarmPast : PROGRESS.swarm, pulse).fillRect(at(swarm.from), y, at(swarm.to) - at(swarm.from), h);
    }
    top.fillStyle(0xffffff, 1).fillRect(Math.round(at(time)) - 1, y - 2 - this.px, 3, h + 4 + this.px * 2);

    for (const m of this.markers) {
      const [cx, cy] = this.markerCenter(m);
      const size = m.boss ? this.badgeSize(scale, true) : badge;
      const left = Math.round(cx - size / 2);
      const topY = Math.round(cy - size / 2);
      const reached = time >= m.at;
      const faded = reached && !m.boss;
      m.frame?.setAlpha(faded ? 0.5 : 1);
      // Coloured inner edge: gold for elites, red for the boss (plain monsters keep the frame's own gold).
      if (m.boss || m.tint !== null) {
        const inset = 3 * this.px;
        top.lineStyle(2, m.edge, faded ? 0.45 : 1).strokeRect(left + inset + 1, topY + inset + 1, size - inset * 2 - 2, size - inset * 2 - 2);
      }
      if (!m.boss) g.fillStyle(0xb88a2a, faded ? 0.45 : 1).fillTriangle(cx - 4, topY + size - 1, cx + 4, topY + size - 1, cx, topY + size + 5);
      m.image?.setAlpha(faded ? 0.45 : 1);
      if (reached && !m.boss) {
        // Passed: a green tick in the corner, like a checklist.
        const r = Math.max(5, scale * 3);
        const bx = left + size - 2;
        const by = topY + size - 2;
        top.fillStyle(PROGRESS.check, 1).fillCircle(bx, by, r);
        top.lineStyle(2, 0xffffff, 1);
        top.beginPath();
        top.moveTo(bx - r * 0.5, by);
        top.lineTo(bx - r * 0.1, by + r * 0.4);
        top.lineTo(bx + r * 0.55, by - r * 0.45);
        top.strokePath();
      }
    }

    const redSoon = this.stage.swarms.some((s) => s.red && time >= s.from - RED_WARN_SECONDS && time < s.from);
    const label = now?.red ? 'red' : now ? 'swarm' : redSoon ? 'redSoon' : !this.stage.noBoss && total - time <= 30 && time < total ? 'boss' : '';
    if (label !== this.shown.label) {
      this.shown.label = label;
      const keys: Record<string, string> = { red: 'hud.redZone', swarm: 'hud.swarm', redSoon: 'hud.redZoneSoon', boss: 'hud.bossSoon' };
      this.progressLabel.setText(keys[label] ? t(keys[label]) : '');
      this.progressLabel.setColor(label === 'boss' ? COLOR.accent : label === '' ? COLOR.accent : COLOR.danger);
    }
  }

  /** Where a stage objective's bar goes: right under the progress bar and its swarm label (src/render/objectiveFx.ts). */
  objectiveSpace(): { x: number; y: number; w: number; px: number; unit: number } {
    const { x, y, w, h } = this.bar;
    return { x, y: y + h + this.fontSize(0.03, 13, 20) * 1.5 + 4, w, px: this.px, unit: this.unit };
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
  private smallBanner: Phaser.GameObjects.Text | null = null;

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
    // A new message pushes the old one of the same size away instead of printing on top of it.
    const old = small ? this.smallBanner : this.bigBanner;
    if (old?.active) {
      this.scene.tweens.killTweensOf(old);
      this.scene.tweens.add({ targets: old, alpha: 0, y: old.y - size, duration: 160, onComplete: () => old.destroy() });
    }
    if (small) this.smallBanner = banner;
    else this.bigBanner = banner;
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
    // A tip or a banner still on screen would show through between the cards: clear them.
    for (const banner of [this.smallBanner, this.bigBanner]) {
      if (!banner?.active) continue;
      this.scene.tweens.killTweensOf(banner);
      banner.destroy();
    }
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

  /** The pause screen. Leaving the run asks once more first (a second press on the same button). */
  showPause(world: World, leaveArmed = false): void {
    this.leaveArmed = leaveArmed;
    this.setOverlay(() => this.buildPause(world));
  }

  showResults(summary: RunSummary, save: SaveData, newBest: boolean, gain: CharGain | null = null, loot: AppliedRewards | null = null, extra: ResultExtra | null = null): void {
    this.setOverlay(() => this.buildResults(summary, save, newBest, gain, loot, extra));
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
    const count = world.choices.length;
    const gap = 14;
    const row = this.width >= 640 && this.width > this.height * 1.05;
    const hintSize = this.fontSize(0.026, 12, 16);
    const ribbonH = KIT_HEIGHT.ui_ribbon * this.ribbonPx();
    // Round 8 (owner 2026-12-06): the title, the cards and the hint are one block in the middle of the screen. It never
    // covers the progress bar and its label above, nor the skill bar below.
    let minTop = this.bar.y + this.bar.h + this.fontSize(0.03, 13, 20) * 1.3;
    let maxBottom = Math.min(this.height - 6, this.skillBar.top - 6);
    const titleGap = 14;
    const hintH = hintSize * 2.2;
    let room = maxBottom - minTop - ribbonH - titleGap - hintH;
    // A phone on its side (740 × 360) leaves only ~60 px between the two bars: the cards' text then ran out over the skill bar.
    // When the cards would be too short to read, the block takes the whole height instead; the dim already covers the bars.
    const squeezed = row ? room < MIN_CARD_TALL : (room - gap * (count - 1)) / count < MIN_CARD_WIDE;
    if (squeezed) {
      minTop = 6;
      maxBottom = this.height - 4;
      room = maxBottom - minTop - ribbonH - titleGap - hintH;
    }
    let cardW: number;
    let cardH: number;
    if (row) {
      cardW = Math.min(270, (this.width - 40 - gap * (count - 1)) / count);
      cardH = Math.min(squeezed ? 244 : 256, room);
    } else {
      cardW = Math.min(460, this.width - 32);
      cardH = Math.min(140, (room - gap * (count - 1)) / count);
    }
    const cardsH = row ? cardH : count * cardH + (count - 1) * gap;
    const blockH = ribbonH + titleGap + cardsH + hintH;
    const top = Math.max(minTop, Math.min(this.height / 2 - blockH / 2, maxBottom - blockH));
    const titleY = top + ribbonH / 2;
    this.burst(this.width / 2, titleY);
    const title = this.ribbon(this.width / 2, titleY, t('choice.levelUp'));
    const areaTop = title.bottom + titleGap;

    world.choices.forEach((choice, index) => {
      const x = row ? this.width / 2 + (index - (count - 1) / 2) * (cardW + gap) : this.width / 2;
      const y = row ? areaTop + cardH / 2 : areaTop + cardH / 2 + index * (cardH + gap);
      const slot = this.cardFrame(choice, index, x, y, cardW, cardH, row);
      this.slots.push(slot);
      if (this.isLanded(index)) this.cardContent(slot, false);
      else this.makeReel(slot);
    });

    this.choiceHint = this.overlayText(this.width / 2, areaTop + cardsH + hintSize * 0.8, t(this.spin ? 'choice.skip' : 'choice.hint'), hintSize, COLOR.muted).setOrigin(0.5, 0);
    // Over the skill bar (short screens) the hint gets a dark plate so the slots behind it don't show through the letters.
    if (squeezed) this.choiceHint.setBackgroundColor('rgba(12, 10, 18, 0.85)').setPadding(10, 3, 10, 3);
    this.updateSpin();
  }

  private isLanded(index: number): boolean {
    return !this.spin || this.spin.landed[index] === true;
  }

  /** The card's background. It only lights up on hover once landed; a tap while spinning skips the spin (see RunScene.pick). */
  private cardFrame(choice: Choice, index: number, x: number, y: number, w: number, h: number, tall: boolean): CardSlot {
    const slot: CardSlot = { index, choice, x, y, w, h, tall, bg: null as unknown as Phaser.GameObjects.NineSlice, reel: [], faces: [], icon: 0, winTop: 0, winBottom: 0, lastFace: -1 };
    const info = describeChoice(choice);
    this.cardBack(slot, this.isLanded(index) ? info.card : 'ui_panel_dark', this.isLanded(index) && info.awake);
    return slot;
  }

  /** (Re)makes the card's frame: a plain dark panel while it spins, its kind's card once landed. It grows a little on hover. */
  private cardBack(slot: CardSlot, key: KitKey, awake = false): void {
    slot.bg?.destroy();
    const px = this.px;
    const texture = awake ? maxFrameKey(this.scene, key) : key;
    const bg = this.track(kitFrame(this.scene, key, slot.x, slot.y, slot.w, slot.h, px, texture)).setDepth(DEPTH.overlay + 1);
    bg.setInteractive({ useHandCursor: true })
      .on('pointerover', () => {
        if (this.isLanded(slot.index)) bg.setScale(px * 1.03);
      })
      .on('pointerout', () => bg.setScale(px))
      .on('pointerdown', () => this.scene.time.delayedCall(0, () => this.actions.pick(slot.index)));
    slot.bg = bg;
  }

  // ---------------------------------------------------------------- level-up wheel

  /** The rolling window: a dark inset with two gold pointers at the middle line, and four face images that scroll through it. */
  private makeReel(slot: CardSlot): void {
    const { x, y, w, h, tall } = slot;
    const icon = Math.round(tall ? Math.min(96, w * 0.5, h * 0.42) : Math.min(80, h - 28));
    const winW = icon + 14 * this.px;
    const winH = Math.round(tall ? Math.min(h - 28, icon * 2.4) : h - 16);
    slot.icon = icon;
    slot.winTop = y - winH / 2 + 3 * this.px;
    slot.winBottom = y + winH / 2 - 3 * this.px;
    const before = this.overlay.length;
    this.track(kitFrame(this.scene, 'ui_reel_window', x, y, winW, winH, this.px)).setDepth(DEPTH.overlay + 2);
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

  /** Rolls the faces down through the window, fast at first and easing out (quartic) so the last few faces creep in. */
  private drawReel(slot: CardSlot, elapsed: number): void {
    const faces = this.spin?.faces[slot.index];
    if (!faces) return;
    const last = faces.length - 1;
    const t = Math.min(1, elapsed / landTime(slot.index));
    const pos = last * (1 - (1 - t) ** 4);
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
    const info = describeChoice(slot.choice);
    this.cardBack(slot, info.card, info.awake);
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
    if (choice.kind === 'skill') return choice.level >= MAX_SKILL_LEVEL ? maxIconKey(this.scene, choice.id) : skillIconKey(choice.id);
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

  /**
   * The card's content (round 8, owner 2026-12-06: "make it look professional"). Top to bottom in a tall card: a label
   * that says what kind of card it is (active skill, passive skill, item), the icon, the name, the level row (tag and
   * five pips), a thin rule and the description. A wide card puts the icon on the left and the rest beside it.
   * With `pop` (it just landed) everything fades in under a white flash.
   */
  private cardContent(slot: CardSlot, pop: boolean): void {
    const { choice, index, x, y, w, h, tall } = slot;
    const info = describeChoice(choice);
    const before = this.overlay.length;
    const px = this.px;
    const pad = Math.max(12, 6 * px);
    const titleSize = this.fontSize(0.038, 16, 24);
    const descSize = this.fontSize(0.027, 13, 17);
    const labelSize = this.fontSize(0.025, 12, 16);
    const cardTop = y - h / 2 + pad;
    let textLeft = x - w / 2 + pad;
    let cursorY = cardTop;

    // The key number sits in the top-right corner, between the corner studs.
    this.overlayText(x + w / 2 - 11 * px, y - h / 2 + 3 * px, String(index + 1), descSize, COLOR.muted).setOrigin(1, 0);

    // A short side-by-side card (phone on its side) gives the description more of its height.
    const box = this.iconBox(tall ? Math.min(80, h * (h < 250 ? 0.22 : 0.3)) : Math.min(80, h - pad * 2));
    if (tall) {
      const label = this.typeLabel(x, cursorY, info, labelSize, 0.5);
      cursorY += label + 8;
      this.choiceIcon(choice, info.edge, x, cursorY + box / 2, box);
      cursorY += box + 6;
    } else {
      this.choiceIcon(choice, info.edge, textLeft + box / 2, y, box);
      textLeft += box + pad;
      const label = this.typeLabel(textLeft, cursorY, info, labelSize, 0);
      cursorY += label + 4;
    }

    const textWidth = x + w / 2 - pad - textLeft;
    const align = tall ? 'center' : 'left';
    const anchorX = tall ? x : textLeft;
    const originX = tall ? 0.5 : 0;
    const name = this.overlayText(anchorX, cursorY, info.title, titleSize, COLOR.text, '600', align).setOrigin(originX, 0);
    if (name.width > textWidth) name.setScale(Math.max(0.7, textWidth / name.width));
    cursorY += name.displayHeight;
    cursorY += this.levelRow(anchorX, cursorY, info, descSize, originX) + 4;

    if (tall) {
      const rule = this.track(this.scene.add.graphics()).setDepth(DEPTH.overlay + 2);
      rule.fillStyle(info.edge, 0.35).fillRect(Math.round(x - w * 0.32), Math.round(cursorY), Math.round(w * 0.64), Math.max(1, Math.round(px / 2)));
      cursorY += 6;
    }
    const desc = this.overlayText(anchorX, cursorY, wrapText(info.desc, descSize, 'normal', textWidth), descSize, info.descColor, 'normal', align).setOrigin(
      originX,
      0,
    );
    // A long description on a short card shrinks to stay inside the frame.
    const room = y + h / 2 - pad * 0.7 - cursorY;
    if (desc.height > room) desc.setScale(Math.max(0.68, room / desc.height));
    if (!pop) return;
    const made = this.overlay.slice(before) as unknown as Phaser.GameObjects.Components.Alpha[];
    for (const object of made) object.setAlpha(0);
    this.scene.tweens.add({ targets: made, alpha: 1, duration: 140 });
    slot.bg.setScale(px * 1.06);
    this.scene.tweens.add({ targets: slot.bg, scale: px, duration: 220, ease: 'Back.easeOut' });
    const flash = this.track(this.scene.add.rectangle(x, y, w - 4 * px, h - 4 * px, 0xffffff, 0.55)).setDepth(DEPTH.overlay + 5);
    this.scene.tweens.add({ targets: flash, alpha: 0, duration: 260, onComplete: () => flash.destroy() });
  }

  /** The small pill at the top of a card naming its kind (active skill, passive skill, item, max form). Returns its height. */
  private typeLabel(x: number, top: number, info: ChoiceInfo, size: number, originX: number): number {
    const text = this.overlayText(0, 0, info.label, size, info.labelColor, '600').setDepth(DEPTH.overlay + 3);
    const padX = Math.round(size * 0.7);
    const pillW = Math.round(text.width + padX * 2);
    const pillH = Math.round(text.height + size * 0.3);
    const left = Math.round(x - pillW * originX);
    const g = this.track(this.scene.add.graphics()).setDepth(DEPTH.overlay + 2);
    const radius = Math.round(pillH / 2);
    g.fillStyle(0x0c0a12, 0.7).fillRoundedRect(left, Math.round(top), pillW, pillH, radius);
    g.fillStyle(info.edge, 0.22).fillRoundedRect(left, Math.round(top), pillW, pillH, radius);
    g.lineStyle(Math.max(1, Math.round(this.px / 2)), info.edge, 0.85).strokeRoundedRect(left, Math.round(top), pillW, pillH, radius);
    text.setOrigin(0.5).setPosition(left + pillW / 2, Math.round(top + pillH / 2));
    return pillH;
  }

  /** The tag ("New!", "Lv 3", "Max form!") and a row of pips, one per level. Returns the row's height. */
  private levelRow(anchorX: number, top: number, info: ChoiceInfo, size: number, originX: number): number {
    if (!info.tag) return 0;
    const tag = this.overlayText(0, top, info.tag, size, info.tagColor, '600').setOrigin(0, 0);
    if (info.maxLevel <= 0) {
      tag.setX(anchorX - tag.width * originX);
      return tag.height;
    }
    const pip = Math.max(5, Math.round(size * 0.42));
    const step = pip + Math.max(3, Math.round(pip * 0.55));
    const pipsW = step * (info.maxLevel - 1) + pip;
    const space = Math.round(size * 0.6);
    const total = tag.width + space + pipsW;
    const left = Math.round(anchorX - total * originX);
    tag.setX(left);
    const g = this.track(this.scene.add.graphics()).setDepth(DEPTH.overlay + 2);
    const pipTop = Math.round(top + tag.height / 2 - pip / 2);
    for (let k = 0; k < info.maxLevel; k++) {
      const px0 = left + tag.width + space + k * step;
      const owned = k < info.level - 1;
      const fresh = k === info.level - 1;
      g.fillStyle(0x0c0a12, 0.9).fillRect(px0 - 1, pipTop - 1, pip + 2, pip + 2);
      g.fillStyle(fresh ? 0xffffff : owned ? info.edge : 0x3a3152, 1).fillRect(px0, pipTop, pip, pip);
      if (fresh) g.lineStyle(1, info.edge, 1).strokeRect(px0 - 1.5, pipTop - 1.5, pip + 3, pip + 3);
    }
    return tag.height;
  }

  /**
   * Draws a choice's icon centred on (x, y) in a `box`-px tile: a dark square with a border in the card kind's colour.
   * Skill pictures fill the tile; pixel icons (passives, the potion) sit inside at a whole-number scale, so both look
   * the same size (owner 2026-12-06: Haste looked smaller than the skill icons).
   */
  private choiceIcon(choice: Choice, edge: number, x: number, y: number, box: number): void {
    const inset = this.iconInset();
    const left = Math.round(x - box / 2);
    const top = Math.round(y - box / 2);
    const g = this.track(this.scene.add.graphics()).setDepth(DEPTH.overlay + 2);
    g.fillStyle(0x0c0a12, 0.85).fillRect(left, top, box, box);
    if (choice.kind === 'skill') {
      const key = choice.level >= MAX_SKILL_LEVEL ? maxIconKey(this.scene, choice.id) : skillIconKey(choice.id);
      this.track(this.scene.add.image(left + box / 2, top + box / 2, key)).setDisplaySize(box - inset * 2, box - inset * 2).setDepth(DEPTH.overlay + 3);
    } else {
      const key = choice.kind === 'passive' ? passiveIconKey(choice.id) : itemIconKey('potion');
      const scale = Math.max(1, Math.floor((box - inset * 2 - 4) / PIXEL_ICON_SIZE));
      this.track(this.scene.add.image(left + Math.floor(box / 2), top + Math.floor(box / 2), key)).setScale(scale).setDepth(DEPTH.overlay + 3);
    }
    const line = Math.max(2, Math.round(this.px * 0.75));
    const border = this.track(this.scene.add.graphics()).setDepth(DEPTH.overlay + 4);
    border.lineStyle(line, edge, 1).strokeRect(left + line / 2, top + line / 2, box - line, box - line);
    border.fillStyle(0xffffff, 0.35).fillRect(left + line, top + line, box - line * 2, Math.max(1, Math.round(line / 2)));
  }

  /** The gap between an icon tile's edge and its picture. */
  private iconInset(): number {
    return Math.max(2, Math.round(this.px * 0.75));
  }

  /** The tile size near `target` that fits a pixel icon at a whole-number scale, used for every card so all icons match. */
  private iconBox(target: number): number {
    const frame = this.iconInset() * 2 + 4;
    const scale = Math.max(1, Math.round((target - frame) / PIXEL_ICON_SIZE));
    return PIXEL_ICON_SIZE * scale + frame;
  }

  private buildPause(world: World): void {
    this.dim(0.7);
    const px = this.px;
    const cx = this.width / 2;
    const body = this.fontSize(0.027, 12, 17);
    const panelW = Math.min(620, this.width - 20);
    const pad = 8 * px + 6;
    const innerW = panelW - pad * 2;
    const p = world.player;
    const skills: BuildEntry[] = [p.basic, ...p.skills].map((s) => ({
      icon: s.level >= MAX_SKILL_LEVEL ? maxIconKey(this.scene, s.id) : skillIconKey(s.id),
      name: t(skillNameKey(s.id)),
      level: s.level,
      max: s.level >= MAX_SKILL_LEVEL,
    }));
    const passives: BuildEntry[] = p.passives.map((s) => ({
      icon: passiveIconKey(s.id),
      name: t(passiveNameKey(s.id)),
      level: s.level,
      max: s.level >= PASSIVES[s.id].maxLevel,
    }));
    const columns = innerW >= 380 && passives.length > 0 ? [skills, passives] : [[...skills, ...passives]];
    const rows = Math.max(1, ...columns.map((c) => c.length));

    const labels = [t('hud.resume'), t(this.actions.soundOn() ? 'hud.soundOn' : 'hud.soundOff'), t(this.leaveArmed ? 'hud.homeSure' : 'hud.home')];
    const btn = this.buttonSize(labels);
    const gap = 10;
    // Buttons go in one row when they fit, so they never drop off a short landscape screen.
    const inRow = btn.w * 3 + gap * 2 <= innerW;
    const buttonsH = inRow ? btn.h : btn.h * 3 + gap * 2;
    const ribbonH = KIT_HEIGHT.ui_ribbon * this.ribbonPx();
    const headH = ribbonH / 2 + body * 1.8;
    const controlsSize = body * 0.9;
    const controls = wrapText(t('hud.controls'), controlsSize, 'normal', innerW);
    const controlsH = controls.split('\n').length * controlsSize * 1.55 + 10;
    const maxH = this.height - 16 - ribbonH / 2;
    const fixed = pad + headH + 12 + buttonsH + pad;
    let rowH = Math.round(Math.max(body * 2.1, 30));
    const showControls = fixed + rows * rowH + controlsH <= maxH;
    if (fixed + rows * rowH > maxH) rowH = Math.max(Math.round(body * 1.5), Math.floor((maxH - fixed) / rows));
    const panelH = fixed + rows * rowH + (showControls ? controlsH : 0);
    const top = Math.round(Math.max(ribbonH / 2 + 8, (this.height - panelH) / 2));
    this.panel(cx, top, panelW, panelH, t('hud.paused'));

    let y = top + ribbonH / 2 + 6;
    this.overlayText(cx, y, t('hud.build'), body, COLOR.accent, '600').setOrigin(0.5, 0);
    y = top + headH;
    const colW = innerW / columns.length;
    columns.forEach((entries, c) => {
      const left = cx - innerW / 2 + c * colW;
      entries.forEach((entry, r) => this.buildRow(entry, left, y + r * rowH, colW - 8, rowH, body));
    });
    y += rows * rowH + 6;
    if (showControls) {
      this.overlayText(cx, y, controls, controlsSize, COLOR.muted).setOrigin(0.5, 0).setLineSpacing(2);
      y += controlsH;
    }
    y += 6;
    const actions = [
      { label: labels[0], primary: true, run: () => this.actions.resume() },
      {
        label: labels[1],
        primary: false,
        run: () => {
          this.actions.toggleSound();
          this.showPause(world, this.leaveArmed);
        },
      },
      { label: labels[2], primary: false, run: () => (this.leaveArmed ? this.actions.home() : this.showPause(world, true)) },
    ];
    actions.forEach((a, i) => {
      const bx = inRow ? cx + (i - 1) * (btn.w + gap) : cx;
      const by = inRow ? y + btn.h / 2 : y + btn.h / 2 + i * (btn.h + gap);
      this.button(bx, by, a.label, a.run, a.primary, btn.w);
    });
  }

  /** One line of the pause screen's build list: icon, name, and its level (gold MAX when maxed). */
  private buildRow(entry: BuildEntry, left: number, top: number, width: number, rowH: number, size: number): void {
    const icon = rowH - 6;
    const cy = top + rowH / 2;
    this.track(this.scene.add.image(left + icon / 2, cy, entry.icon)).setDisplaySize(icon, icon).setDepth(DEPTH.overlay + 2);
    const level = this.overlayText(left + width, cy, entry.max ? t('hud.max') : t('menu.lv', { n: entry.level }), size, entry.max ? COLOR.accent : COLOR.muted, '600').setOrigin(1, 0.5);
    const nameLeft = left + icon + 8;
    const name = this.overlayText(nameLeft, cy, entry.name, size, COLOR.text, 'normal', 'left').setOrigin(0, 0.5);
    const room = level.x - level.width - 6 - nameLeft;
    if (name.width > room) name.setScale(Math.max(0.6, room / name.width), 1);
  }

  private buildResults(summary: RunSummary, save: SaveData, newBest: boolean, gain: CharGain | null, loot: AppliedRewards | null, extra: ResultExtra | null, compact = false): void {
    if (!compact) this.dim(0.75);
    const cx = this.width / 2;
    // Compact: the stats on one line, smaller rewards, no best line. Used on short screens, and when the full
    // layout would run off the bottom (a level-up with new skills on a laptop-sized window).
    const short = compact || this.height < 520;
    const body = this.fontSize(0.03, 13, 20);
    // Retry, (next stage), and the way out: the village menu, or back to the zone map for a zone stage.
    const next = extra?.canNext && this.actions.next ? this.actions.next.bind(this.actions) : null;
    const buttons: { label: string; run: () => void; primary: boolean }[] = [
      { label: t('result.retry'), run: () => this.actions.retry(), primary: !next },
      ...(next ? [{ label: t('result.nextStage'), run: next, primary: true }] : []),
      { label: t(extra ? 'result.toMap' : 'result.home'), run: () => this.actions.home(), primary: false },
    ];
    const btn = this.buttonSize(buttons.map((b) => b.label));
    const gap = 12;
    const n = buttons.length;
    const ownWidths = this.buttonWidths(buttons.map((b) => b.label));
    const pad = 8 * this.px + 6;
    // Wide enough for the buttons in one row when the screen allows (three buttons after a zone stage).
    const panelW = Math.min(this.width - 20, Math.max(560, ownWidths.reduce((sum, w) => sum + w, 0) + gap * (n - 1) + pad * 2));
    const innerW = panelW - pad * 2;
    let widths = buttons.map(() => btn.w);
    let inRow = btn.w * n + gap * (n - 1) <= innerW;
    if (!inRow && n > 2) {
      // Three buttons (a zone stage with "next"): each as wide as its own label, so they can still share a row.
      const own = ownWidths;
      if (own.reduce((sum, w) => sum + w, 0) + gap * (n - 1) <= innerW) {
        widths = own;
        inRow = true;
      }
    }
    const ribbonH = KIT_HEIGHT.ui_ribbon * this.ribbonPx();
    const start = this.overlay.length;
    // Content is laid out from y = 0, then moved under the ribbon once its height is known.
    let y = stageTitle(this.rewardHost(), cx, 0, summary.mapId, extra?.nameKey);
    const stats = [
      t('result.time', { v: formatTime(Math.floor(summary.time)) }),
      this.bestCombo >= 10 ? `${t('result.kills', { n: summary.kills })} · ${t('result.combo', { n: this.bestCombo })}` : t('result.kills', { n: summary.kills }),
      t('result.level', { n: summary.level, class: t(classNameKey(summary.classId)) }),
    ];
    const statText = short ? wrapText(stats.join('  ·  '), body, 'normal', innerW) : stats.join('\n');
    // Zone stages: the stars first on a win, the reason first on a defeat.
    if (extra?.stars) {
      const starRow = this.overlayText(cx, y, '★'.repeat(extra.stars) + '☆'.repeat(3 - extra.stars), body * 1.6, COLOR.accent, '600').setOrigin(0.5, 0);
      y += starRow.height + body * 0.3;
    } else if (extra?.failText && !summary.won) {
      const why = this.overlayText(cx, y, wrapText(extra.failText, body, '600', innerW), body, COLOR.danger, '600').setOrigin(0.5, 0);
      y += why.height + body * 0.4;
    }
    const statObj = this.overlayText(cx, y, statText, body, COLOR.text).setOrigin(0.5, 0).setLineSpacing(4);
    y += statObj.height + body * 0.5;
    if (newBest) {
      const best = this.overlayText(cx, y, t('result.newBest'), body, COLOR.accent, '600').setOrigin(0.5, 0);
      this.scene.tweens.add({ targets: best, scale: 1.08, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      y += best.height + body * 0.3;
    }
    if (gain) y = this.resultGain(gain, cx, y, innerW, body);
    if (loot) {
      // The reward slots shrink to the room left under the stats and above the buttons.
      const maxH = this.height - 16 - (ribbonH / 2 + 10) - pad - y - 8 - (inRow ? btn.h : btn.h * n + gap * (n - 1)) - (short ? 0 : body * 2);
      y = buildRewardBlock(this.rewardHost(), cx, y, innerW, loot, { won: summary.won, mapId: summary.dropId, compact: short, maxH }) + 4;
    }
    if (!short) {
      const best = t('result.best', { kills: save.bestKills, wins: save.wins });
      const bestObj = this.overlayText(cx, y, wrapText(best, body * 0.85, 'normal', innerW), body * 0.85, COLOR.muted).setOrigin(0.5, 0);
      y += bestObj.height + body * 0.4;
    }
    y += 8;
    const rowW = widths.reduce((sum, w) => sum + w, 0) + gap * (n - 1);
    let left = cx - rowW / 2;
    buttons.forEach((b, i) => {
      const bx = inRow ? left + widths[i] / 2 : cx;
      const by = inRow ? y + btn.h / 2 : y + btn.h / 2 + i * (btn.h + gap);
      left += widths[i] + gap;
      this.button(bx, by, b.label, b.run, b.primary, widths[i]);
    });
    y += inRow ? btn.h : btn.h * n + gap * (n - 1);

    const panelH = ribbonH / 2 + 10 + y + pad;
    // The panel's top can't go above the ribbon's room, so it fits only if that top plus its height stays on screen.
    if (!short && ribbonH / 2 + 8 + panelH > this.height - 8) {
      for (const object of this.overlay.splice(start)) object.destroy();
      this.buildResults(summary, save, newBest, gain, loot, extra, true);
      return;
    }
    const top = Math.round(Math.max(ribbonH / 2 + 8, (this.height - panelH) / 2));
    const shift = top + ribbonH / 2 + 10;
    for (const object of this.overlay.slice(start)) (object as unknown as { y: number }).y += shift;
    this.panel(cx, top, panelW, panelH, t(summary.won ? 'result.won' : 'result.lost'));
    if (summary.won) this.burst(cx, top);
  }

  /** What the reward block (src/render/rewardPanel.ts) needs from the HUD. */
  private rewardHost(): RewardHost {
    return { scene: this.scene, px: this.px, unit: this.unit, depth: DEPTH.overlay + 2, body: this.fontSize(0.03, 13, 20), track: (object) => this.track(object) };
  }

  /**
   * The character's share of the run on the result screen: EXP earned, the character level bar filling up
   * (with "level up" if it rose) and any class skills that just unlocked. Returns the y under it.
   */
  private resultGain(gain: CharGain, cx: number, y: number, innerW: number, body: number): number {
    const exp = this.overlayText(cx, y, t('result.charExp', { n: gain.exp }), body, '#8fe3a0', '600').setOrigin(0.5, 0);
    y += exp.height + 4;
    const px = this.px;
    const barW = Math.min(innerW, 320);
    const inX = BAR_INSET.x * px;
    const barH = BAR_INSET.h * px;
    const frameH = KIT_HEIGHT.ui_bar_frame * px;
    const levelLabel = this.overlayText(cx - barW / 2, y, t('result.charLevel', { n: gain.levelAfter }), body * 0.85, COLOR.text, '600', 'left').setOrigin(0, 0);
    y += levelLabel.height + 2;
    const fillTop = y + BAR_INSET.y * px;
    this.track(this.scene.add.rectangle(cx - barW / 2 + inX, fillTop, barW - inX * 2, barH, COLOR.barBack, 1)).setOrigin(0, 0).setDepth(DEPTH.overlay + 2);
    const share = gain.need > 0 ? Math.min(1, gain.into / gain.need) : 1;
    const fill = this.track(this.scene.add.rectangle(cx - barW / 2 + inX, fillTop, Math.max(1, (barW - inX * 2) * share), barH, COLOR.xp, 1))
      .setOrigin(0, 0)
      .setDepth(DEPTH.overlay + 2);
    // The bar fills from where this run started when the level stayed the same.
    fill.scaleX = gain.levelAfter > gain.levelBefore ? 0 : Math.max(0, 1 - gain.exp / Math.max(1, gain.into));
    this.scene.tweens.add({ targets: fill, scaleX: 1, duration: 800, delay: 150, ease: 'Cubic.easeOut' });
    this.track(kitFrame(this.scene, 'ui_bar_frame', cx, y + frameH / 2, barW, 0, px)).setDepth(DEPTH.overlay + 3);
    if (gain.need > 0) {
      this.overlayText(cx + barW / 2, y - 2, `${gain.into} / ${gain.need}`, body * 0.75, COLOR.muted).setOrigin(1, 1);
    }
    y += frameH + 6;
    if (gain.levelAfter > gain.levelBefore) {
      const up = this.overlayText(cx, y, t('menu.lobby.levelUp', { from: gain.levelBefore, to: gain.levelAfter }), body, COLOR.accent, '600').setOrigin(0.5, 0);
      up.setScale(0.6).setAlpha(0);
      this.scene.tweens.add({ targets: up, scale: 1, alpha: 1, delay: 800, duration: 320, ease: 'Back.easeOut' });
      y += up.height + 4;
    }
    if (gain.unlocked.length > 0) {
      const label = this.overlayText(cx, y, t('result.newSkills'), body * 0.85, COLOR.text, '600').setOrigin(0.5, 0);
      y += label.height + 4;
      const icon = Math.round(Math.max(36, Math.min(56, body * 2.8)));
      const step = icon + 10;
      gain.unlocked.forEach((id, i) => {
        const ix = cx + (i - (gain.unlocked.length - 1) / 2) * step;
        const image = this.track(this.scene.add.image(ix, y + icon / 2, skillIconKey(id))).setDisplaySize(icon, icon).setDepth(DEPTH.overlay + 2);
        image.setAlpha(0);
        this.scene.tweens.add({ targets: image, alpha: 1, delay: 900 + i * 120, duration: 260 });
      });
      y += icon + 4;
      const names = gain.unlocked.map((id) => t(skillNameKey(id))).join(' · ');
      const nameObj = this.overlayText(cx, y, wrapText(names, body * 0.8, 'normal', innerW), body * 0.8, COLOR.muted).setOrigin(0.5, 0);
      y += nameObj.height + 4;
    }
    return y + 4;
  }

  // ---------------------------------------------------------------- building blocks

  /** A dark kit panel whose top edge is at \`top\`, with a ribbon title across it. */
  private panel(cx: number, top: number, w: number, h: number, title: string): void {
    this.track(kitFrame(this.scene, 'ui_panel_dark', cx, top + h / 2, w, h, this.px)).setDepth(DEPTH.overlay + 1);
    this.ribbon(cx, top, title);
  }

  /** Ribbons are drawn one art pixel bigger than the rest of the kit, so a title fits on the red band. */
  private ribbonPx(): number {
    return this.px + 1;
  }

  /** A red ribbon centred on (cx, cy) with a title on it, as wide as the title needs. Returns its bottom edge. */
  private ribbon(cx: number, cy: number, title: string): { bottom: number } {
    const rpx = this.ribbonPx();
    const size = rpx * 6;
    const text = this.overlayText(cx, cy - rpx * 0.5, title, size, '#fff4dc', '600').setOrigin(0.5).setDepth(DEPTH.overlay + 4);
    text.setStroke('#4a1620', Math.max(3, Math.round(size / 6)));
    const w = Math.min(this.width - 8, text.width + 26 * rpx);
    this.track(kitFrame(this.scene, 'ui_ribbon', cx, cy, w, 0, rpx)).setDepth(DEPTH.overlay + 3);
    return { bottom: cy + (KIT_HEIGHT.ui_ribbon * rpx) / 2 };
  }

  /** Soft gold rays turning slowly behind a title: the moment feels big without hiding anything. */
  private burst(cx: number, cy: number): void {
    const g = this.track(this.scene.add.graphics()).setDepth(DEPTH.overlay + 1).setPosition(cx, cy);
    const r = Math.min(this.unit * 0.42, 340);
    const rays = 12;
    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * Math.PI * 2;
      const b = a + Math.PI / rays;
      g.fillStyle(0xffd166, 0.07).fillTriangle(0, 0, Math.cos(a) * r, Math.sin(a) * r, Math.cos(b) * r, Math.sin(b) * r);
    }
    g.setScale(0.4).setAlpha(0);
    this.scene.tweens.add({ targets: g, scale: 1, alpha: 1, duration: 380, ease: 'Back.easeOut' });
    this.scene.tweens.add({ targets: g, angle: 360, duration: 24000, repeat: -1 });
  }

  private makePauseButton(): void {
    for (const object of this.pauseButton) object.destroy();
    const size = Math.max(34, Math.round(this.unit * 0.06));
    const x = this.width - size / 2 - 10;
    const y = this.barHeight() + 6 + size / 2;
    const bg = this.add(kitFrame(this.scene, 'ui_icon_frame', x, y, size, size, this.px)).setDepth(DEPTH.hud);
    const icon = this.add(this.scene.add.graphics()).setDepth(DEPTH.hud + 1);
    const barW = Math.round(size * 0.13);
    const barH = Math.round(size * 0.4);
    icon.fillStyle(0xf4ecd8, 1);
    icon.fillRect(Math.round(x - barW * 1.5), Math.round(y - barH / 2), barW, barH);
    icon.fillRect(Math.round(x + barW * 0.5), Math.round(y - barH / 2), barW, barH);
    bg.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.scene.time.delayedCall(0, () => this.actions.pause()));
    this.pauseButton = [bg, icon];
    this.killsText.setX(x - size / 2 - 10);
    // Under the pause button; on a narrow screen the progress bar runs the full width and its boss badge sits right
    // there, so the combo goes below the badge instead.
    let comboY = y + size / 2 + 6;
    if (this.width < NARROW && !this.stage.noBoss) {
      const badgeBottom = this.bar.y + this.bar.h / 2 + this.badgeSize(this.bar.scale, true) / 2;
      comboY = Math.max(comboY, badgeBottom + 6);
    }
    this.comboText.setPosition(x + size / 2, comboY);
  }

  /**
   * The kill chain (RunScene keeps it): shown from 10 kills, it pops on every new kill and fades as the chain's
   * time runs out. `left` is 0–1 of that time; `dt` the frame's seconds.
   */
  setCombo(n: number, left: number, dt: number): void {
    const show = n >= COMBO_SHOW;
    if (!show) {
      if (this.comboText.visible) this.comboText.setVisible(false);
      this.comboShown = 0;
      return;
    }
    if (n !== this.comboShown) {
      if (n > this.comboShown) this.comboPop = 0.16;
      this.comboShown = n;
      this.comboText.setText(t('hud.combo', { n })).setColor(n >= 300 ? '#ff6a4a' : n >= 150 ? '#ffa44a' : n >= 50 ? '#ffe08a' : '#ffffff');
    }
    this.comboPop = Math.max(0, this.comboPop - dt);
    const pop = 1 + (this.comboPop / 0.16) * 0.28;
    this.comboText.setVisible(true).setScale(pop).setAlpha(0.35 + 0.65 * Math.min(1, left * 2.5));
  }

  private dim(alpha: number): Phaser.GameObjects.Rectangle {
    // Interactive so taps on the dimmed area don't reach the game below.
    return this.track(this.scene.add.rectangle(this.width / 2, this.height / 2, this.width, this.height, 0x0c0a12, alpha))
      .setDepth(DEPTH.overlay)
      .setInteractive();
  }

  private buttonFont(): number {
    return this.fontSize(0.038, 15, 24);
  }

  /** One width and height that fits every label, so a row of buttons lines up. */
  /** The width each label's own button needs (buttonSize gives every button the widest one's width). */
  private buttonWidths(labels: string[]): number[] {
    const size = this.buttonFont();
    const probe = this.scene.add.text(0, 0, '', textStyle(size, COLOR.text, '600')).setVisible(false);
    const widths = labels.map((label) => {
      probe.setText(label);
      return Math.round(Math.max(probe.width + size * 2, size * 4));
    });
    probe.destroy();
    return widths;
  }

  private buttonSize(labels: string[]): { w: number; h: number } {
    const size = this.buttonFont();
    const probe = this.scene.add.text(0, 0, '', textStyle(size, COLOR.text, '600')).setVisible(false);
    let widest = 0;
    let tallest = 0;
    for (const label of labels) {
      probe.setText(label);
      widest = Math.max(widest, probe.width);
      tallest = Math.max(tallest, probe.height);
    }
    probe.destroy();
    return { w: Math.round(Math.max(widest + size * 2, size * 6)), h: Math.round(tallest + size * 0.7) };
  }

  /**
   * A kit button: red for the main action, cream for the rest. It sinks into its pressed look for a moment
   * before acting, and only acts once.
   */
  private button(x: number, y: number, label: string, onPress: () => void, primary: boolean, width?: number): void {
    const size = this.buttonFont();
    const px = this.px;
    const text = this.overlayText(x, y, label, size, primary ? '#fff4dc' : '#3b2a1a', '600').setOrigin(0.5).setDepth(DEPTH.overlay + 3);
    if (primary) text.setStroke('#5a1a1a', 3);
    const w = width ?? Math.max(text.width + size * 2, size * 6);
    const h = text.height + size * 0.7;
    const up = this.track(kitFrame(this.scene, primary ? 'ui_button_primary' : 'ui_button_secondary', x, y, w, h, px)).setDepth(DEPTH.overlay + 2);
    const down = this.track(kitFrame(this.scene, primary ? 'ui_button_primary_pressed' : 'ui_button_secondary_pressed', x, y, w, h, px))
      .setDepth(DEPTH.overlay + 2)
      .setVisible(false);
    let used = false;
    up.setInteractive({ useHandCursor: true })
      .on('pointerover', () => !used && up.setScale(px * 1.04))
      .on('pointerout', () => !used && up.setScale(px))
      .on('pointerdown', () => {
        if (used) return;
        used = true;
        up.setVisible(false);
        down.setVisible(true);
        text.setY(y + px);
        sfx.play('tick');
        this.scene.time.delayedCall(90, onPress);
      });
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

  /** The EXP bar along the top: the kit's bar frame at full width. */
  private barHeight(): number {
    return KIT_HEIGHT.ui_bar_frame * this.px;
  }

  private fontSize(share: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, this.unit * share));
  }
}

/** One owned skill or passive in the pause screen's list. */
interface BuildEntry {
  icon: string;
  name: string;
  level: number;
  max: boolean;
}

interface ChoiceInfo {
  /** The kit card frame for this kind of choice. */
  card: KitKey;
  /** A max-form skill: the card frame is recoloured to the awakened pink. */
  awake: boolean;
  /** What kind of card it is, on the pill at the top (active skill, passive skill, item). */
  label: string;
  labelColor: string;
  title: string;
  tag: string;
  tagColor: string;
  /** The level this card gives and the top level, for the pips (0 = no pips). */
  level: number;
  maxLevel: number;
  desc: string;
  descColor: string;
  edge: number;
}

function describeChoice(choice: Choice): ChoiceInfo {
  switch (choice.kind) {
    case 'skill': {
      const awake = choice.level >= MAX_SKILL_LEVEL;
      return {
        card: awake ? 'ui_card_maxform' : 'ui_card_skill',
        awake,
        label: t(awake ? 'choice.type.maxForm' : 'choice.type.active'),
        labelColor: awake ? MAX_EDGE_CSS : '#ffe3a0',
        title: t(skillNameKey(choice.id)),
        tag: choice.level === 1 ? t('choice.new') : awake ? t('choice.maxTag', { n: choice.level }) : t('choice.level', { n: choice.level }),
        tagColor: choice.level === 1 ? COLOR.accent : awake ? MAX_EDGE_CSS : '#8fe3a0',
        level: choice.level,
        maxLevel: MAX_SKILL_LEVEL,
        desc: skillCardText(choice.id, choice.level),
        descColor: awake ? '#f6d9ee' : COLOR.muted,
        edge: awake ? MAX_EDGE : ACTIVE_EDGE,
      };
    }
    case 'passive':
      return {
        card: 'ui_card_passive',
        awake: false,
        label: t('choice.type.passive'),
        labelColor: '#cfeaff',
        title: t(passiveNameKey(choice.id)),
        tag: choice.level === 1 ? t('choice.new') : t('choice.level', { n: choice.level }),
        tagColor: choice.level === 1 ? COLOR.accent : '#8fe3a0',
        level: choice.level,
        maxLevel: PASSIVES[choice.id].maxLevel,
        desc: t(passiveDescKey(choice.id), { v: passiveValue(choice.id) }),
        descColor: COLOR.muted,
        edge: PASSIVE_EDGE,
      };
    case 'potion':
      return {
        card: 'ui_card_heal',
        awake: false,
        label: t('choice.type.item'),
        labelColor: '#c9f5d2',
        title: t('choice.potion.name'),
        tag: '',
        tagColor: COLOR.muted,
        level: 0,
        maxLevel: 0,
        desc: t('choice.potion.desc', { n: Math.round(POTION.heal * 100) }),
        descColor: COLOR.muted,
        edge: HEAL_EDGE,
      };
  }
}

/**
 * A skill card's description: what the skill does when it is new; what the next level adds (power as a share of ATK,
 * one more shot or strike) for Lv 2–4, with a heads-up on the card before max form; the max form's new power at Lv 5.
 */
function skillCardText(id: SkillId, level: number): string {
  if (level === 1) return t(skillDescKey(id));
  if (level >= MAX_SKILL_LEVEL) return t(skillMaxKey(id));
  const def = SKILLS[id];
  const from = skillStats(def, level - 1);
  const to = skillStats(def, level);
  const parts: string[] = [];
  if (def.power > 0) parts.push(t('choice.statPower', { a: Math.round(from.power * 100), b: Math.round(to.power * 100) }));
  if (to.count > from.count) parts.push(t('choice.statCount', { a: from.count, b: to.count }));
  if (parts.length === 0) parts.push(t('choice.skillUp'));
  if (level === MAX_SKILL_LEVEL - 1) parts.push(t('choice.maxNext'));
  return parts.join('\n');
}

/** Edge colours of the card kinds (also the icon tile borders and the passive / potion reel faces). */
const ACTIVE_EDGE = 0xffd166;
const PASSIVE_EDGE = 0x7cc7ff;
const HEAL_EDGE = 0x5ad16a;

/** When card `index` lands, in seconds after the cards appear. */
function landTime(index: number): number {
  return SPIN_LAND[Math.min(index, SPIN_LAND.length - 1)] + Math.max(0, index - (SPIN_LAND.length - 1)) * SPIN_LAND_STEP;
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
