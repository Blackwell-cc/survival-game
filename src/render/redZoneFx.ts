import Phaser from 'phaser';

/**
 * The Red Zone alert (zone stages): when a Red Zone starts, the edges of the screen flash red twice, then the screen is normal again.
 * Since the owner's playtest 2026-12-05 there is no lasting red frame and no glow during the warning ("it bothers the eyes when it
 * stays on; flash once to say the Red Zone has come, then take the red frame away"). The banners, the alarm and the red stretch of the
 * progress bar still tell the player where they are. Drawn by the HUD camera only, under the HUD.
 */

const GLOW = 'red-zone-glow';
const DEPTH = 800;
/** One flash lasts this long (seconds); there are FLASHES of them, each a little fainter. */
const FLASH_SECONDS = 0.55;
const FLASHES = 2;
/** The first flash's strength (0..1), the next ones fade by FADE each. */
const PEAK = 0.85;
const FADE = 0.65;

/** A square that is clear in the middle and red at the edges, stretched over the whole screen. */
function makeGlow(scene: Phaser.Scene): void {
  if (scene.textures.exists(GLOW)) return;
  const size = 256;
  const texture = scene.textures.createCanvas(GLOW, size, size);
  if (!texture) return;
  const ctx = texture.getContext();
  const half = size / 2;
  const gradient = ctx.createRadialGradient(half, half, half * 0.52, half, half, half * 1.38);
  gradient.addColorStop(0, 'rgba(255, 36, 36, 0)');
  gradient.addColorStop(0.55, 'rgba(255, 36, 36, 0.38)');
  gradient.addColorStop(1, 'rgba(255, 20, 20, 0.9)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  texture.refresh();
}

export class RedZoneFx {
  private readonly image: Phaser.GameObjects.Image;
  /** Seconds since the last Red Zone started; the flash plays while this is under FLASHES × FLASH_SECONDS. */
  private sinceStart = Infinity;

  constructor(scene: Phaser.Scene, inHud: <T extends Phaser.GameObjects.GameObject>(object: T) => T) {
    makeGlow(scene);
    this.image = inHud(scene.add.image(0, 0, GLOW)).setOrigin(0, 0).setDepth(DEPTH).setScrollFactor(0).setAlpha(0).setVisible(false);
  }

  layout(width: number, height: number): void {
    this.image.setDisplaySize(width, height);
  }

  /** The warning came: the banner and the alarm say it, the screen stays clear. */
  warn(_secs: number): void {}

  /** The Red Zone started: flash. */
  start(): void {
    this.sinceStart = 0;
  }

  /** Nothing stays on screen during a Red Zone, so there is nothing to take away. */
  end(): void {}

  /** `dt` in real seconds. */
  update(dt: number, _clock: number): void {
    this.sinceStart += dt;
    const flash = Math.floor(this.sinceStart / FLASH_SECONDS);
    if (flash >= FLASHES) {
      this.image.setVisible(false);
      return;
    }
    const u = (this.sinceStart - flash * FLASH_SECONDS) / FLASH_SECONDS;
    const alpha = PEAK * Math.pow(FADE, flash) * Math.sin(Math.PI * u);
    this.image.setVisible(alpha > 0.01).setAlpha(alpha);
  }

  destroy(): void {
    this.image.destroy();
  }
}
