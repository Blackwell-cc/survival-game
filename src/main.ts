import Phaser from 'phaser';
import { probeOptionalArt } from './render/optionalArt';
import { BootScene } from './scenes/BootScene';
import { HubScene } from './scenes/HubScene';
import { RunScene } from './scenes/RunScene';
import { TitleScene } from './scenes/TitleScene';
import { installFullscreen } from './ui/fullscreen';
import { installKit } from './ui/kit';

// Art that may not be delivered yet (item slot frames, set icons, the reward chest) is looked up first, so the
// screens know whether to use the real file or their stand-in.
await probeOptionalArt();
// The UI kit pieces (X9 now, N37–N39 when Codex delivers them) as CSS variables; full screen from the saved setting.
installKit();
installFullscreen();

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#14111c',
  // Pixels stay blocky but their edges are smoothed, so sprites look clean at any zoom (1.25×, 2.5× …) and
  // move smoothly between whole pixels instead of jumping. Soft textures (glows, shadows, icons) opt out.
  smoothPixelArt: true,
  scale: {
    mode: Phaser.Scale.RESIZE,
    width: window.innerWidth,
    height: window.innerHeight,
  },
  scene: [BootScene, TitleScene, HubScene, RunScene],
});

// Handy for testing from the browser console; only on the dev server, never in the built game.
if (import.meta.env.DEV) (window as unknown as { game: Phaser.Game }).game = game;
