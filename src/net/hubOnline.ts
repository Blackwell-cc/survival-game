import type Phaser from 'phaser';
import type { Appearance } from '../data/appearance';
import type { ClassId } from '../data/classes';
import { RemotePlayers } from '../render/remotePlayers';
import { OnlineBadge } from '../ui/onlineBadge';
import { HubNet, type HubNetStatus } from './hubNet';

/**
 * Everything the hub scene needs for the online village prototype in one object: the connection,
 * the other players on screen and the online state (the town HUD's channel slot when the scene passes `status`,
 * else the old online tag). The scene creates it, feeds it the hero each frame
 * and destroys it on leaving. Solo play is unchanged when no server answers.
 */
export interface HubOnlineHero {
  name: string;
  classId: ClassId;
  look: Appearance;
  x: number;
  y: number;
  faceX: number;
}

export class HubOnline {
  private readonly net: HubNet;
  private readonly others: RemotePlayers;
  private readonly badge: OnlineBadge | null;

  constructor(scene: Phaser.Scene, hero: HubOnlineHero, depth: { shadow: number; label: number }, status?: (status: HubNetStatus, count: number) => void) {
    this.others = new RemotePlayers(scene, depth);
    this.badge = status ? null : new OnlineBadge();
    const show = status ?? ((s: HubNetStatus, n: number) => this.badge?.set(s, n));
    show('connecting', 0);
    this.net = new HubNet(
      { ...hero, faceX: hero.faceX < 0 ? -1 : 1 },
      {
        status: (s, count) => show(s, count),
        added: (id, player) => this.others.add(id, player),
        moved: (id, player) => this.others.move(id, player),
        removed: (id) => this.others.remove(id),
      },
    );
  }

  /** Every frame: send the hero (rate-limited inside HubNet) and move the others. */
  update(x: number, y: number, faceX: number, moving: boolean): void {
    const now = performance.now();
    this.net.send(x, y, faceX, moving, now);
    this.others.update(now);
  }

  setResolution(resolution: number): void {
    this.others.setResolution(resolution);
  }

  destroy(): void {
    this.net.destroy();
    this.others.destroy();
    this.badge?.destroy();
  }
}
