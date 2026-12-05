import { Server } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { HUB_PORT, HUB_ROOM } from '../src/net/hubProtocol';
import { HubRoom } from './hubRoom';

/**
 * UP Class Online's game server (prototype): `npm run server`, then open the game. Free, open-source
 * Colyseus running on your own computer; deploy it to a free host later (docs/05-tech.md).
 */
const port = Number(process.env.PORT) || HUB_PORT;
const server = new Server({ transport: new WebSocketTransport(), greet: false });
server.define(HUB_ROOM, HubRoom);
await server.listen(port);
console.log(`UP Class hub server: ws://localhost:${port} (room "${HUB_ROOM}")`);
