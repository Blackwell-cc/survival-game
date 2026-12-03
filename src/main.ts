import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { RunScene } from './scenes/RunScene';
import { TitleScene } from './scenes/TitleScene';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#14111c',
  pixelArt: true,
  scale: {
    mode: Phaser.Scale.RESIZE,
    width: window.innerWidth,
    height: window.innerHeight,
  },
  scene: [BootScene, TitleScene, RunScene],
});

// Handy for testing from the browser console; only on the dev server, never in the built game.
if (import.meta.env.DEV) (window as unknown as { game: Phaser.Game }).game = game;
