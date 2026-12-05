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
/** Share of the full EXP cost for in-run levels 1–4 (Lv 1→2 costs 4 instead of 9, 2→3 8 instead of 14, 3→4 15, 4→5 26). */
const EARLY_XP: readonly number[] = [0.45, 0.6, 0.75, 0.9];

/**
 * EXP needed to go from `level` to the next one. Owner 2026-12-05: levels came too fast (Lv 30 and every skill maxed in a few
 * minutes). The first levels cost about what they did (a new hero still grows fast), the cubic term makes the later ones slow: Lv 30
 * takes about 3.2 times the EXP it did before round 2. Round 3 made the hordes several times bigger but only some kills drop a gem
 * (GEM in src/sim/constants.ts), and the cubic term went from 0.03 to 0.05 so that a stage of 10 minutes still ends around
 * Lv 22–30 and not past it (check with tools/sim-zones.ts, which prints the in-run level each stage ends at).
 * C18 (2026-12-06): the first card came only after about 30 seconds, so the first four levels are discounted (EARLY_XP): the first
 * card now comes after a handful of kills, and from Lv 5 on the curve is unchanged. In all about 20 EXP less over a whole run.
 */
export function xpToNext(level: number): number {
  const full = 5 + level * 4 + level * level * 0.3 + level * level * level * 0.05;
  return Math.floor(full * (EARLY_XP[level - 1] ?? 1));
}

/** Skill slots open at this in-run level. */
export function slotsAt(level: number): number {
  return SLOT_LEVELS.filter((at) => level >= at).length;
}

/**
 * Card weights (owner 2026-12-06, playtest round 7): an upgrade gets rarer the higher it already is, so the same
 * skill does not come back card after card: its weight is UPGRADE_WEIGHT × UPGRADE_DECAY^(level − 1). A Lv 1 skill
 * weighs 1, Lv 2 0.65, Lv 3 0.42, Lv 4 0.27. Passives use the same rule from their own base.
 */
const UPGRADE_WEIGHT = { skill: 1, passive: 0.8 };
const UPGRADE_DECAY = 0.65;
/**
 * Weight of each passive not yet taken. With 10 kinds to pick from this is lower than with the first 7 (0.6), so
 * new passives as a group still come up about as often as before and do not crowd out the skills.
 */
const NEW_PASSIVE_WEIGHT = 0.45;
/** Weight of a new skill that did not get one of the MIN_NEW_SKILL_CARDS places. */
const NEW_SKILL_WEIGHT = 1.2;

function upgradeWeight(base: number, level: number): number {
  return base * UPGRADE_DECAY ** Math.max(0, level - 1);
}

/**
 * Three different cards: a new skill for a free slot, a level for the basic attack or an owned skill,
 * or a passive. While a slot is free at least two cards are new skills, so a fresh slot fills fast but
 * the player may still take an upgrade instead. The higher something already is, the rarer its card.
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
    if (skill.level < MAX_SKILL_LEVEL) {
      pool.push({ choice: { kind: 'skill', id: skill.id, level: skill.level + 1 }, weight: upgradeWeight(UPGRADE_WEIGHT.skill, skill.level) });
    }
  }
  for (const passive of player.passives) {
    if (passive.level < PASSIVES[passive.id].maxLevel) {
      pool.push({ choice: { kind: 'passive', id: passive.id, level: passive.level + 1 }, weight: upgradeWeight(UPGRADE_WEIGHT.passive, passive.level) });
    }
  }
  if (player.passives.length < MAX_PASSIVES) {
    for (const id of PASSIVE_IDS) {
      if (!player.passives.some((p) => p.id === id)) pool.push({ choice: { kind: 'passive', id, level: 1 }, weight: NEW_PASSIVE_WEIGHT });
    }
  }

  const picked: Choice[] = rng.shuffle(fresh).slice(0, MIN_NEW_SKILL_CARDS);
  // Any new skills not used above join the weighted pool, so the third card may be one too.
  for (const choice of fresh) if (!picked.includes(choice)) pool.push({ choice, weight: NEW_SKILL_WEIGHT });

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

