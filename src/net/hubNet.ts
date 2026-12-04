import { Callbacks, Client, type Room } from '@colyseus/sdk';
import { cleanAppearance } from '../data/appearance';
import { HUB_PORT, HUB_ROOM, HUB_SEND_RATE, type HubJoin, type HubPlayerView } from './hubProtocol';
import type { HubState, PlayerState } from './hubState';

/**
 * The game's side of the online village (prototype, docs/05-tech.md): joins the hub room on the
 * Colyseus server, sends our own position about 10 times a second while it changes, and reports the
 * other players. With no server the game simply stays solo: no popups, one line in the console.
 */

/** off = no server set up for this page · connecting · online · offline = the server can't be reached. */
export type HubNetStatus = 'off' | 'connecting' | 'online' | 'offline';

export interface HubNetHooks {
  status(status: HubNetStatus, count: number): void;
  added(id: string, player: HubPlayerView): void;
  moved(id: string, player: HubPlayerView): void;
  removed(id: string): void;
}

const FIRST_RETRY = 4000;
const MAX_RETRY = 60000;
/** One console line per page load, not one per retry. */
let toldOffline = false;

/**
 * Where the hub server is, or null to stay solo:
 * `?server=off` → solo · `?server=host:port` or `?server=wss://…` → that server · otherwise the
 * VITE_HUB_SERVER build setting · otherwise port 2567 on the computer that serves the page (http only).
 */
export function hubServerUrl(): string | null {
  let param: string | null = null;
  try {
    param = new URLSearchParams(window.location.search).get('server');
  } catch {
    param = null;
  }
  const secure = window.location.protocol === 'https:';
  const value = param?.trim() ?? '';
  if (value) {
    if (/^(off|no|false|0)$/i.test(value)) return null;
    if (/^wss?:\/\//i.test(value)) return value;
    if (/^https?:\/\//i.test(value)) return value.replace(/^http/i, 'ws');
    return `${secure ? 'wss' : 'ws'}://${/:\d+$/.test(value) ? value : `${value}:${HUB_PORT}`}`;
  }
  const built: unknown = import.meta.env.VITE_HUB_SERVER;
  if (typeof built === 'string' && built) return built;
  // An https page can't reach a plain local server, so a hosted build stays solo until a server is set up.
  if (window.location.protocol === 'http:' && window.location.hostname) return `ws://${window.location.hostname}:${HUB_PORT}`;
  return null;
}

function view(player: PlayerState): HubPlayerView {
  return {
    name: String(player.name ?? ''),
    classId: String(player.classId ?? ''),
    look: cleanAppearance(player.look),
    x: Number(player.x) || 0,
    y: Number(player.y) || 0,
    faceX: player.faceX === -1 ? -1 : 1,
    moving: player.moving === true,
    t: Number(player.t) || 0,
  };
}

export class HubNet {
  private readonly url: string | null;
  private readonly client: Client | null = null;
  private room: Room<any, HubState> | null = null;
  private readonly others = new Set<string>();
  private destroyed = false;
  private retryTimer = 0;
  private retryDelay = FIRST_RETRY;
  private nextSend = 0;
  private sent = { x: Number.NaN, y: Number.NaN, faceX: 0, moving: false };

  /** `me` is who joins; its position follows send() so a late join starts where the hero stands. */
  constructor(
    private readonly me: HubJoin,
    private readonly hooks: HubNetHooks,
  ) {
    this.url = hubServerUrl();
    if (!this.url) {
      this.hooks.status('off', 0);
      return;
    }
    this.client = new Client(this.url);
    void this.connect();
  }

  get online(): boolean {
    return this.room !== null;
  }

  /** Called every frame with the hero's position; sends it at most HUB_SEND_RATE times a second, and only when it changed. */
  send(x: number, y: number, faceX: number, moving: boolean, now: number): void {
    this.me.x = x;
    this.me.y = y;
    this.me.faceX = faceX < 0 ? -1 : 1;
    const room = this.room;
    if (!room || now < this.nextSend) return;
    const rx = Math.round(x);
    const ry = Math.round(y);
    const fx = faceX < 0 ? -1 : 1;
    const sent = this.sent;
    if (rx === sent.x && ry === sent.y && fx === sent.faceX && moving === sent.moving) return;
    this.sent = { x: rx, y: ry, faceX: fx, moving };
    // Keep a steady beat while walking; start a fresh one after standing still.
    const step = 1000 / HUB_SEND_RATE;
    this.nextSend = (now - this.nextSend < step ? this.nextSend : now) + step;
    room.send('move', { ...this.sent, t: Math.round(now) >>> 0 });
  }

  destroy(): void {
    this.destroyed = true;
    window.clearTimeout(this.retryTimer);
    const room = this.room;
    this.room = null;
    if (room) {
      room.onLeave.clear();
      void room.leave(true).catch(() => undefined);
    }
  }

  private async connect(): Promise<void> {
    const client = this.client;
    if (!client || this.destroyed) return;
    this.hooks.status('connecting', 0);
    let room: Room<any, HubState>;
    try {
      room = await client.joinOrCreate<HubState>(HUB_ROOM, { ...this.me });
    } catch (error) {
      if (this.destroyed) return;
      if (!toldOffline) {
        toldOffline = true;
        console.info(`[online] No hub server at ${this.url} — playing solo. Start one with "npm run server". (${error instanceof Error ? error.message : String(error)})`);
      }
      this.hooks.status('offline', 0);
      this.retryLater();
      return;
    }
    if (this.destroyed) {
      void room.leave(true).catch(() => undefined);
      return;
    }
    // We rejoin ourselves after a drop: the prototype server doesn't hold seats for dropped players.
    room.reconnection.enabled = false;
    this.room = room;
    this.retryDelay = FIRST_RETRY;
    this.sent = { x: Number.NaN, y: Number.NaN, faceX: 0, moving: false };
    toldOffline = false;
    console.info(`[online] Joined the hub at ${this.url}`);
    this.watch(room);
    this.hooks.status('online', this.count());
  }

  private watch(room: Room<any, HubState>): void {
    const callbacks = Callbacks.get(room);
    callbacks.onAdd('players', (player, id) => {
      if (this.room !== room) return;
      if (id !== room.sessionId && !this.others.has(id)) {
        this.others.add(id);
        this.hooks.added(id, view(player));
        callbacks.onChange(player, () => {
          if (this.room === room && this.others.has(id)) this.hooks.moved(id, view(player));
        });
      }
      this.hooks.status('online', this.count());
    });
    callbacks.onRemove('players', (_player, id) => {
      if (this.room !== room) return;
      if (this.others.delete(id)) this.hooks.removed(id);
      this.hooks.status('online', this.count());
    });
    room.onLeave(() => {
      if (this.room !== room) return;
      this.room = null;
      for (const id of this.others) this.hooks.removed(id);
      this.others.clear();
      if (this.destroyed) return;
      console.info('[online] Lost the hub server — playing solo until it is back.');
      this.hooks.status('offline', 0);
      this.retryLater();
    });
  }

  private count(): number {
    return this.room?.state.players?.size ?? 0;
  }

  private retryLater(): void {
    window.clearTimeout(this.retryTimer);
    this.retryTimer = window.setTimeout(() => void this.connect(), this.retryDelay);
    this.retryDelay = Math.min(MAX_RETRY, this.retryDelay * 2);
  }
}
