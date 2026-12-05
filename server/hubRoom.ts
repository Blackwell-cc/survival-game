import { Room, ServerError, type Client } from '@colyseus/core';
import { HUB_MAX_PLAYERS, cleanJoin, cleanMove } from '../src/net/hubProtocol';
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

  onCreate(): void {
    this.setPatchRate(50);
    this.onMessage('move', (client, message: unknown) => {
      const move = cleanMove(message);
      const player = this.state.players.get(client.sessionId);
      if (!move || !player) return;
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
    console.log(`[hub ${this.roomId}] - ${player.name} · ${this.state.players.size} online`);
  }
}
