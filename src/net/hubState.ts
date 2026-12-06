import { schema, t, type SchemaType } from '@colyseus/schema';

/**
 * What the hub room (server/hubRoom.ts) shares with every client. Colyseus sends only the fields that
 * changed. The game imports these as types only (src/net/hubNet.ts): the browser decodes the state
 * without these classes.
 */

export const LookState = schema(
  {
    hairStyle: t.string(),
    face: t.string(),
    skin: t.string(),
    hairColor: t.string(),
    eyeColor: t.string(),
  },
  'Look',
);
export type LookState = SchemaType<typeof LookState>;

export const PlayerState = schema(
  {
    name: t.string(),
    classId: t.string(),
    look: LookState,
    /** World units; the town is TOWN_W × TOWN_H (src/data/town.ts, 3072 × 2048). */
    x: t.uint16(),
    y: t.uint16(),
    faceX: t.int8(),
    moving: t.boolean(),
    /** The sender's clock (ms) at its last move, for smooth replay on other screens. */
    t: t.uint32(),
  },
  'Player',
);
export type PlayerState = SchemaType<typeof PlayerState>;

export const HubState = schema(
  {
    /** Keyed by the Colyseus session id. */
    players: t.map(PlayerState),
  },
  'HubState',
);
export type HubState = SchemaType<typeof HubState>;
