import Phaser from 'phaser';
import { HERO_SHEETS, SPRITES } from '../render/assets';

const FONT_TIMEOUT_MS = 2500;

/** Loads the sprites, then waits briefly for the Thai web font so the first text renders with it. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    for (const [key, url] of Object.entries(HERO_SHEETS)) this.load.spritesheet(key, url, { frameWidth: 64, frameHeight: 64 });
    for (const [key, url] of Object.entries(SPRITES)) this.load.image(key, url);
  }

  create(): void {
    const fontsReady = Promise.all([
      document.fonts.load('400 24px Kanit', 'กขค Aa'),
      document.fonts.load('600 24px Kanit', 'กขค Aa'),
    ]).catch(() => undefined);
    const timeout = new Promise((resolve) => setTimeout(resolve, FONT_TIMEOUT_MS));
    void Promise.race([fontsReady, timeout]).then(() => this.scene.start('Title'));
  }
}
