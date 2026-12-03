import Phaser from 'phaser';
import { getLang, onLangChange, setLang, t, type Lang } from '../i18n';
import { CLASS_LOOK } from '../render/looks';
import { classNameKey } from '../data/classes';
import { COLOR, textStyle } from '../render/ui';

const VERSION = 'v0.1.0';

/** Pick a starting class before entering the field. */
export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create(): void {
    this.build();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.build, this);
    const stopListening = onLangChange(() => this.build());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      stopListening();
      this.scale.off(Phaser.Scale.Events.RESIZE, this.build, this);
    });
  }

  /** Rebuilds the whole screen; cheap enough for a title screen and keeps resize/language handling trivial. */
  private build(): void {
    this.tweens.killAll();
    this.children.removeAll(true);

    const { width, height } = this.scale;
    const cx = width / 2;
    const unit = Math.min(width, height);
    this.add.text(cx, height * 0.20, t('title.name'), this.style(unit * 0.075, COLOR.text, '600')).setOrigin(0.5);
    this.add.text(cx, height * 0.33, t('title.tagline'), this.style(unit * 0.04, COLOR.muted)).setOrigin(0.5);
    const spread = Math.min(width * 0.23, 140);
    const scale = Math.max(1, Math.min(4, Math.floor(unit / 145)));
    (['warrior', 'mage'] as const).forEach((classId, index) => {
      const x = cx + (index === 0 ? -spread : spread);
      const start = () => this.scene.start('Run', { classId });
      this.add.image(x, height * 0.70, CLASS_LOOK[classId].idle, 0).setOrigin(0.5, 1)
        .setScale(scale).setInteractive({ useHandCursor: true }).on('pointerdown', start);
      this.makeButton(x, height * 0.77, t(classNameKey(classId)), unit, start);
    });
    this.makeLanguageToggle(width, unit);

    this.add
      .text(12, height - 10, `${VERSION} · ${t('title.build')}`, this.style(Math.max(12, unit * 0.022), COLOR.muted))
      .setOrigin(0, 1);
  }

  private style(size: number, color: string, weight = 'normal'): Phaser.Types.GameObjects.Text.TextStyle {
    return textStyle(size, color, weight);
  }

  private makeButton(x: number, y: number, label: string, unit: number, onPress: () => void): void {
    const fontSize = unit * 0.045;
    const text = this.add.text(x, y, label, this.style(fontSize, COLOR.text, '600')).setOrigin(0.5).setDepth(1);
    const bg = this.add
      .rectangle(x, y, text.width + fontSize * 2.8, text.height + fontSize * 1.2, COLOR.button)
      .setStrokeStyle(Math.max(2, Math.round(unit / 200)), COLOR.buttonEdge);
    bg.setInteractive({ useHandCursor: true })
      .on('pointerover', () => bg.setFillStyle(COLOR.buttonHover))
      .on('pointerout', () => bg.setFillStyle(COLOR.button))
      .on('pointerdown', onPress);
  }

  private makeLanguageToggle(width: number, unit: number): void {
    const size = Math.max(14, unit * 0.03);
    const order: Lang[] = ['en', 'th']; // laid out right-to-left, so TH appears first
    let x = width - 16;
    for (const lang of order) {
      const active = getLang() === lang;
      const label = this.add
        .text(x, 16, lang.toUpperCase(), this.style(size, active ? COLOR.accent : COLOR.muted, '600'))
        .setOrigin(1, 0);
      if (!active) {
        // Defer so the screen isn't rebuilt (and this label destroyed) inside its own input event.
        label.setInteractive({ useHandCursor: true }).on('pointerdown', () => {
          this.time.delayedCall(0, () => setLang(lang));
        });
      }
      x -= label.width + size * 0.8;
    }
    this.add.text(x, 16, t('settings.language'), this.style(size, COLOR.muted)).setOrigin(1, 0);
  }
}
