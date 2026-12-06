import { Client, type Room } from '@colyseus/sdk';
import { DEFAULT_APPEARANCE, type Appearance } from '../src/data/appearance';
import { TOWN_SCALE, TOWN_SPAWN } from '../src/data/town';
import { HUB_PORT, HUB_PROTOCOL, HUB_ROOM, HUB_SEND_RATE, type HubJoin } from '../src/net/hubProtocol';

/**
 * Test players for the online village, so one person can check it alone: `npm run bot` (1 bot) or
 * `npm run bot -- 3`. Each bot walks a loop near where new players arrive, then near the fountain.
 * Server address: HUB_SERVER=ws://192.168.1.20:2567 npm run bot (default ws://localhost:2567).
 */

const count = Math.max(1, Math.min(10, Number(process.argv[2]) || 1));
const url = process.env.HUB_SERVER || `ws://localhost:${HUB_PORT}`;
const LOOKS: Partial<Appearance>[] = [
  { hairColor: 'silver', hairStyle: 'ponytail' },
  { hairColor: 'green', face: 'freckles' },
  { hairColor: 'red', skin: 'tan' },
  { hairColor: 'blue', hairStyle: 'long' },
];
const SPEED = 120;
const RETRY = 3000;

function startBot(index: number): void {
  // Round the town square (town reference v4), in world units.
  const [cx, cy] = TOWN_SPAWN.square.at;
  const centre = { x: cx * TOWN_SCALE, y: (cy + (index % 2) * 30) * TOWN_SCALE };
  const radius = 70 + index * 25;
  const join: HubJoin = {
    v: HUB_PROTOCOL,
    name: `Bot${index + 1}`,
    classId: index % 2 === 0 ? 'mage' : 'warrior',
    look: { ...DEFAULT_APPEARANCE, ...LOOKS[index % LOOKS.length] },
    x: centre.x + radius,
    y: centre.y,
    faceX: 1,
  };
  const client = new Client(url);
  let room: Room | null = null;
  let told = false;
  // Like the game: if the server goes away, keep trying to join again every few seconds.
  const connect = async (): Promise<void> => {
    try {
      const joined = await client.joinOrCreate(HUB_ROOM, join);
      joined.reconnection.enabled = false;
      joined.onLeave(() => {
        room = null;
        console.log(`${join.name} lost the server, retrying…`);
        setTimeout(() => void connect(), RETRY);
      });
      room = joined;
      told = false;
      console.log(`${join.name} joined ${url} (${join.classId})`);
    } catch {
      if (!told) console.error(`${join.name} could not join ${url}. Is "npm run server" running? Retrying…`);
      told = true;
      setTimeout(() => void connect(), RETRY);
    }
  };
  void connect();

  let angle = 0;
  let phase = 0;
  setInterval(() => {
    phase += 1 / HUB_SEND_RATE;
    // Walk 6 seconds, stand 2 seconds, so idle and run both show.
    const walking = phase % 8 < 6;
    if (walking) angle += SPEED / radius / HUB_SEND_RATE;
    const x = centre.x + Math.cos(angle) * radius;
    const y = centre.y + Math.sin(angle) * radius * 0.6;
    room?.send('move', { x, y, faceX: -Math.sin(angle) < 0 ? -1 : 1, moving: walking, t: Math.round(performance.now()) >>> 0 });
  }, 1000 / HUB_SEND_RATE);
}

for (let i = 0; i < count; i++) startBot(i);
