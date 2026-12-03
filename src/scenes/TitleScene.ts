import Phaser from 'phaser';
import { CLASS_IDS, classNameKey, type ClassId } from '../data/classes';
import { getLang, onLangChange, setLang, t, type Lang } from '../i18n';
import { SHEET_ORIGIN_Y, type SpriteKey } from '../render/assets';
import { CLASS_LOOK } from '../render/looks';
import { COLOR, textStyle } from '../render/ui';
import type { RunData } from './RunScene';

const VERSION = 'v0.1.0';

/**
 * Title screen: the Warrior and the Mage between two slimes, the game name, one play button per class,
 * and the Thai/English switch. The class buttons stand in for character select until task C2.
 */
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
    const spread = Math.round(Math.min(56 * scale, (width - 40) / 4));
    this.addSprite('slimeGreen', cx - spread * 1.5, groundY, scale, { flip: false, delay: 0 });
    this.addHero('warrior', cx - spread * 0.5, groundY, scale, true); // back to back, each facing a slime
    this.addHero('mage', cx + spread * 0.5, groundY, scale, false);
    this.addSprite('slimePoison', cx + spread * 1.5, groundY, scale, { flip: true, delay: 260 });

    this.add.text(cx, height * 0.5, t('title.name'), this.style(unit * 0.075, COLOR.text, '600')).setOrigin(0.5);
    this.add
      .text(cx, height * 0.5 + unit * 0.08, t('title.tagline'), this.style(unit * 0.035, COLOR.muted))
      .setOrigin(0.5);

    // Side by side on wide screens, stacked on narrow ones; Warrior first, like the heroes above.
    const wide = width >= 560;
    CLASS_IDS.forEach((classId, i) => {
      const x = wide ? cx + (i - 0.5) * Math.min(width * 0.36, unit * 0.62) : cx;
      const y = wide ? height * 0.72 : height * (0.68 + i * 0.11);
      const data: RunData = { classId };
      this.makeButton(x, y, t('title.playAs', { class: t(classNameKey(classId)) }), unit, () => this.scene.start('Run', data));
    });
    this.makeLanguageToggle(width, unit);

    this.add
      .text(12, height - 10, `${VERSION} · ${t('title.build')}`, this.style(Math.max(12, unit * 0.022), COLOR.muted))
      .setOrigin(0, 1);
  }

  /** Stands a slime on the ground with a soft shadow, squashing and stretching. Sprites face right, so `flip` turns one toward the heroes. */
  private addSprite(key: SpriteKey, x: number, groundY: number, scale: number, hop: { flip: boolean; delay: number }): void {
    const sprite = this.add.image(x, groundY, key).setOrigin(0.5, 1).setScale(scale);
    const frame = sprite.frame;
    this.add
      .ellipse(x, groundY - scale, frame.width * 0.45 * scale, 6 * scale, 0x000000, 0.28)
      .setDepth(-1);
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
  }

  /** A hero from its idle sheet, standing with its feet on the ground line. */
  private addHero(classId: ClassId, x: number, groundY: number, scale: number, flip: boolean): void {
    const look = CLASS_LOOK[classId];
    const hero = this.add.sprite(Math.round(x), groundY, look.idle, 0).setOrigin(0.5, SHEET_ORIGIN_Y).setScale(scale).setFlipX(flip);
    if (look.tint !== null) hero.setTint(look.tint);
    hero.play({ key: look.idle, startFrame: flip ? 1 : 0 });
    this.add.ellipse(hero.x, groundY - scale, 30 * scale, 6 * scale, 0x000000, 0.28).setDepth(-1);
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
