import Phaser from 'phaser';
import { isClassId } from '../data/classes';
import type { HubPlayerView } from '../net/hubProtocol';
import { HUB_SEND_RATE } from '../net/hubProtocol';
import { fitHeroSprite, heroShadowScale, registerHeroLook } from './heroTextures';
import { walkTimeScale } from './assets';
import { TOWN_SPEED } from '../sim/town';
import { TEX } from './textures';
import { textStyle } from './ui';

/**
 * Other players in the online village: each drawn with their own class and look, a name over the head,
 * and run/idle from what they send. Updates arrive about 10 times a second, so everyone is drawn a
 * little in the past (DELAY) and slides smoothly between the two updates around that moment.
 * Each update carries the sender's clock, so steps are replayed as evenly as they were walked even
 * when the network delivers them unevenly.
 */

/** How far in the past others are drawn: one send step (100 ms) plus the server's 50 ms batching. */
const DELAY = 150;
const STEP = 1000 / HUB_SEND_RATE;
/** Lets the clock match drift up slowly (two computers' clocks can differ by a little per hour). */
const DRIFT = 0.0002;

interface Snap {
  t: number;
  x: number;
  y: number;
  faceX: number;
  moving: boolean;
}

interface Remote {
  sprite: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
  idle: string;
  run: string;
  /** Walk playback speed in town for this player's class (walkTimeScale). */
  walkScale: number;
  /** The name sits this many px above the feet: just over the head or hat. */
  labelLift: number;
  snaps: Snap[];
  /** Our clock minus the sender's, from the fastest update seen so far; null until the first move. */
  offset: number | null;
  heard: number;
}

export class RemotePlayers {
  private readonly players = new Map<string, Remote>();
  private resolution = 1;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly depth: { shadow: number; label: number },
  ) {}

  get count(): number {
    return this.players.size;
  }

  add(id: string, player: HubPlayerView): void {
    this.remove(id);
    const classId = isClassId(player.classId) ? player.classId : 'warrior';
    const look = registerHeroLook(this.scene, classId, player.look);
    const [shadowX, shadowY] = heroShadowScale(look);
    const shadow = this.scene.add.image(player.x, player.y - 1, TEX.shadow).setDepth(this.depth.shadow).setScale(shadowX, shadowY);
    const labelLift = Math.round(look.height + 2);
    const sprite = fitHeroSprite(this.scene.add.sprite(player.x, player.y, look.idle, 0), look).setDepth(player.y - 0.5).setFlipX(player.faceX < 0);
    sprite.play(player.moving ? look.run : look.idle);
    const label = this.scene.add
      .text(player.x, player.y - labelLift, player.name, textStyle(11, '#ffffff', '600', { stroke: '#1d2a3a', strokeThickness: 3 }))
      .setOrigin(0.5, 1)
      .setDepth(this.depth.label)
      .setResolution(this.resolution);
    const now = performance.now();
    const snap = { t: now, x: player.x, y: player.y, faceX: player.faceX, moving: player.moving };
    this.players.set(id, { sprite, shadow, label, idle: look.idle, run: look.run, walkScale: walkTimeScale(classId, TOWN_SPEED), labelLift, snaps: [snap], offset: null, heard: now });
  }

  move(id: string, player: HubPlayerView): void {
    const remote = this.players.get(id);
    if (!remote) return;
    const now = performance.now();
    // Put the sender's clock on ours. The fastest delivery is the truest offset; slower ones only add delay.
    const sample = now - player.t;
    const snaps = remote.snaps;
    if (remote.offset === null || Math.abs(sample - remote.offset) > 1000) {
      // First move, or their clock jumped: start a new timeline from where they were drawn last.
      remote.offset = sample;
      snaps.splice(0, snaps.length - 1);
      snaps[0] = { ...snaps[0], t: now - STEP };
    } else {
      remote.offset = Math.min(remote.offset + (now - remote.heard) * DRIFT, sample);
    }
    remote.heard = now;
    const last = snaps[snaps.length - 1];
    let t = player.t + remote.offset;
    // After standing still, start the slide from one step ago, not from when they stopped.
    if (t - last.t > STEP * 1.5) snaps.push({ ...last, t: t - STEP });
    t = Math.max(t, snaps[snaps.length - 1].t + 1);
    snaps.push({ t, x: player.x, y: player.y, faceX: player.faceX, moving: player.moving });
    if (snaps.length > 12) snaps.splice(0, snaps.length - 12);
  }

  remove(id: string): void {
    const remote = this.players.get(id);
    if (!remote) return;
    remote.sprite.destroy();
    remote.shadow.destroy();
    remote.label.destroy();
    this.players.delete(id);
  }

  clear(): void {
    for (const id of [...this.players.keys()]) this.remove(id);
  }

  setResolution(resolution: number): void {
    this.resolution = resolution;
    for (const remote of this.players.values()) remote.label.setResolution(resolution);
  }

  update(now = performance.now()): void {
    const at = now - DELAY;
    for (const remote of this.players.values()) {
      const snaps = remote.snaps;
      while (snaps.length > 2 && snaps[1].t <= at) snaps.shift();
      const a = snaps[0];
      const b = snaps[1];
      let x = a.x;
      let y = a.y;
      let face = a;
      if (b && at > a.t) {
        const k = Math.min(1, (at - a.t) / Math.max(1, b.t - a.t));
        x = a.x + (b.x - a.x) * k;
        y = a.y + (b.y - a.y) * k;
        if (k >= 1) face = b;
      }
      const newest = snaps[snaps.length - 1];
      // Keep running while still sliding to where they stopped.
      const moving = face.moving || Math.abs(newest.x - x) + Math.abs(newest.y - y) > 1;
      const anim = moving ? remote.run : remote.idle;
      if (remote.sprite.anims.currentAnim?.key !== anim) remote.sprite.play(anim);
      remote.sprite.anims.timeScale = moving ? remote.walkScale : 1;
      // Half a step behind: on the same spot our own hero is drawn in front.
      remote.sprite.setPosition(x, y).setDepth(y - 0.5).setFlipX(face.faceX < 0);
      remote.shadow.setPosition(x, y - 1);
      remote.label.setPosition(Math.round(x), Math.round(y - remote.labelLift));
    }
  }

  destroy(): void {
    this.clear();
  }
}
