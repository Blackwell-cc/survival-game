import { PASSIVES, PASSIVE_IDS } from '../data/passives';
import { MAX_SKILL_LEVEL } from '../data/skills';
import type { Rng } from './rng';
import type { Choice, Player } from './types';

/**
 * In-run levels that open skill slots 1–5 (docs/02-classes.md). Owner 2026-12-05: a run holds at most
 * 5 class skills and 5 passives; the basic attack is always on and does not count.
 */
export const SLOT_LEVELS: readonly number[] = [2, 5, 10, 15, 20];
export const MAX_PASSIVES = 5;
const CHOICES_PER_LEVEL = 3;
/** While a slot is free, at least this many cards offer a new skill (if the skill set has that many left). */
const MIN_NEW_SKILL_CARDS = 2;

/**
 * EXP needed to go from `level` to the next one. Owner 2026-12-05: levels came too fast (Lv 30 and every skill maxed in a few
 * minutes). The first levels cost about what they did (a new hero still grows fast), the cubic term makes the later ones slow: Lv 30
 * takes about 3.2 times the EXP it did before round 2. Round 3 made the hordes several times bigger but only some kills drop a gem
 * (GEM in src/sim/constants.ts), and the cubic term went from 0.03 to 0.05 so that a stage of 10 minutes still ends around
 * Lv 22–30 and not past it (check with tools/sim-zones.ts, which prints the in-run level each stage ends at).
 */
export function xpToNext(level: number): number {
  return Math.floor(5 + level * 4 + level * level * 0.3 + level * level * level * 0.05);
}

/** Skill slots open at this in-run level. */
export function slotsAt(level: number): number {
  return SLOT_LEVELS.filter((at) => level >= at).length;
}

/**
 * Three different cards: a new skill for a free slot, a level for the basic attack or an owned skill,
 * or a passive. While a slot is free at least two cards are new skills, so a fresh slot fills fast but
 * the player may still take an upgrade instead.
 */
export function rollChoices(player: Player, rng: Rng): Choice[] {
  const fresh: Choice[] = [];
  if (player.skills.length < player.slots) {
    for (const id of player.skillSet) {
      if (!player.skills.some((s) => s.id === id)) fresh.push({ kind: 'skill', id, level: 1 });
    }
  }

  const pool: { choice: Choice; weight: number }[] = [];
  for (const skill of [player.basic, ...player.skills]) {
    if (skill.level < MAX_SKILL_LEVEL) pool.push({ choice: { kind: 'skill', id: skill.id, level: skill.level + 1 }, weight: 1 });
  }
  for (const passive of player.passives) {
    if (passive.level < PASSIVES[passive.id].maxLevel) {
      pool.push({ choice: { kind: 'passive', id: passive.id, level: passive.level + 1 }, weight: 0.8 });
    }
  }
  if (player.passives.length < MAX_PASSIVES) {
    for (const id of PASSIVE_IDS) {
      if (!player.passives.some((p) => p.id === id)) pool.push({ choice: { kind: 'passive', id, level: 1 }, weight: 0.6 });
    }
  }

  const picked: Choice[] = rng.shuffle(fresh).slice(0, MIN_NEW_SKILL_CARDS);
  // Any new skills not used above join the weighted pool, so the third card may be one too.
  for (const choice of fresh) if (!picked.includes(choice)) pool.push({ choice, weight: 1.2 });

  while (picked.length < CHOICES_PER_LEVEL && pool.length > 0) {
    const total = pool.reduce((sum, item) => sum + item.weight, 0);
    let roll = rng.next() * total;
    let index = 0;
    while (index < pool.length - 1 && roll >= pool[index].weight) {
      roll -= pool[index].weight;
      index++;
    }
    picked.push(pool[index].choice);
    pool.splice(index, 1);
  }
  // Nothing left to learn or level: one more potion.
  return picked.length > 0 ? rng.shuffle(picked) : [{ kind: 'potion' }];
}

