import type Phaser from 'phaser';
import { CLOUD_SHADOW } from './stageKitArt';

/**
 * Faint cloud shadows drifting over the meadow (Codex N42 `tile_fx_md_cloud_shadow`, its placing rule 9): real size, about
 * 9% see-through, two or three on screen, sliding 1.8 px/s sideways and 0.25 px/s down. A cloud that drifts out of view
 * comes back in on the far side, so the sky never runs out. Pure decoration: nothing in the rules knows about it.
 */

type Add = <T extends Phaser.GameObjects.GameObject>(object: T) => T;

const COUNT = 3;
const DRIFT_X = 1.8;
const DRIFT_Y = 0.25;
/** How far outside the view a cloud may go before it comes round again. */
const MARGIN = 140;

export class CloudShadows {
  private readonly clouds: Phaser.GameObjects.Image[] = [];

  /** Null when the picture is not loaded. */
  static create(scene: Phaser.Scene, inWorld: Add, depth: number): CloudShadows | null {
    return scene.textures.exists(CLOUD_SHADOW.key) ? new CloudShadows(scene, inWorld, depth) : null;
  }

  private constructor(scene: Phaser.Scene, inWorld: Add, depth: number) {
    for (let i = 0; i < COUNT; i++) {
      this.clouds.push(inWorld(scene.add.image(0, 0, CLOUD_SHADOW.key)).setAlpha(CLOUD_SHADOW.alpha).setDepth(depth).setFlipX(i % 2 === 1).setVisible(false));
    }
  }

  /** Moves the clouds on by `dt` seconds and keeps them round the view centred at cx, cy (halfW × halfH world px). */
  update(dt: number, cx: number, cy: number, halfW: number, halfH: number): void {
    const spanW = halfW + MARGIN;
    const spanH = halfH + MARGIN;
    this.clouds.forEach((cloud, i) => {
      if (!cloud.visible) {
        // First frame: spread them over the view.
        cloud.setPosition(cx - spanW + ((i + 0.5) / COUNT) * spanW * 2, cy - spanH + (((i * 7) % COUNT) + 0.5) / COUNT * spanH * 2).setVisible(true);
      }
      let x = cloud.x + DRIFT_X * dt;
      let y = cloud.y + DRIFT_Y * dt;
      // Wrap round the view (the hero walking also moves the view past them).
      if (x > cx + spanW) x -= spanW * 2;
      else if (x < cx - spanW) x += spanW * 2;
      if (y > cy + spanH) y -= spanH * 2;
      else if (y < cy - spanH) y += spanH * 2;
      cloud.setPosition(x, y);
    });
  }

  destroy(): void {
    for (const cloud of this.clouds) cloud.destroy();
    this.clouds.length = 0;
  }
}
