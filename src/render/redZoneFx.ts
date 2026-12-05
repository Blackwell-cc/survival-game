import Phaser from 'phaser';

/**
 * The Red Zone glow (zone stages): while a Red Zone lasts the edges of the screen glow red and pulse; in the seconds before it
 * a fainter pulse warns the player. Drawn by the HUD camera only, under the HUD. The words come from RunScene's banners.
 */

const GLOW = 'red-zone-glow';
const DEPTH = 800;
/** Fraction of the glow's strength used for the warning pulse before a Red Zone. */
const WARN_LEVEL = 0.35;
/** How fast the glow moves toward where it should be, per second. */
const FADE_SPEED = 4;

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
  private active = false;
  private warnLeft = 0;
  private level = 0;

  constructor(scene: Phaser.Scene, inHud: <T extends Phaser.GameObjects.GameObject>(object: T) => T) {
    makeGlow(scene);
    this.image = inHud(scene.add.image(0, 0, GLOW)).setOrigin(0, 0).setDepth(DEPTH).setScrollFactor(0).setAlpha(0).setVisible(false);
  }

  layout(width: number, height: number): void {
    this.image.setDisplaySize(width, height);
  }

  /** The warning came: pulse faintly for `secs` seconds. */
  warn(secs: number): void {
    this.warnLeft = secs;
  }

  start(): void {
    this.active = true;
    this.warnLeft = 0;
  }

  end(): void {
    this.active = false;
  }

  /** `dt` in real seconds, `clock` a steadily rising time for the pulse. */
  update(dt: number, clock: number): void {
    if (this.warnLeft > 0) this.warnLeft = Math.max(0, this.warnLeft - dt);
    const target = this.active ? 1 : this.warnLeft > 0 ? WARN_LEVEL : 0;
    this.level += (target - this.level) * Math.min(1, dt * FADE_SPEED);
    if (Math.abs(target - this.level) < 0.005) this.level = target;
    const pulse = this.active ? 0.8 + 0.2 * Math.sin(clock * 6) : 0.6 + 0.4 * Math.sin(clock * 9);
    this.image.setVisible(this.level > 0.01).setAlpha(Math.min(1, this.level * pulse));
  }

  destroy(): void {
    this.image.destroy();
  }
}
