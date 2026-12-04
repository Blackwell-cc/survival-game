import Phaser from 'phaser';
import { textStyle } from './ui';

/**
 * The boss entrance (task C11): film bars slide in, a red warning band with moving hazard stripes
 * crosses the screen with the boss's name and picture, then everything slides away. It doesn't pause
 * the fight; it only covers the screen edges for about two seconds.
 */

const STRIPES = 'boss-intro-stripes';
const DEPTH = 1e9;
const HOLD_MS = 1700;
const IN_MS = 260;
const OUT_MS = 380;

export interface BossIntroOptions {
  /** Small line above the name, e.g. "WARNING". */
  label: string;
  name: string;
  /** Boss picture: a sprite sheet frame shown beside the name on wide screens. */
  portrait?: { key: string; frame?: number };
}

function makeStripes(scene: Phaser.Scene): void {
  if (scene.textures.exists(STRIPES)) return;
  const size = 16;
  const texture = scene.textures.createCanvas(STRIPES, size, size);
  if (!texture) return;
  const ctx = texture.getContext();
  ctx.fillStyle = '#1a1014';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#f2c14e';
  // Two diagonal bands per tile, drawn pixel by pixel so the tile repeats without seams.
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if ((x + y) % size < size / 2) ctx.fillRect(x, y, 1, 1);
    }
  }
  texture.refresh();
}

/**
 * Plays the intro on the screen (HUD) camera. `add` registers each new object with the HUD so the world
 * camera ignores it; `px` is the UI kit's pixel scale, used for the stripe size.
 */
export function playBossIntro(
  scene: Phaser.Scene,
  add: <T extends Phaser.GameObjects.GameObject>(object: T) => T,
  px: number,
  options: BossIntroOptions,
): void {
  makeStripes(scene);
  const { width: w, height: h } = scene.scale;
  const unit = Math.min(w, h);
  const objects: Phaser.GameObjects.GameObject[] = [];
  const keep = <T extends Phaser.GameObjects.GameObject>(object: T): T => {
    objects.push(object);
    return add(object);
  };

  // Film bars.
  const barH = Math.round(h * 0.075);
  const top = keep(scene.add.rectangle(0, -barH, w, barH, 0x000000, 0.88).setOrigin(0, 0).setDepth(DEPTH));
  const bottom = keep(scene.add.rectangle(0, h, w, barH, 0x000000, 0.88).setOrigin(0, 0).setDepth(DEPTH));
  scene.tweens.add({ targets: top, y: 0, duration: IN_MS, ease: 'Quad.easeOut' });
  scene.tweens.add({ targets: bottom, y: h - barH, duration: IN_MS, ease: 'Quad.easeOut' });

  // A red flash over everything.
  const flash = keep(scene.add.rectangle(0, 0, w, h, 0xff2a2a, 0).setOrigin(0, 0).setDepth(DEPTH - 2));
  scene.tweens.add({ targets: flash, fillAlpha: 0.22, duration: 120, yoyo: true, repeat: 1 });

  // The warning band: dark red with hazard stripes along both edges.
  const bandH = Math.round(Math.max(70, unit * 0.2));
  const cy = Math.round(h * 0.4);
  const stripeH = 4 * px;
  const band = keep(scene.add.rectangle(w / 2, cy, w, bandH, 0x3a0d14, 0.86).setDepth(DEPTH - 1));
  const stripeTop = keep(scene.add.tileSprite(0, cy - bandH / 2, w, stripeH, STRIPES).setOrigin(0, 0).setDepth(DEPTH));
  const stripeBottom = keep(scene.add.tileSprite(0, cy + bandH / 2 - stripeH, w, stripeH, STRIPES).setOrigin(0, 0).setDepth(DEPTH));
  stripeTop.tileScaleX = stripeTop.tileScaleY = px / 2;
  stripeBottom.tileScaleX = stripeBottom.tileScaleY = px / 2;
  for (const piece of [band, stripeTop, stripeBottom]) piece.setScale(1, 0);
  scene.tweens.add({ targets: [band, stripeTop, stripeBottom], scaleY: 1, duration: IN_MS, ease: 'Back.easeOut' });
  scene.tweens.addCounter({
    from: 0,
    to: 1,
    duration: IN_MS + HOLD_MS + OUT_MS,
    onUpdate: (tween) => {
      const v = tween.getValue() ?? 0;
      stripeTop.tilePositionX = v * 240;
      stripeBottom.tilePositionX = -v * 240;
    },
  });

  // Picture on the right on wide screens; the name moves left to make room.
  const wide = w >= 640 && options.portrait !== undefined;
  const textX = wide ? w * 0.42 : w / 2;
  if (wide && options.portrait) {
    const frame = scene.textures.getFrame(options.portrait.key, options.portrait.frame ?? 0);
    const scale = (bandH * 1.5) / Math.max(1, frame?.height ?? bandH);
    const portrait = keep(
      scene.add
        .image(w + 200, cy + bandH * 0.45, options.portrait.key, options.portrait.frame ?? 0)
        .setOrigin(0.5, 1)
        .setScale(scale)
        .setDepth(DEPTH),
    );
    scene.tweens.add({ targets: portrait, x: w * 0.8, duration: IN_MS + 160, ease: 'Cubic.easeOut' });
  }

  const labelSize = Math.round(Math.max(13, unit * 0.03));
  const nameSize = Math.round(Math.max(26, Math.min(56, unit * 0.075)));
  const label = keep(
    scene.add
      .text(textX, cy - nameSize * 0.75, options.label, textStyle(labelSize, '#ffd166', '600', { stroke: '#1a0a0e', strokeThickness: 4 }))
      .setOrigin(0.5)
      .setDepth(DEPTH)
      .setAlpha(0),
  );
  const name = keep(
    scene.add
      .text(textX, cy + labelSize * 0.4, options.name, textStyle(nameSize, '#fff3d6', '600', { stroke: '#7a1420', strokeThickness: Math.max(4, Math.round(nameSize / 7)) }))
      .setOrigin(0.5)
      .setDepth(DEPTH)
      .setScale(1.8)
      .setAlpha(0),
  );
  scene.tweens.add({ targets: label, alpha: 1, duration: 200, delay: IN_MS * 0.5 });
  scene.tweens.add({ targets: name, alpha: 1, scale: 1, duration: 300, delay: IN_MS * 0.6, ease: 'Back.easeOut' });
  scene.tweens.add({ targets: label, alpha: 0.4, duration: 260, delay: IN_MS + 300, yoyo: true, repeat: 2 });

  // Everything leaves together, then is destroyed.
  scene.time.delayedCall(IN_MS + HOLD_MS, () => {
    scene.tweens.add({ targets: top, y: -barH, duration: OUT_MS, ease: 'Quad.easeIn' });
    scene.tweens.add({ targets: bottom, y: h, duration: OUT_MS, ease: 'Quad.easeIn' });
    const rest = objects.filter((o) => o !== top && o !== bottom);
    scene.tweens.add({ targets: rest, alpha: 0, duration: OUT_MS });
    scene.time.delayedCall(OUT_MS + 20, () => {
      for (const o of objects) o.destroy();
    });
  });
}
