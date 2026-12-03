import { CLASSES } from '../data/classes';
import { PASSIVES, PASSIVE_IDS } from '../data/passives';
import { MAX_SKILL_LEVEL } from '../data/skills';
import type { Rng } from './rng';
import type { Choice, Player } from './types';

/** Skill and passive slots a hero can fill in one run. */
export const MAX_SKILLS = 5;
export const MAX_PASSIVES = 4;
const CHOICES_PER_LEVEL = 3;

/** EXP needed to go from `level` to the next one. */
export function xpToNext(level: number): number {
  return Math.floor(5 + level * 4 + level * level * 0.3);
}

/**
 * Up to three different upgrades: level up something owned, or learn something new while slots are
 * free. New class skills are weighted up so a fresh class quickly feels different.
 */
export function rollChoices(player: Player, rng: Rng): Choice[] {
  const pool: { choice: Choice; weight: number }[] = [];
  for (const skill of player.skills) {
    if (skill.level < MAX_SKILL_LEVEL) pool.push({ choice: { kind: 'skill', id: skill.id, level: skill.level + 1 }, weight: 1 });
  }
  if (player.skills.length < MAX_SKILLS) {
    for (const id of CLASSES[player.classId].pool) {
      if (!player.skills.some((s) => s.id === id)) pool.push({ choice: { kind: 'skill', id, level: 1 }, weight: 1.4 });
    }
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

  const picked: Choice[] = [];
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
  return picked.length > 0 ? picked : [{ kind: 'heal' }];
}
