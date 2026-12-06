import { Room, ServerError, type Client } from '@colyseus/core';
import { HUB_MAX_PLAYERS, HUB_OUTDATED, HUB_PROTOCOL, cleanJoin, cleanMove } from '../src/net/hubProtocol';
import { TOWN_SPEED } from '../src/sim/town';

/** A move may cover this much more than walking speed allows, for network bunching (packets held up then sent together). */
const MOVE_SLACK = 1.6;
/** Extra seconds of walking allowed per move, also for bunching. */
const MOVE_GRACE = 0.4;
import { HubState, LookState, PlayerState } from '../src/net/hubState';

/**
 * The online village (prototype, docs/05-tech.md): players see each other walk about. The server only
 * checks and passes on what players send, keeping positions inside the village. No accounts, saves or
 * chat yet (chat needs moderation for an all-ages game).
 */
export class HubRoom extends Room<{ state: HubState }> {
  maxClients = HUB_MAX_PLAYERS;
  /** A client sends about 10 moves a second; more than this is a broken or abusive client. */
  maxMessagesPerSecond = 40;
  state = new HubState();
  /** When each player's last accepted move arrived (server ms), to stop teleports. */
  private readonly lastMove = new Map<string, number>();

  onCreate(): void {
    this.setPatchRate(50);
    this.onMessage('move', (client, message: unknown) => {
      const move = cleanMove(message);
      const player = this.state.players.get(client.sessionId);
      if (!move || !player) return;
      // Walking only: a step longer than the walking speed allows is clipped to that length, so a changed client
      // can't jump across town or into buildings far away. (Walkable ground is checked by the game itself for now.)
      const now = Date.now();
      const seconds = (now - (this.lastMove.get(client.sessionId) ?? now - 1000)) / 1000;
      this.lastMove.set(client.sessionId, now);
      const reach = TOWN_SPEED * MOVE_SLACK * (Math.min(seconds, 2) + MOVE_GRACE);
      const dx = move.x - player.x;
      const dy = move.y - player.y;
      const far = Math.hypot(dx, dy);
      if (far > reach) {
        move.x = Math.round(player.x + (dx / far) * reach);
        move.y = Math.round(player.y + (dy / far) * reach);
      }
      player.x = move.x;
      player.y = move.y;
      player.faceX = move.faceX;
      player.moving = move.moving;
      player.t = move.t;
    });
  }

  onJoin(client: Client, options: unknown): void {
    const join = cleanJoin(options);
    if (!join) throw new ServerError(400, 'bad join');
    if (join.v !== HUB_PROTOCOL) throw new ServerError(HUB_OUTDATED, 'outdated game: reload the page');
    const player = new PlayerState();
    player.name = join.name;
    player.classId = join.classId;
    const look = new LookState();
    look.hairStyle = join.look.hairStyle;
    look.face = join.look.face;
    look.skin = join.look.skin;
    look.hairColor = join.look.hairColor;
    look.eyeColor = join.look.eyeColor;
    player.look = look;
    player.x = join.x;
    player.y = join.y;
    player.faceX = join.faceX;
    player.moving = false;
    this.state.players.set(client.sessionId, player);
    console.log(`[hub ${this.roomId}] + ${join.name} (${join.classId}) · ${this.state.players.size} online`);
  }

  onLeave(client: Client): void {
    const player = this.state.players.get(client.sessionId);
    if (!player) return; // a join that was turned down
    this.state.players.delete(client.sessionId);
    this.lastMove.delete(client.sessionId);
    console.log(`[hub ${this.roomId}] - ${player.name} · ${this.state.players.size} online`);
  }
}
