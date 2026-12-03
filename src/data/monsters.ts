export type MonsterId = 'slimeGreen' | 'slimePoison' | 'kingSlime';

export interface MonsterDef {
  id: MonsterId;
  /** HP at minute 0; the stage scales it up over time. */
  hp: number;
  speed: number;
  /** Damage per touch (the hero then has a short moment of safety). */
  damage: number;
  /** Body radius in world pixels, for touching and being hit. */
  radius: number;
  /** EXP gem value dropped on death. */
  xp: number;
  /** 0 = flies back from every hit, 1 = never moves. */
  knockResist: number;
  /** Leaves a poison puddle on death. */
  puddle?: { radius: number; dps: number; life: number };
  boss?: boolean;
}

export const MONSTERS: Record<MonsterId, MonsterDef> = {
  slimeGreen: { id: 'slimeGreen', hp: 10, speed: 46, damage: 7, radius: 12, xp: 1, knockResist: 0 },
  slimePoison: {
    id: 'slimePoison', hp: 17, speed: 52, damage: 9, radius: 12, xp: 2, knockResist: 0,
    puddle: { radius: 24, dps: 10, life: 2.5 },
  },
  kingSlime: { id: 'kingSlime', hp: 2600, speed: 42, damage: 18, radius: 50, xp: 60, knockResist: 1, boss: true },
};

/** How an elite differs from the normal monster it is built from. */
export const ELITE = { hp: 14, damage: 1.6, speed: 0.85, scale: 1.7, xp: 12, knockResist: 0.7 };

export function monsterNameKey(id: MonsterId): string {
  return `monster.${id}`;
}
