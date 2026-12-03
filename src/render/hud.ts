import type Phaser from 'phaser';
import { classDescKey, classNameKey, type ClassId } from '../data/classes';
import { monsterNameKey } from '../data/monsters';
import { PASSIVES, passiveDescKey, passiveNameKey, type PassiveId } from '../data/passives';
import { skillDescKey, skillNameKey } from '../data/skills';
import { t } from '../i18n';
import type { SaveData } from '../save';
import type { Choice } from '../sim/types';
import type { RunSummary, World } from '../sim/world';
import { CLASS_LOOK } from './looks';
import { COLOR, textStyle, wrapText } from './ui';

export interface HudActions {
  pick(index: number): void;
  pause(): void;
  resume(): void;
  retry(): void;
  home(): void;
  toggleSound(): void;
  soundOn(): boolean;
}

const DEPTH = { hud: 1000, banner: 1500, overlay: 2000 };

/**
 * Everything drawn on top of the field in screen space: bars, timer, banners, the level-up cards and
 * the pause and result panels. The scene gives it a function that hides objects from the world camera.
 */
export class RunHud {
  private width = 0;
  private height = 0;
  private unit = 0;
  private bars!: Phaser.GameObjects.Graphics;
  private joystick!: Phaser.GameObjects.Graphics;
  private levelText!: Phaser.GameObjects.Text;
  private timerText!: Phaser.GameObjects.Text;
  private killsText!: Phaser.GameObjects.Text;
  private bossText!: Phaser.GameObjects.Text;
  private pauseButton: Phaser.GameObjects.GameObject[] = [];
  private overlay: Phaser.GameObjects.GameObject[] = [];
  private rebuildOverlay: (() => void) | null = null;
  private shown = { level: '', time: -1, kills: -1 };

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly hideFromWorld: (object: Phaser.GameObjects.GameObject) => void,
    private readonly actions: HudActions,
  ) {
    this.bars = this.add(scene.add.graphics()).setDepth(DEPTH.hud);
    this.joystick = this.add(scene.add.graphics()).setDepth(DEPTH.hud);
    this.levelText = this.add(scene.add.text(0, 0, '', textStyle(16, COLOR.text, '600'))).setOrigin(0, 0).setDepth(DEPTH.hud);
    this.timerText = this.add(scene.add.text(0, 0, '', textStyle(24, COLOR.text, '600'))).setOrigin(0.5, 0).setDepth(DEPTH.hud);
    this.killsText = this.add(scene.add.text(0, 0, '', textStyle(16, COLOR.text))).setOrigin(1, 0).setDepth(DEPTH.hud);
    this.bossText = this.add(scene.add.text(0, 0, t(monsterNameKey('kingSlime')), textStyle(15, COLOR.text, '600')))
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.hud)
      .setVisible(false);
  }

  layout(width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.unit = Math.min(width, height);
    const small = this.fontSize(0.03, 13, 20);
    const top = this.barHeight() + 6;
    this.levelText.setStyle(textStyle(small, COLOR.text, '600')).setPosition(10, top);
    this.timerText.setStyle(textStyle(this.fontSize(0.05, 20, 34), COLOR.text, '600')).setPosition(width / 2, top - 2);
    this.killsText.setStyle(textStyle(small, COLOR.text)).setPosition(width - 58, top);
    this.bossText.setStyle(textStyle(small, COLOR.text, '600'));
    this.shown = { level: '', time: -1, kills: -1 };
    this.makePauseButton();
    if (this.rebuildOverlay) this.rebuildOverlay();
  }

  /** Called every frame. Texts only re-render when their value changes. */
  update(world: World): void {
    const p = world.player;
    const level = `${t('hud.level', { n: p.level })} · ${t(classNameKey(p.classId))}`;
    if (level !== this.shown.level) this.levelText.setText((this.shown.level = level));
    const seconds = Math.floor(world.time);
    if (seconds !== this.shown.time) this.timerText.setText(formatTime((this.shown.time = seconds)));
    if (world.kills !== this.shown.kills) this.killsText.setText(t('hud.kills', { n: (this.shown.kills = world.kills) }));

    const g = this.bars;
    g.clear();
    const barH = this.barHeight();
    g.fillStyle(COLOR.barBack, 0.85).fillRect(0, 0, this.width, barH);
    g.fillStyle(COLOR.xp, 1).fillRect(0, 0, this.width * Math.min(1, p.xp / p.xpNext), barH);

    const boss = world.boss?.enemy;
    const showBoss = !!boss && boss.alive;
    this.bossText.setVisible(showBoss);
    if (boss && showBoss) {
      const w = Math.min(this.width * 0.6, 520);
      const h = Math.max(8, Math.round(this.unit * 0.016));
      const x = (this.width - w) / 2;
      const y = this.timerText.y + this.timerText.height + this.bossText.height + 6;
      this.bossText.setPosition(this.width / 2, y - 2);
      g.fillStyle(COLOR.barBack, 0.9).fillRect(x - 2, y - 2, w + 4, h + 4);
      g.fillStyle(COLOR.boss, 1).fillRect(x, y, w * Math.max(0, boss.hp / boss.maxHp), h);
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

  showBanner(text: string, color: string = COLOR.accent, small = false): void {
    const size = small ? this.fontSize(0.035, 15, 24) : this.fontSize(0.06, 24, 44);
    const banner = this.add(
      this.scene.add.text(this.width / 2, this.height * (small ? 0.84 : 0.3), wrapText(text, size, '600', this.width - 32), textStyle(size, color, '600', {
        stroke: '#14111c',
        strokeThickness: Math.max(3, Math.round(size / 7)),
      })),
    )
      .setOrigin(0.5)
      .setDepth(DEPTH.banner)
      .setScale(0.6)
      .setAlpha(0);
    this.scene.tweens.add({ targets: banner, scale: 1, alpha: 1, duration: 220, ease: 'Back.easeOut' });
    this.scene.tweens.add({
      targets: banner,
      alpha: 0,
      delay: small ? 4200 : 1800,
      duration: 500,
      onComplete: () => banner.destroy(),
    });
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
    const classChange = world.choiceKind === 'classChange';
    this.dim(0.55);
    const titleSize = this.fontSize(0.05, 20, 36);
    const title = this.overlayText(
      this.width / 2,
      this.height * 0.13,
      t(classChange ? 'choice.classChange' : 'choice.levelUp'),
      titleSize,
      COLOR.accent,
      '600',
    );
    title.setOrigin(0.5, 0.5);

    const count = world.choices.length;
    const gap = 14;
    const row = this.width >= 640 && this.width > this.height * 1.05;
    const areaTop = title.y + title.height / 2 + 16;
    const areaBottom = this.height * 0.88;
    let cardW: number;
    let cardH: number;
    if (row) {
      cardW = Math.min(260, (this.width - 40 - gap * (count - 1)) / count);
      cardH = Math.min(classChange ? 300 : 240, areaBottom - areaTop);
    } else {
      cardW = Math.min(460, this.width - 32);
      cardH = Math.min(classChange ? 170 : 130, (areaBottom - areaTop - gap * (count - 1)) / count);
    }
    world.choices.forEach((choice, index) => {
      const x = row ? this.width / 2 + (index - (count - 1) / 2) * (cardW + gap) : this.width / 2;
      const y = row ? areaTop + cardH / 2 : areaTop + cardH / 2 + index * (cardH + gap);
      this.card(choice, index, x, y, cardW, cardH, row);
    });

    this.overlayText(this.width / 2, this.height - 12, t('choice.hint'), this.fontSize(0.026, 12, 16), COLOR.muted).setOrigin(0.5, 1);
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
    const left = x - w / 2 + pad;
    let textLeft = left;
    let cursorY = y - h / 2 + pad;

    this.overlayText(x + w / 2 - 8, y - h / 2 + 6, String(index + 1), descSize, COLOR.muted).setOrigin(1, 0);

    if (info.classId) {
      const look = CLASS_LOOK[info.classId];
      const scale = tall ? 2 : 1;
      const image = this.track(this.scene.add.image(0, 0, look.texture)).setScale(scale).setDepth(DEPTH.overlay + 2);
      if (look.tint !== null) image.setTint(look.tint);
      if (tall) {
        image.setOrigin(0.5, 0).setPosition(x, cursorY - 6);
        cursorY += image.displayHeight - 4;
      } else {
        image.setOrigin(0, 0.5).setPosition(left - 6, y);
        textLeft = left + image.displayWidth - 4;
      }
    }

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
      ...p.skills.map((s) => `${t(skillNameKey(s.id))}  Lv ${s.level}`),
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
  classId?: ClassId;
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
    case 'class':
      return {
        title: t(classNameKey(choice.id)),
        tag: t('choice.firstClass'),
        tagColor: COLOR.accent,
        desc: t(classDescKey(choice.id)),
        edge: 0xff9f6b,
        classId: choice.id,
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
