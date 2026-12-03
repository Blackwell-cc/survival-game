import Phaser from 'phaser';
import { getLang, onLangChange, setLang, t, type Lang } from '../i18n';
import type { SpriteKey } from '../render/assets';
import { COLOR, textStyle } from '../render/ui';

const VERSION = 'v0.1.0';

/** Title screen: the Novice between two slimes, the game name, and the Thai/English switch. */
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
    const scale = Math.max(2, Math.floor(unit / 250)); // whole numbers keep the pixels crisp
    const groundY = Math.round(height * 0.4);
    const spread = 72 * scale;
    this.addSprite('slimeGreen', cx - spread, groundY, scale, { flip: false, delay: 0 });
    this.addSprite('heroNovice', cx, groundY, scale, null);
    this.addSprite('slimePoison', cx + spread, groundY, scale, { flip: true, delay: 260 });

    this.add.text(cx, height * 0.5, t('title.name'), this.style(unit * 0.075, COLOR.text, '600')).setOrigin(0.5);
    this.add
      .text(cx, height * 0.5 + unit * 0.08, t('title.tagline'), this.style(unit * 0.035, COLOR.muted))
      .setOrigin(0.5);

    this.makeButton(cx, height * 0.72, t('title.start'), unit, () => this.scene.start('Run'));
    this.makeLanguageToggle(width, unit);

    this.add
      .text(12, height - 10, `${VERSION} · ${t('title.build')}`, this.style(Math.max(12, unit * 0.022), COLOR.muted))
      .setOrigin(0, 1);
  }

  /**
   * Stands a sprite on the ground with a soft shadow. Slimes (`hop` set) squash and stretch; the hero
   * just breathes. Sprites face right, so `flip` turns one toward the hero.
   */
  private addSprite(
    key: SpriteKey,
    x: number,
    groundY: number,
    scale: number,
    hop: { flip: boolean; delay: number } | null,
  ): void {
    const sprite = this.add.image(x, groundY, key).setOrigin(0.5, 1).setScale(scale);
    const frame = sprite.frame;
    this.add
      .ellipse(x, groundY - scale, frame.width * 0.45 * scale, 6 * scale, 0x000000, 0.28)
      .setDepth(-1);
    if (hop) {
      sprite.setFlipX(hop.flip);
      this.tweens.add({
        targets: sprite,
        scaleX: scale * 1.12,
        scaleY: scale * 0.86,
        duration: 420,
        delay: hop.delay,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    } else {
      this.tweens.add({ targets: sprite, scaleY: scale * 1.03, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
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
