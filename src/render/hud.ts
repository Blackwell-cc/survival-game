import type Phaser from 'phaser';
import { classNameKey } from '../data/classes';
import { monsterNameKey } from '../data/monsters';
import { PASSIVES, passiveDescKey, passiveNameKey, type PassiveId } from '../data/passives';
import { skillDescKey, skillNameKey } from '../data/skills';
import { monsterArrivals, swarmAt, type StageDef } from '../data/stages';
import { t } from '../i18n';
import type { SaveData } from '../save';
import type { Choice } from '../sim/types';
import type { RunSummary, World } from '../sim/world';
import { skillIconKey } from './assets';
import { ELITE_TINT, MONSTER_ICON } from './looks';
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
  private pauseButton: Phaser.GameObjects.GameObject[] = [];
  private overlay: Phaser.GameObjects.GameObject[] = [];
  private rebuildOverlay: (() => void) | null = null;
  private shown = { level: '', kills: -1, label: '' };
  private skillBar: SkillBar;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly hideFromWorld: (object: Phaser.GameObjects.GameObject) => void,
    private readonly actions: HudActions,
    private readonly stage: StageDef,
  ) {
    this.bars = this.add(scene.add.graphics()).setDepth(DEPTH.hud);
    this.progress = this.add(scene.add.graphics()).setDepth(DEPTH.hud);
    this.joystick = this.add(scene.add.graphics()).setDepth(DEPTH.hud);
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
  private zoomText: Phaser.GameObjects.Text | null = null;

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

  /** A short "Zoom 1.5×" note after the player changes the camera zoom. */
  showZoom(zoom: number): void {
    const size = this.fontSize(0.032, 14, 22);
    if (!this.zoomText) {
      this.zoomText = this.add(this.scene.add.text(0, 0, '', textStyle(size, COLOR.text, '600', { stroke: '#14111c', strokeThickness: 4 })))
        .setOrigin(0.5)
        .setDepth(DEPTH.banner);
    }
    const note = this.zoomText;
    this.scene.tweens.killTweensOf(note);
    note.setStyle(textStyle(size, COLOR.text, '600', { stroke: '#14111c', strokeThickness: 4 }));
    note.setText(t('hud.zoom', { v: String(zoom) })).setPosition(this.width / 2, this.height * 0.62).setAlpha(1);
    this.scene.tweens.add({ targets: note, alpha: 0, delay: 700, duration: 300 });
  }

  showChoices(world: World): void {
    this.setOverlay(() => this.buildChoices(world));
  }

  showPause(world: World): void {
    this.setOverlay(() => this.buildPause(world));
  }

  showResults(summary: RunSummary, save: SaveData, newBest: boolean): void {
    this.setOverlay(() => this.buildResults(summary, save, newBest));
  }

  clearOverlay(): void {
    this.rebuildOverlay = null;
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
  }

  private buildChoices(world: World): void {
    this.dim(0.55);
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
      this.card(choice, index, x, y, cardW, cardH, row);
    });

    this.overlayText(this.width / 2, this.skillBar.top - 8, t('choice.hint'), hintSize, COLOR.muted).setOrigin(0.5, 1);
  }

  private card(choice: Choice, index: number, x: number, y: number, w: number, h: number, tall: boolean): void {
    const info = describeChoice(choice);
    const bg = this.track(this.scene.add.rectangle(x, y, w, h, COLOR.panel, 0.97))
      .setStrokeStyle(3, info.edge)
      .setDepth(DEPTH.overlay + 1);
    bg.setInteractive({ useHandCursor: true })
      .on('pointerover', () => bg.setFillStyle(COLOR.buttonHover, 0.97))
      .on('pointerout', () => bg.setFillStyle(COLOR.panel, 0.97))
      .on('pointerdown', () => this.scene.time.delayedCall(0, () => this.actions.pick(index)));

    const pad = 12;
    const titleSize = this.fontSize(0.038, 16, 24);
    const descSize = this.fontSize(0.028, 13, 17);
    let textLeft = x - w / 2 + pad;
    let cursorY = y - h / 2 + pad;

    // Skill cards show the skill's icon: on top in tall cards, on the left in wide ones.
    if (choice.kind === 'skill') {
      const icon = Math.round(tall ? Math.min(72, h * 0.3) : Math.min(72, h - pad * 2));
      const image = this.track(this.scene.add.image(0, 0, skillIconKey(choice.id))).setDisplaySize(icon, icon).setDepth(DEPTH.overlay + 2);
      if (tall) {
        image.setPosition(x, cursorY + icon / 2);
        cursorY += icon + 6;
      } else {
        image.setPosition(textLeft + icon / 2, y);
        textLeft += icon + pad;
      }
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

  private buildResults(summary: RunSummary, save: SaveData, newBest: boolean): void {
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
    const buttonsY = Math.max(y + body * 3.5, this.height * 0.72);
    this.button(cx, buttonsY, t('result.retry'), () => this.actions.retry(), true);
    this.button(cx, buttonsY + this.fontSize(0.045, 18, 28) * 2.4, t('result.home'), () => this.actions.home(), false);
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

  private dim(alpha: number): void {
    // Interactive so taps on the dimmed area don't reach the game below.
    this.track(this.scene.add.rectangle(this.width / 2, this.height / 2, this.width, this.height, 0x0c0a12, alpha))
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
        edge: 0x7cc7ff,
      };
    case 'heal':
      return { title: t('choice.heal.name'), tag: '', tagColor: COLOR.muted, desc: t('choice.heal.desc'), edge: 0x5ad16a };
  }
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
