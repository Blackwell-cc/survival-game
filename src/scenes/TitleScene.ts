import Phaser from 'phaser';
import { getLang, onLangChange, setLang, t, type Lang } from '../i18n';
import { makePixelTexture } from '../render/pixelTexture';
import { SLIME_PALETTE, SLIME_PIXELS } from '../render/placeholders';

const FONT = 'Kanit, sans-serif';
// Phaser measures font height from this string. The default ('|MÉqgy') is shorter than stacked Thai
// marks, which clips tone marks above vowels (ชื่อ, ตั้ง, เริ่ม), so include the tallest Thai stacks.
const FONT_TEST_STRING = '|MÉqgyปั้ฟื้ญู่ฎฏ';
const VERSION = 'v0.0.1';
const COLOR = {
  text: '#f4ecd8',
  muted: '#9d93b8',
  accent: '#ffd166',
  button: 0x3a2f5b,
  buttonHover: 0x4b3d75,
  buttonEdge: 0xffd166,
};

/** Placeholder title screen: proves the stack runs and the Thai/English switch works. */
export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create(): void {
    makePixelTexture(this, 'placeholder-slime', SLIME_PIXELS, SLIME_PALETTE);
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
    const pixelScale = Math.max(3, Math.floor(unit / 90));

    const slimeY = height * 0.3;
    const slime = this.add.image(cx, slimeY, 'placeholder-slime').setScale(pixelScale);
    this.tweens.add({
      targets: slime,
      scaleX: pixelScale * 1.1,
      scaleY: pixelScale * 0.88,
      y: slimeY + pixelScale,
      duration: 520,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.add.text(cx, height * 0.5, t('title.name'), this.style(unit * 0.075, COLOR.text, '600')).setOrigin(0.5);
    this.add
      .text(cx, height * 0.5 + unit * 0.08, t('title.tagline'), this.style(unit * 0.035, COLOR.muted))
      .setOrigin(0.5);

    this.makeButton(cx, height * 0.72, t('title.start'), unit, () => this.showToast(t('title.comingSoon')));
    this.makeLanguageToggle(width, unit);

    this.add
      .text(12, height - 10, `${VERSION} · ${t('title.build')}`, this.style(Math.max(12, unit * 0.022), COLOR.muted))
      .setOrigin(0, 1);
  }

  private style(size: number, color: string, weight = 'normal'): Phaser.Types.GameObjects.Text.TextStyle {
    return {
      fontFamily: FONT,
      fontSize: `${Math.round(size)}px`,
      fontStyle: weight,
      color,
      align: 'center',
      testString: FONT_TEST_STRING,
      resolution: Math.min(2, window.devicePixelRatio || 1),
    };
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

  private showToast(message: string): void {
    const { width, height } = this.scale;
    const toast = this.add
      .text(width / 2, height * 0.86, message, this.style(Math.min(width, height) * 0.032, COLOR.accent))
      .setOrigin(0.5);
    this.tweens.add({ targets: toast, alpha: 0, delay: 1400, duration: 400, onComplete: () => toast.destroy() });
  }
}
