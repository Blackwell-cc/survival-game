import type { HubSpotId } from './hub';

/**
 * What each village NPC can be asked (docs/07-ui.md, "คุยกับ NPC"). The talk opens with a greeting, the player picks
 * topics (each is read once, then ticked), and it ends with a summary of what was learned and an "End talk" button.
 *
 * Text keys, all in src/i18n/*.json:
 * - `talk.<npc>.hello` greeting ({name} = the hero), `talk.<npc>.again` when every topic was already asked,
 *   `talk.<npc>.bye` the closing line above the summary;
 * - per topic: `.q` the player's question, `.a` (and `.b` when `pages` is 2) the answer, `.note` one short summary line.
 *
 * The quest board and the market board are signs, not people: they keep their plain notice.
 */
export interface TalkTopic {
  id: string;
  /** How many speech pages the answer has (`.a`, then `.b`). */
  pages: 1 | 2;
  /** Something the window shows under the answer (the trainer's skill list). */
  extra?: 'skills';
}

export const NPC_TALK: Partial<Record<HubSpotId, readonly TalkTopic[]>> = {
  elder: [
    { id: 'village', pages: 2 },
    { id: 'fight', pages: 1 },
    { id: 'grow', pages: 1 },
    { id: 'map', pages: 1 },
  ],
  guard: [
    { id: 'outside', pages: 1 },
    { id: 'ready', pages: 1 },
    { id: 'map', pages: 1 },
  ],
  potion: [
    { id: 'heal', pages: 1 },
    { id: 'carry', pages: 1 },
    { id: 'bread', pages: 1 },
  ],
  trainer: [
    { id: 'skills', pages: 1, extra: 'skills' },
    { id: 'level', pages: 1 },
    { id: 'second', pages: 1 },
  ],
  smith: [
    { id: 'what', pages: 1 },
    { id: 'need', pages: 1 },
    { id: 'risk', pages: 1 },
  ],
  wardrobe: [
    { id: 'what', pages: 1 },
    { id: 'power', pages: 1 },
    { id: 'when', pages: 1 },
  ],
  merchant: [
    { id: 'buy', pages: 1 },
    { id: 'tip', pages: 1 },
    { id: 'market', pages: 1 },
  ],
  inn: [
    { id: 'rooms', pages: 1 },
    { id: 'news', pages: 1 },
    { id: 'fountain', pages: 1 },
  ],
};
